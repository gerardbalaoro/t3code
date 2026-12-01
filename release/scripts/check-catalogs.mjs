import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { shaPattern } from "./assemble.mjs";

const catalogPath = /^(apps\/[^/]+\/src\/i18n\/translations)\/([^/]+\.json)$/;

function readCatalogKeys(text, path) {
  const catalog = JSON.parse(text);
  if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) {
    throw new Error(`Expected a JSON object in ${path}.`);
  }

  const keys = new Set();
  let depth = 0;
  // Consume entire JSON strings before interpreting delimiters. Nested objects
  // are message metadata, so only collect keys from the top-level catalog.
  for (const [token, string, colon] of text.matchAll(/("(?:[^"\\]|\\.)*")\s*(:)?|[{}\[\]]/gs)) {
    if (string) {
      if (depth !== 1 || !colon) continue;
      const key = JSON.parse(string);
      if (keys.has(key)) throw new Error(`Duplicate translation key ${JSON.stringify(key)} in ${path}.`);
      keys.add(key);
    } else {
      depth += token === "{" || token === "[" ? 1 : -1;
    }
  }
  return keys;
}

export function checkCatalogs(directory, upstream) {
  if (!shaPattern.test(upstream)) throw new Error("Expected the full pinned upstream commit.");
  const git = (...args) => execFileSync("git", ["-C", directory, ...args], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  const list = (ref) => git("ls-tree", "-r", "-z", "--name-only", ref, "--", "apps")
    .split("\0").filter((path) => catalogPath.test(path));
  const original = new Set(list(upstream));
  const assembled = new Set(list("HEAD"));
  const groups = new Map();

  for (const path of new Set([...original, ...assembled])) {
    const [, folder] = catalogPath.exec(path);
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(path);
  }

  const read = (ref, path) => readCatalogKeys(git("show", `${ref}:${path}`), path);
  for (const [folder, paths] of groups) {
    const english = `${folder}/en.json`;
    if (!assembled.has(english)) throw new Error(`Missing translation catalog ${english}.`);
    const baseline = original.has(english) ? read(upstream, english) : new Set();
    const added = [...read("HEAD", english)].filter((key) => !baseline.has(key));
    for (const path of paths) {
      if (path === english) continue;
      if (!assembled.has(path)) throw new Error(`Missing translation catalog ${path}.`);
      const keys = read("HEAD", path);
      const missing = added.filter((key) => !keys.has(key));
      if (missing.length) {
        throw new Error(`${path} is missing G Code translation keys: ${missing.join(", ")}.`);
      }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [directory, upstream] = process.argv.slice(2);
  if (!directory || !upstream) throw new Error("Usage: node release/scripts/check-catalogs.mjs <assembled-directory> <upstream-commit>");
  checkCatalogs(directory, upstream);
}
