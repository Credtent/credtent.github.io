// Tests for the same-site link rule, the preview bundles and the preview link check. Run:
//   node --test scripts/test-preview-links.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { stayOnSite } from "../src/lib/site-links.mjs";
import { bundlePreviews } from "./preview-bundle.mjs";
import { previewLinkProblems } from "./check-preview-links.mjs";

const root = path.resolve(import.meta.dirname, "..");
const SITES = path.join(root, "sites");
// A production build of sites/ (npm run check:production) has no preview to bundle, so the bundle tests wait for a preview build.
const NO_PREVIEW = /^Disallow: \/$/m.test(fs.readFileSync(path.join(SITES, "com/robots.txt"), "utf8")) ? false : "sites/ holds a production build";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "preview-links-"));

function site(files) {
  const dir = tmp();
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
// Everything search engines and link previews read: it keeps the real addresses in every build.
const publicTags = (html) => [
  ...(html.match(/<link rel="canonical"[^>]*>/g) || []),
  ...(html.match(/<meta property="og:[^>]*>/g) || []),
  ...(html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || [])
];

test("stayOnSite turns a visitor link to the page's own site into a same-site link", () => {
  const html = '<a class="x" href="https://credtent.org/resources">R</a><a href="https://credtent.org">H</a><a href="https://credtent.org/">H</a><a href="https://credtent.org/opt-out#faq">O</a>';
  assert.equal(stayOnSite(html, "https://credtent.org"), '<a class="x" href="/resources">R</a><a href="/">H</a><a href="/">H</a><a href="/opt-out#faq">O</a>');
});
test("stayOnSite leaves the other site, the app, canonical, og and structured data alone", () => {
  const html = '<link rel="canonical" href="https://credtent.org/faq"><meta property="og:url" content="https://credtent.org/faq"><script type="application/ld+json">{"url":"https://credtent.org/faq"}</script><a href="https://credtent.com/about">A</a><a href="https://app.credtent.org/login">L</a><a href="https://credtent.organic.example/">X</a>';
  assert.equal(stayOnSite(html, "https://credtent.org"), html);
});

test("the built sites link to their own pages without a full address (the frozen /parking/lws page excepted)", () => {
  for (const id of ["com", "org"]) {
    const bad = walk(path.join(SITES, id)).filter((f) => f.endsWith(".html") && !f.endsWith("parking/lws/index.html"))
      .filter((f) => new RegExp(`<a\\b[^>]*href="https://credtent\\.${id}(?:[/"#?])`).test(fs.readFileSync(f, "utf8")));
    assert.deepEqual(bad.map((f) => path.relative(SITES, f)), []);
  }
});
test("a normal build keeps the real address on links between the two sites", () => {
  assert.ok(fs.readFileSync(path.join(SITES, "org/index.html"), "utf8").includes('href="https://credtent.com/about"'));
  assert.ok(fs.readFileSync(path.join(SITES, "com/services/index.html"), "utf8").includes('href="https://credtent.org/resources/auditing"'));
});

test("the check fails on each of the four links reported on 2026-12-21", () => {
  for (const href of ["https://credtent.org/resources", "https://credtent.com/faq", "https://credtent.com/about", "https://www.credtent.com/about"]) {
    const dir = site({ "index.html": `<a href="${href}">x</a>` });
    assert.ok(previewLinkProblems(dir).some((p) => p.includes(href)), href);
  }
});
test("the check fails on forms, frames, page scripts and redirects that leave for the real sites", () => {
  assert.equal(previewLinkProblems(site({ "index.html": '<form action="https://credtent.org/contact"></form>' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<iframe src="https://credtent.com/contact"></iframe>' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<meta http-equiv="refresh" content="0; url=https://credtent.com/about">' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<script>location.href = "https://credtent.com/about";</script>' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": "", "go.js": 'location.href = "https://credtent.com/about";' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": "", "vercel.json": '{"redirects":[{"source":"/faq","destination":"https://credtent.com/faq","statusCode":301}]}' })).length, 1);
});
test("the check fails on a missing page, file or section inside the preview", () => {
  assert.equal(previewLinkProblems(site({ "index.html": '<a href="/nope">x</a>' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<img src="/a.png" srcset="/a.png 1w, /b.png 2w">', "a.png": "" })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<a href="/about#team">x</a>', "about/index.html": '<p id="us"></p>' })).length, 1);
  assert.equal(previewLinkProblems(site({ "index.html": '<link rel="stylesheet" href="/s.css">', "s.css": 'a{background:url("/x.svg")}' })).length, 1);
});
test("the check passes real addresses in canonical, og and structured data, the app, mail and good links", () => {
  const dir = site({
    "index.html": '<link rel="canonical" href="https://credtent.org/"><meta property="og:url" content="https://credtent.org/"><script type="application/ld+json">{"url":"https://credtent.org/faq"}</script><a href="/about#us">a</a><a href="/old">o</a><a href="#top" id="top">t</a><a href="mailto:hello@credtent.org">m</a><a href="https://app.credtent.org/login">l</a>',
    "about/index.html": '<p id="us"></p>',
    "vercel.json": '{"redirects":[{"source":"/old","destination":"/about","statusCode":301}]}'
  });
  assert.deepEqual(previewLinkProblems(dir), []);
});

test("the built sites fail the check as they are, and both preview bundles pass it", { skip: NO_PREVIEW }, () => {
  assert.ok(previewLinkProblems(path.join(SITES, "org")).length > 0);
  const out = tmp();
  bundlePreviews(SITES, out);
  assert.deepEqual(previewLinkProblems(path.join(out, "org")), []);
  assert.deepEqual(previewLinkProblems(path.join(out, "com")), []);
});
test("the four reported links open the new pages in the credtent.org preview", { skip: NO_PREVIEW }, () => {
  const out = tmp();
  bundlePreviews(SITES, out);
  const read = (rel) => fs.readFileSync(path.join(out, "org", rel), "utf8");
  assert.match(read("resources/auditing/index.html"), /class="crumbs"><a href="\/resources">Resources<\/a>/);
  assert.match(read("resources/opt-out-limitations/index.html"), /class="crumbs"><a href="\/resources">Resources<\/a>/);
  assert.match(read("resources/opt-out-limitations/index.html"), /<a href="\/credtent\.com\/faq">Licensing questions for companies<\/a>/);
  assert.match(read("index.html"), /<a href="\/credtent\.com\/about"[^>]*>About<\/a>/);
  assert.ok(fs.existsSync(path.join(out, "org/credtent.com/faq/index.html")) && fs.existsSync(path.join(out, "org/credtent.com/about/index.html")));
});
test("bundles change link addresses only: visible text, canonical, og, structured data and sitemaps match the build", { skip: NO_PREVIEW }, () => {
  const out = tmp();
  bundlePreviews(SITES, out);
  const text = (html) => html.replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/<[^>]*>/g, " ");
  for (const [bundle, id, prefix] of [["org", "org", ""], ["org", "com", "credtent.com"], ["com", "com", ""], ["com", "org", "credtent.org"]]) {
    for (const file of walk(path.join(SITES, id)).filter((f) => f.endsWith(".html"))) {
      const rel = path.relative(path.join(SITES, id), file);
      if (prefix && rel === "404.html") continue;
      const before = fs.readFileSync(file, "utf8");
      const after = fs.readFileSync(path.join(out, bundle, prefix, rel), "utf8");
      assert.deepEqual(publicTags(after), publicTags(before), `${bundle}/${prefix}/${rel}`);
      assert.equal(text(after), text(before), `${bundle}/${prefix}/${rel}`);
    }
    assert.equal(fs.readFileSync(path.join(out, bundle, prefix, "sitemap.xml"), "utf8"), fs.readFileSync(path.join(SITES, id, "sitemap.xml"), "utf8"));
  }
});
test("bundles stay out of search", { skip: NO_PREVIEW }, () => {
  const out = tmp();
  bundlePreviews(SITES, out);
  for (const id of ["com", "org"]) {
    assert.match(fs.readFileSync(path.join(out, id, "robots.txt"), "utf8"), /^Disallow: \/$/m);
    const config = JSON.parse(fs.readFileSync(path.join(out, id, "vercel.json"), "utf8"));
    assert.ok(config.headers.some((h) => h.source === "/(.*)" && !h.missing && h.headers.some((x) => x.value === "noindex, nofollow")));
  }
});
test("bundles refuse a production build", () => {
  const production = tmp();
  for (const id of ["com", "org"]) {
    fs.mkdirSync(path.join(production, id), { recursive: true });
    fs.writeFileSync(path.join(production, id, "robots.txt"), "User-agent: *\nAllow: /\n");
    fs.writeFileSync(path.join(production, id, "vercel.json"), '{"headers":[],"redirects":[]}');
  }
  assert.throws(() => bundlePreviews(production, tmp()), /not a preview build/);
});
