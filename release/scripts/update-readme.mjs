import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { parse } from "yaml";

const readme = new URL("../../README.md", import.meta.url);
const patches = new URL("../../patches/", import.meta.url);
const start = "<!-- BEGIN GENERATED FEATURES -->";
const end = "<!-- END GENERATED FEATURES -->";
const current = readFileSync(readme, "utf8");
const startIndex = current.indexOf(start);
const endIndex = current.indexOf(end);
if (startIndex < 0 || endIndex < startIndex) {
  throw new Error("README.md is missing the generated feature list markers.");
}

const features = readdirSync(patches, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
  .map((name) => {
    const path = `${name}/README.md`;
    const source = readFileSync(new URL(path, patches), "utf8");
    const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source);
    if (!frontMatter) throw new Error(`Expected YAML front matter in patches/${path}.`);

    const metadata = parse(frontMatter[1]);
    for (const field of ["title", "branch"]) {
      if (typeof metadata?.[field] !== "string" || !metadata[field].trim() || /[\r\n]/.test(metadata[field])) {
        throw new Error(`Expected a one-line ${field} in patches/${path}.`);
      }
    }

    const body = source.slice(frontMatter[0].length).trim();
    if (!body) throw new Error(`Expected a patch description in patches/${path}.`);
    const content = body.replace(/\]\(\.\//g, `](patches/${name}/`);
    return { name, markdown: `### [${metadata.title.trim()}](patches/${path})\n\n${content}` };
  })
  .filter(({ name }) => name !== "99_distribution")
  .map(({ markdown }) => markdown);

const featureList = [start, ...features, end].join("\n\n");
const updated = current.slice(0, startIndex) + featureList + current.slice(endIndex + end.length);
if (process.argv.includes("--check")) {
  if (updated !== current) {
    console.error("README.md feature list is stale. Run npm run readme.");
    process.exitCode = 1;
  }
} else if (updated !== current) {
  writeFileSync(readme, updated);
}
