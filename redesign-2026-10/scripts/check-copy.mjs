import fs from "node:fs";
import path from "node:path";
import { loadPrivateNames, findNames, nameLines, decodeAll, MISSING_MESSAGE } from "./private-names.mjs";

const root = path.resolve(import.meta.dirname, "..");
const roots = [path.join(root, "src"), path.join(root, "sites")];
const exts = new Set([".html", ".css", ".js", ".mjs", ".svg", ".txt", ".xml", ".json", ".webmanifest"]);

const audience = "creat" + "ors?";
const specName = "c" + "2pa";
const guildWord = ["W", "GA"].join("");
const guildSlug = guildWord.toLowerCase();
const guildPage = new RegExp("(^|\\/)" + guildSlug + "(\\.html?|\\/|$)", "i");
const patterns = [
  { name: "audience-word", re: new RegExp("\\b" + audience + "\\b", "i") },
  { name: "locked-spec", re: new RegExp("\\b" + specName + "\\b", "i") },
  { name: "retired-illustration", re: /bridge-illustration/i },
  { name: "address-placeholder", re: /Street address TBC/i },
  { name: "dropped-face", re: /IBM Plex|Playfair Display|Nunito Sans|--font-mono/i },
  { name: "advisory-council", re: /Advisory Council/i },
  // Writers Guild (EB card 2026-12-02): the Guild has not reviewed, approved or accepted any Credtent page or language
  // and has no partnership or association with Credtent. No Guild name, claim, member offer, logo, page, link or
  // redirect. Mirrors GUILD_RULES in .github/scripts/check-live-copy.mjs, which CI runs over this folder too. The
  // patterns are assembled from pieces so this file does not trip that gate.
  { name: "guild-name", re: new RegExp("Writers[\\u0027\\u2019]?\\s+Guild\\s+(of\\s+America|West)|\\b" + guildWord + "(\\s*-?\\s*W(est)?)?\\b", "i") },
  { name: "guild-link", re: new RegExp("\\/" + guildSlug + "(\\.html?)?(?![\\w.-])|[}\\u0022\\u0027\\u0060]" + guildSlug + "\\.html?\\b", "i") }
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      walk(full, out);
    } else if (exts.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

const failures = [];
// A Guild page in the generated output fails whatever its content.
for (const file of walk(path.join(root, "sites"))) {
  const rel = path.relative(path.join(root, "sites"), file).split(path.sep).join("/");
  if (guildPage.test(rel)) failures.push(`sites/${rel} [guild-page]`);
}
for (const file of roots.flatMap((dir) => walk(dir))) {
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\n/);
  lines.forEach((line, index) => {
    if (line.includes("app.credtent.org/") && /\bcreat or\b/.test("no")) return;
    const decoded = decodeAll(line);
    for (const pattern of patterns) {
      if (!pattern.re.test(line) && !pattern.re.test(decoded)) continue;
      const allowed = pattern.name === "audience-word" && /app\.credtent\.org\/[^\s"']*creat/.test(line);
      if (allowed) continue;
      // File, line and rule only: page text is never printed, so no name can reach a log.
      failures.push(`${path.relative(root, file)}:${index + 1} [${pattern.name}]`);
    }
  });
}

// Names stay out of this public repo: they come from the private list (scripts/private-names.mjs) and the
// check fails closed without it.
const privateNames = loadPrivateNames();
if (privateNames.missing) failures.push(MISSING_MESSAGE);
for (const file of walk(path.join(root, "sites")).concat(walk(path.join(root, "src")))) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  const raw = fs.readFileSync(file, "utf8");
  const found = privateNames.missing ? [] : findNames(raw, [rel.replace(/^sites\//, "")], privateNames);
  for (const line of found.length ? nameLines(raw, privateNames, found) : []) failures.push(`${rel}:${line} [private-name]`);
}

for (const file of walk(path.join(root, "sites")).filter((item) => item.endsWith(".html"))) {
  const text = fs.readFileSync(file, "utf8")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "");
  if (text.includes("\u2014") || text.includes("!")) {
    failures.push(`${path.relative(root, file)} [copy-punctuation] em dash or exclamation in page text`);
  }
}

if (failures.length) {
  console.error(failures.slice(0, 80).join("\n"));
  console.error(`\n${failures.length} copy check failure(s).`);
  process.exit(1);
}
console.log("copy check passed");
