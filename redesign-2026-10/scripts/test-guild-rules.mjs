// Tests for the Guild rules (LD-077) in check-copy and check-launch, written first from the 2026-12-21 review of
// PR #52. Run: node --test scripts/test-guild-rules.mjs. test-check-launch.mjs imports this file, so
// npm run test:gates runs these tests too.
// Fixtures are assembled from pieces so this file, which the S3 sync publishes, carries no Guild text.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { GUILD_REFERENCE, guildPath } from "./guild-rules.mjs";
import { copyLineHits } from "./check-copy.mjs";
import { BANNED, ruleHit, rawView, rootFileFails } from "./check-launch.mjs";
import { isBinary, readText } from "./text-files.mjs";

const G = ["W", "GA"].join("");
const g = G.toLowerCase();
const W = ["Writers", "Guild"];
const WG = W.join(" ");
const NO_NAMES = { missing: true };
const rootFails = (rel, text) => rootFileFails(rel, Buffer.from(text), NO_NAMES);

test("check-copy: underscore, hyphenated, joined and tag-split Guild forms are caught", () => {
  for (const line of [
    '<img src="/images/' + g + '_logo.png" alt="Member discount">',
    '<a href="/' + g + '_west">Member offer</a>',
    '<a href="/' + W.join("-").toLowerCase() + '">Screenwriters</a>',
    "<p>" + W.join("") + "</p>",
    "<p>" + W.join("<br>") + "</p>",
    "<p><b>" + W[0] + "</b> " + W[1] + "</p>",
    '<a href="/' + g + '">Member offer</a>',
    '<li><a href="${base}' + g + '.html">x</a></li>',
    "<loc>https://credtent.org/" + g + "</loc>",
    "<p>" + G + "W members</p>"
  ]) assert.ok(copyLineHits(line).includes("guild-reference"), line);
});

test("check-copy and check-launch: other guilds and the generic word pass", () => {
  const rule = BANNED.find((b) => b.id === "guild-reference");
  for (const line of [
    "<p>the Songwriters Guild of America</p>",
    "<p>the Screenwriters Guild</p>",
    "<td>Authors Guild Human Authored Certification</td>",
    "<p>the Tabletop Game Designers Guild</p>",
    '<p class="kicker">For guilds, publishers, and studios</p>'
  ]) {
    assert.ok(!copyLineHits(line).includes("guild-reference"), line);
    assert.ok(!ruleHit(rule, rawView(line)), line);
  }
});

test("check-copy: any Guild page or asset path in the output is a guild-page hit", () => {
  for (const rel of ["org/" + g + "/index.html", "org/" + g + ".html", "org/" + g + "-west/index.html", "org/" + g + "w/index.html",
    "org/" + W.join("-").toLowerCase() + "/index.html", "org/" + g + "_west/index.html", "org/images/" + g + "_logo.png"]) {
    assert.ok(guildPath(rel), rel);
  }
  for (const rel of ["org/index.html", "org/guides/index.html", "com/media/swagger.png", "org/images/logo.png"]) assert.ok(!guildPath(rel), rel);
});

test("check-launch: the Guild rule reads link targets, so a neutral link text does not hide it", () => {
  const rule = BANNED.find((b) => b.id === "guild-reference");
  assert.ok(rule.everyText);
  assert.ok(ruleHit(rule, rawView('<a href="/' + g + '">Screenwriters</a>')));
  assert.ok(ruleHit(rule, rawView('<a href="https://www.' + g + '.org/join">member offer</a>')));
});

test("check-launch root scan: root components.js and sitemap.xml are read by the Guild rule", () => {
  assert.ok(rootFails("components.js", '<li><a href="${base}' + g + '.html">' + WG + " of America</a></li>").some((f) => /: guild-reference$/.test(f)));
  assert.ok(rootFails("sitemap.xml", "<url><loc>https://credtent.org/" + g + "</loc></url>").some((f) => /: guild-reference$/.test(f)));
  assert.deepEqual(rootFails("components.js", '<li><a href="${base}about.html">About</a></li>'), []);
});

test("check-launch root scan: a Guild link with neutral text on a root page fails", () => {
  assert.ok(rootFails("index.html", '<p><a href="/' + g + '">Screenwriters</a></p>').some((f) => /^root\/index\.html:1: guild-reference$/.test(f)));
  assert.ok(rootFails("index.html", '<p><a href="https://www.' + g + '.org/x">member offer</a></p>').some((f) => /: guild-reference$/.test(f)));
});

test("check-launch root scan: a Guild page or asset path fails whatever its content", () => {
  assert.ok(rootFails(g + ".html", "<p>Hello</p>").includes("root/" + g + ".html:0: guild-page"));
  assert.ok(rootFileFails("images/" + g + "_logo.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2]), NO_NAMES).includes("root/images/" + g + "_logo.png:0: guild-page"));
});

test("no file the S3 sync publishes under redesign-2026-10 names the Guild (gate scripts included)", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const hits = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.isSymbolicLink()) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      const rel = path.relative(root, p).split(path.sep).join("/");
      if (guildPath(rel)) { hits.push(`${rel} (path)`); continue; }
      const buf = fs.readFileSync(p);
      if (isBinary(rel, buf)) continue;
      const text = readText(buf).text;
      text.split("\n").forEach((line, i) => { if (GUILD_REFERENCE.test(line)) hits.push(`${rel}:${i + 1}`); });
    }
  };
  walk(root);
  assert.deepEqual(hits, []);
});

test("check-launch root scan: a worktree's .git file is not a served page", async () => {
  const os = await import("node:os");
  const { rootServed } = await import("./check-launch.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "root-served-"));
  fs.writeFileSync(path.join(dir, ".git"), "gitdir: /x/.git/worktrees/site-" + g + "-1\n");
  fs.writeFileSync(path.join(dir, "index.html"), "<p>ok</p>");
  assert.deepEqual(rootServed(dir, [], dir), ["index.html"]);
});
