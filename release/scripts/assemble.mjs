import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../../", import.meta.url);
const iconCheck = fileURLToPath(new URL("check-upstream-icons.sh", import.meta.url));
const patchName = /^\d{2}_[a-z0-9]+(?:-[a-z0-9]+)*$/;
const upstreamUrl = "https://github.com/pingdotgg/t3code.git";
export const nightlyPattern = /^v\d+\.\d+\.\d+-nightly\.\d{8}\.\d+$/;
export const shaPattern = /^[0-9a-f]{40}$/;

export function readSource() {
  const source = JSON.parse(readFileSync(new URL("../source.json", import.meta.url), "utf8"));
  if (!nightlyPattern.test(source.upstream?.tag) || !shaPattern.test(source.upstream?.commit) || !hasPatchSource(source) || source.patchesCommit !== undefined) {
    throw new Error("Pin the upstream nightly tag, its full commit SHA, and the patch source.");
  }
  return source;
}

export function hasPatchSource(source) {
  return source?.patchFormat === "numbered"
    ? source.patches === undefined && shaPattern.test(source.iconBase) &&
        (source.patchesCommit === undefined || shaPattern.test(source.patchesCommit))
    : source?.patchFormat === undefined && Array.isArray(source?.patches);
}

function numberedPatches(source) {
  function fromCommit(...args) {
    return execFileSync("git", args, { cwd: root, maxBuffer: 128 * 1024 * 1024 });
  }

  const commit = source.patchesCommit;
  const directory = new URL("patches/", root);
  const names = (commit
    ? fromCommit("ls-tree", "--name-only", "-z", `${commit}:patches`).toString().split("\0").filter(Boolean)
    : readdirSync(directory)).sort();

  const positions = new Set();
  for (const name of names) {
    const position = name.slice(0, 2);
    if (!patchName.test(name) || positions.has(position)) {
      throw new Error(`Invalid patch directory or duplicate position: ${name}`);
    }
    positions.add(position);
  }
  // Records made before 0.2.14 pin a stack that ends with 99_distribution. Replays keep accepting it.
  const legacy = commit && names.at(-1) === "99_distribution" && !names.includes("00_gcode");
  if (!legacy && (names[0] !== "00_gcode" || names.some((name) => name.startsWith("99_")))) {
    throw new Error("The patch stack must start with 00_gcode. Position 99 is reserved for the generated release layer.");
  }

  return names.map((name) => {
    function readFile(file) {
      const path = `patches/${name}/${file}`;
      if (commit) {
        const entry = fromCommit("ls-tree", commit, "--", path).toString();
        if (!entry.startsWith("100644 blob ")) throw new Error(`Expected a regular file at ${path}.`);
        return fromCommit("show", `${commit}:${path}`);
      }
      const url = new URL(`${name}/${file}`, directory);
      if (!lstatSync(new URL(name, directory)).isDirectory() || !lstatSync(url).isFile()) {
        throw new Error(`Expected a regular file at ${path}.`);
      }
      return readFileSync(url);
    }

    return { name, changes: readFile("changes.patch") };
  });
}

export function assemble(directory, source, origin, upstream = upstreamUrl) {
  function git(...args) {
    return execFileSync("git", ["-C", directory, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
      env: { ...process.env, GIT_EDITOR: "true", GIT_TERMINAL_PROMPT: "0" },
    }).trim();
  }

  git("init", "-q");
  git("config", "user.name", "G Code Release");
  git("config", "user.email", "release@gcode.codes");
  git("config", "commit.gpgsign", "false");
  git("config", "rerere.enabled", "false");
  git("config", "rebase.updateRefs", "false");
  git("config", "core.hooksPath", "/dev/null");
  git("remote", "add", "origin", origin);
  git("remote", "add", "upstream", upstream);
  for (const remote of ["origin", "upstream"]) {
    git("config", `remote.${remote}.promisor`, "true");
    git("config", `remote.${remote}.partialclonefilter`, "blob:none");
  }
  git("sparse-checkout", "set", "--no-cone", "/*", "!/.repos/");
  git("fetch", "--quiet", "--no-tags", "--filter=blob:none", "upstream", `refs/tags/${source.upstream.tag}`);
  if (git("rev-parse", "FETCH_HEAD^{commit}") !== source.upstream.commit) {
    throw new Error(`Upstream tag ${source.upstream.tag} disagrees with its pinned commit.`);
  }
  git("checkout", "--quiet", "--detach", source.upstream.commit);

  if (source.patchFormat === "numbered") {
    if (!isAncestor(source.iconBase, source.upstream.commit)) {
      throw new Error("The reviewed upstream icon commit must be an ancestor of the nightly.");
    }
    execFileSync(iconCheck, [source.iconBase, source.upstream.commit], { cwd: directory, stdio: "inherit" });
    const date = git("show", "-s", "--format=%aI", "HEAD");
    for (const { name, changes } of numberedPatches(source)) {
      try {
        execFileSync("git", ["-C", directory, "apply", "--index", "--binary", "-"], {
          input: changes,
          stdio: ["pipe", "ignore", "inherit"],
        });
        execFileSync("git", ["-C", directory, "commit", "--quiet", "-m", `Apply ${name}`], {
          env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
        });
      } catch {
        throw new Error(`Could not apply ${name} on ${source.upstream.tag}.`);
      }
      console.error(`Applied ${name}.`);
    }
    return git("rev-parse", "HEAD");
  }

  const applied = new Map();
  for (const patch of source.patches) {
    const { branch, base, commit, parent, repository } = patch;
    if (!/^(?:(?:feature|feat)\/[\w./-]+|dev\/patch)$/.test(branch) ||
        !shaPattern.test(base) || !shaPattern.test(commit) || applied.has(branch)) {
      throw new Error(`Invalid or duplicate patch range for ${branch}.`);
    }
    if (repository !== undefined && !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+(?:\.git)?$/.test(repository)) {
      throw new Error(`Use a GitHub HTTPS repository URL for ${branch}.`);
    }
    if (parent ? applied.get(parent) !== base : !isAncestor(base, source.upstream.commit)) {
      throw new Error(`Patch ${branch} must start on upstream or at its declared parent's pinned commit.`);
    }

    git("fetch", "--quiet", "--no-tags", "--filter=blob:none", repository ?? "origin", commit);
    if (!isAncestor(base, commit) || git("rev-list", "--merges", `${base}..${commit}`)) {
      throw new Error(`Patch ${branch} needs a linear range from ${base} to ${commit}.`);
    }
    if (branch === "dev/patch") {
      execFileSync(iconCheck, [base, source.upstream.commit], { cwd: directory, stdio: "inherit" });
    }

    const onto = git("rev-parse", "HEAD");
    git("checkout", "--quiet", "--detach", commit);
    try {
      git("rebase", "--quiet", "--committer-date-is-author-date", "--onto", onto, base);
    } catch {
      const conflicts = git("diff", "--name-only", "--diff-filter=U");
      git("rebase", "--abort");
      throw new Error(`Could not replay ${branch} on ${source.upstream.tag}.\n${conflicts}`);
    }
    applied.set(branch, commit);
    console.error(`Applied ${branch}.`);
  }
  return git("rev-parse", "HEAD");

  function isAncestor(base, head) {
    try {
      git("merge-base", "--is-ancestor", base, head);
      return true;
    } catch (error) {
      if (error.status === 1) return false;
      throw error;
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [directory, origin, upstream, releaseRecord] = process.argv.slice(2);
  if (!directory || !origin) throw new Error("Usage: node release/scripts/assemble.mjs <empty-directory> <fork-url>");
  const source = releaseRecord ? JSON.parse(readFileSync(releaseRecord, "utf8")).source : readSource();
  console.log(assemble(directory, source, origin, upstream || undefined));
}
