// The shared frame of both sites (menus, footer, FAQ, headings, tables, dates, search data) and the launch checks
// added on 2026-12-23. Pages are rendered here from source, so these tests do not need a build of sites/.
// Loaded by test-check-launch.mjs, which package.json already runs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { renderPage, organizationNode } from "../src/lib/render.mjs";
import { keepOptOutWhole, normalizeHeadings, plainText, stackTables, tableRows } from "../src/lib/frame.mjs";
import { UNFAIR_USE, addSearchData, datePages, searchableOnly, sitemapXml } from "../src/lib/search-data.mjs";
import { offerDatesPast, servedProblems, staysNoindex } from "./check-launch.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const css = read("src/styles/refine.css").replace(/\/\*[\s\S]*?\*\//g, "");

// The real menus live in build.mjs, which builds on import; read the settings from its source.
const buildSource = read("src/build.mjs");
const SITES = new Function(`const OUT_ROOT = "/out"; const path = { join: (...a) => a.join("/") }; ${buildSource.match(/const SITES = \{[\s\S]*?\n\};/)[0]} return SITES;`)();
const pageOf = (over = {}) => ({ path: "/sample", title: "Sample | Credtent", description: "A sample.", h1: "Sample", capsule: "A sample page.", crumbs: [{ name: "Sample", href: "https://credtent.org/sample" }], main: "", ...over });
const ld = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
const node = (html, type) => ld(html).find((n) => n["@type"] === type);

// ---------- cards ----------
test("a card whose title is its link holds that link's click area inside itself", () => {
  const rule = css.match(/\.card:has\(> :is\(h2, h3\) > a:only-child\) \{([^}]*)\}/);
  assert.match(rule[1], /position:\s*relative/);
});

// ---------- book banner ----------
test("credtent.org: the panel that slides over the book banner never reaches the banner's text", () => {
  const overlaps = [...css.matchAll(/\.site-org main > section\.section-white, \.site-org main > section\.section-tint \{[^}]*margin-top: -(\d+)px/g)].map((m) => Number(m[1]));
  const room = [...css.matchAll(/\.site-org main > \.book-banner \{ padding-(?:block: \d+px|bottom:) (\d+)px/g)].map((m) => Number(m[1]));
  assert.equal(overlaps.length, 2, "one overlap for wide screens, one for narrow");
  assert.deepEqual(room.map((r, i) => r - overlaps[i] >= 20), [true, true]);
  // As a flex box the sentence broke into three side-by-side columns around the book's title on phones.
  assert.match(css, /\.site-org \.book-banner p > a \{ display: inline;/);
});

// ---------- menus and footer ----------
test("menus: Pricing in the credtent.com header, Login on credtent.org", () => {
  const com = renderPage(SITES.com, pageOf());
  const org = renderPage(SITES.org, pageOf());
  const desktop = (html) => html.match(/site-nav-desktop"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const mobile = (html) => html.match(/site-nav-mobile"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(desktop(com), /href="\/pricing">Pricing</);
  assert.match(mobile(com), /href="\/pricing">Pricing</);
  assert.match(org, /<a class="nav-login" href="https:\/\/app\.credtent\.org\/login">Login</);
  assert.match(mobile(org), /nav-login-mobile" href="https:\/\/app\.credtent\.org\/login">Login</);
});
test("footers: each site lists its own extra pages, and the B Corp mark appears once", () => {
  const foot = (site) => renderPage(site, pageOf()).match(/<footer[\s\S]*<\/footer>/)[0];
  const com = foot(SITES.com), org = foot(SITES.org);
  for (const link of ['href="/pricing">Pricing', 'href="/faq">FAQ']) assert.ok(com.includes(link), link);
  for (const link of ['href="/badges/">Badges', 'href="/badge-builder">Badge builder', 'href="/guides/">Guides', 'href="/blog">Blog']) assert.ok(org.includes(link), link);
  for (const html of [com, org]) {
    assert.equal((html.match(/class="bcorp-badge"/g) || []).length, 1, "one B Corp mark");
    assert.ok(!html.includes("<p>Certified B Corp</p>"), "no second line that says the same");
  }
});
test("the 404 page links to the sitemap", () => assert.match(buildSource.match(/function notFound[\s\S]*?\n\}/)[0], /href="\/sitemap">Sitemap</));

// ---------- the frozen page ----------
test("the frozen page keeps the frame it was built with", () => {
  const html = renderPage(SITES.org, pageOf({ path: "/parking/lws", designFrozen: true, noindex: true, dateModified: "2026-12-23", main: "<p>Free opt-out</p><h4>x</h4>" }));
  assert.ok(!html.includes("Login"));
  assert.match(html, /<p>Certified B Corp<\/p>\s*<p class="bcorp-badge"/);
  assert.ok(!html.includes("Badge builder") && !html.includes('class="nb"') && html.includes("<h4>x</h4>"));
  assert.match(html, /<p class="crumbs">/);
  assert.match(html, /© 2026 Credtent/);
  assert.equal(node(html, "WebPage").dateModified, undefined);
  assert.equal(node(html, "Organization").sameAs.length, 3);
});

// ---------- FAQ and breadcrumb ----------
test("FAQ: only the first answer starts open, and every answer is in the page source", () => {
  const faq = ["one", "two", "three"].map((n) => ({ q: `Question ${n}?`, a: `Answer ${n}.` }));
  const html = renderPage(SITES.com, pageOf({ faq }));
  assert.deepEqual((html.match(/<details[^>]*>/g) || []).filter((d) => !d.includes("nav-details")), ["<details open>", "<details>", "<details>"]);
  for (const item of faq) assert.ok(html.includes(`<p>${item.a}</p>`));
  assert.equal(node(html, "FAQPage").mainEntity.length, 3);
});
test("a one-step breadcrumb is not shown, a longer one is, and both keep their search data", () => {
  const one = renderPage(SITES.org, pageOf());
  assert.ok(!one.includes('class="crumbs"'));
  assert.equal(node(one, "BreadcrumbList").itemListElement.length, 2);
  const two = renderPage(SITES.org, pageOf({ crumbs: [{ name: "Guides", href: "https://credtent.org/guides/" }, { name: "Sample", href: "https://credtent.org/sample" }] }));
  assert.match(two, /class="crumbs"/);
  assert.equal(node(two, "BreadcrumbList").itemListElement.length, 3);
});

// ---------- headings ----------
const levels = (html) => [...html.matchAll(/<h([1-6])/g)].map((m) => Number(m[1]));
test("no heading level is skipped, siblings move together, and the look follows by class", () => {
  const out = normalizeHeadings('<h1>A</h1><h3>B</h3><h3 class="x">C</h3><h2>D</h2><h3>E</h3><h2>F</h2><h4>G</h4><h4 style="color:red">H</h4><h2>I</h2>');
  assert.deepEqual(levels(out), [1, 2, 2, 2, 3, 2, 3, 3, 2]);
  assert.match(out, /<h2 class="as-h3">B<\/h2><h2 class="x as-h3">C<\/h2>/);
  assert.match(out, /<h3 class="as-h4" style="color:red">H<\/h3>/);
  const same = "<h1>A</h1><h2>B</h2><h3>C</h3><h3>D</h3><h2>E</h2>";
  assert.equal(normalizeHeadings(same), same);
});

// ---------- opt-out ----------
test("opt-out is kept whole in text, and nowhere else is touched", () => {
  assert.equal(keepOptOutWhole("<p>Your opt-out, and opt-outs.</p>"), '<p>Your <span class="nb">opt-out</span>, and <span class="nb">opt-outs</span>.</p>');
  // Links, buttons and summaries can lay children out as boxes: one wrapper keeps their spaces.
  assert.equal(keepOptOutWhole('<a class="btn" href="/opt-out">Free Opt-Out</a>'), '<a class="btn" href="/opt-out"><span class="nbt">Free <span class="nb">Opt-Out</span></span></a>');
  const untouched = '<script>var a = "opt-out";</script><img alt="opt-out"><!-- opt-out --><svg><title>opt-out</title></svg><textarea>opt-out</textarea>';
  assert.equal(keepOptOutWhole(untouched), untouched);
  assert.equal(plainText('<p>Your <span class="nb">opt-out</span></p>'), "<p>Your opt-out</p>");
});
test("the terms pages are not touched by any body change", () => {
  const main = "<h2>Opt-out</h2><h4>opt-out</h4>";
  for (const p of ["/terms-of-service", "/terms-of-service/upcoming"]) assert.ok(renderPage(SITES.com, pageOf({ path: p, main })).includes(main));
});

// ---------- tables ----------
const TABLE = '<table class="guide-table"><thead><tr><th>Company</th><th>What it does</th><th>Source</th></tr></thead><tbody><tr><td>A &amp; B</td><td>Text.</td><td><a href="https://a.example/">https://a.example/</a></td></tr></tbody></table>';
test("tables carry column names and roles for the phone layout, with the same words", () => {
  const out = stackTables(TABLE);
  assert.match(out, /<td role="cell" data-label="What it does">Text\./);
  assert.match(out, /<table class="guide-table stack-table" role="table">/);
  assert.equal((out.match(/role="columnheader"/g) || []).length, 3);
  assert.equal(out.replace(/<[^>]*>/g, ""), TABLE.replace(/<[^>]*>/g, ""));
  assert.deepEqual(tableRows(out), [{ name: "A & B", url: "https://a.example/" }]);
});

// ---------- dates and search data ----------
test("page dates: unchanged words keep their day, changed words get the build's day", () => {
  const page = { path: "/x", h1: "X", capsule: "One.", main: "<p>Body</p>" };
  const first = datePages("org", [page], {}, new Date("2026-11-10T12:00:00Z"));
  assert.equal(first["org/x"].date, "2026-11-10");
  datePages("org", [page], first, new Date("2026-12-23T12:00:00Z"));
  assert.equal(page.dateModified, "2026-11-10");
  page.main = '<p class="new">Body</p>';
  datePages("org", [page], first, new Date("2026-12-23T12:00:00Z"));
  assert.equal(page.dateModified, "2026-11-10", "markup alone is not a new version");
  page.main = "<p>New body</p>";
  datePages("org", [page], first, new Date("2026-12-23T12:00:00Z"));
  assert.equal(page.dateModified, "2026-12-23");
});
test("the recorded page dates are real days, none in the future", () => {
  const dates = JSON.parse(read("src/page-dates.json"));
  assert.ok(Object.keys(dates).length > 40);
  for (const [key, value] of Object.entries(dates)) {
    assert.match(value.date, /^2026-\d{2}-\d{2}$|^202[7-9]-\d{2}-\d{2}$/, key);
    assert.ok(Date.parse(value.date) <= Date.now() + 864e5, key);
  }
});
test("both guides carry article data, and the company map lists its companies", () => {
  const guide = pageOf({ path: "/guides/ai-training-data-licensing/", trailingSlash: true, h1: "How it works.", dateModified: "2026-12-21" });
  addSearchData(SITES.org, [guide]);
  const html = renderPage(SITES.org, guide);
  const article = node(html, "Article");
  assert.equal(article.headline, "How it works");
  assert.equal(article.datePublished, "2026-10-06");
  assert.equal(article.dateModified, "2026-12-21");
  assert.equal(node(html, "WebPage").dateModified, "2026-12-21");
  assert.match(html, /og:type" content="article"/);
  const map = pageOf({ path: "/guides/ai-training-data-licensing-companies/", trailingSlash: true, main: TABLE, dateModified: "2026-11-10" });
  addSearchData(SITES.com, [map]);
  const list = node(renderPage(SITES.com, map), "ItemList");
  assert.equal(list.numberOfItems, 1);
  assert.deepEqual(list.itemListElement[0].item, { "@type": "Organization", name: "A & B", url: "https://a.example/" });
});
test("the Unfair Use page credits the Substack original and stays out of sitemap.xml", () => {
  const page = pageOf({ path: UNFAIR_USE.path, dateModified: "2026-11-10" });
  addSearchData(SITES.org, [page]);
  const html = renderPage(SITES.org, page);
  assert.ok(html.includes(`<link rel="canonical" href="${UNFAIR_USE.original}">`));
  assert.equal(node(html, "Article").url, UNFAIR_USE.original);
  assert.ok(!sitemapXml(SITES.org, [page]).includes("unfair-use"));
});
test("Credtent's own profiles are listed once, all of them company accounts", () => {
  const same = organizationNode(SITES.com).sameAs;
  assert.equal(new Set(same).size, same.length);
  assert.ok(same.length >= 9);
  assert.ok(!same.some((url) => /burgess|buckwalter/i.test(url)));
});
test("sitemap.xml shows each page's own date", () => {
  const xml = sitemapXml(SITES.org, [{ path: "/", dateModified: "2026-11-17" }, { path: "/opt-out", dateModified: "2026-12-21" }, { path: "/hidden", noindex: true }]);
  assert.match(xml, /<loc>https:\/\/credtent\.org\/<\/loc><lastmod>2026-11-17</);
  assert.match(xml, /opt-out<\/loc><lastmod>2026-12-21</);
  assert.ok(!xml.includes("hidden"));
  assert.throws(() => sitemapXml(SITES.org, [{ path: "/undated" }]), /No date/);
});
test("llms.txt lists only searchable pages and refuses a page that is not built", () => {
  const text = "# T\n- [A](https://credtent.org/a): a.\n- [B](https://credtent.org/b): b.\n- [C](https://credtent.com/c): c.\n";
  assert.equal(searchableOnly(text, SITES.org, [{ path: "/a" }, { path: "/b", noindex: true }]), "# T\n- [A](https://credtent.org/a): a.\n- [C](https://credtent.com/c): c.\n");
  assert.throws(() => searchableOnly(text, SITES.org, [{ path: "/a" }]), /not built/);
});
test("the archived Disney essay has its title back and no subscribe box", () => {
  assert.match(buildSource, /const DISNEY_TITLE = "Disney's AI Gambit: How a Billion-Dollar Deal and a Cease-and-Desist Letter Are Forcing Generative AI to License Content"/);
  const source = fs.readFileSync(path.join(ROOT, "../parking/blog/disneys-ai-gambit-how-a-billion-dollar.html"), "utf8");
  assert.match(source, /Stay Connected/);
  const drop = new Function(`return ${buildSource.match(/drop: (\/<div class="sidebar-card">.*\/)\n/)[1]}`)();
  const left = source.replace(drop, "");
  assert.ok(!/Stay Connected|<form/.test(left));
  assert.ok(/Protect Your Work/.test(left) && /Table of Contents/.test(left) && />Topics</.test(left));
});

// ---------- motion ----------
test("the moving heroes get a pause button with a name, and pausing stops every endless movement", () => {
  const js = read("src/js/motion.js");
  for (const text of ["Pause motion", "Play motion", "aria-label", "motion-paused"]) assert.ok(js.includes(text), text);
  const paused = [...css.matchAll(/([^{}]*\.motion-paused[^{}]*)\{[^}]*animation-play-state/g)].map((m) => m[1]).join(",");
  const all = css + read("src/styles/refine-com.css").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of all.matchAll(/([^{}]+)\{[^{}]*animation:[^;}]*infinite/g)) {
    const last = m[1].trim().split(/[\s,]+/).pop();
    assert.ok(paused.includes(last), `${last} keeps moving when paused`);
  }
});

// ---------- launch checks ----------
const NOW = new Date("2027-01-02T12:00:00Z");
test("offer dates: a past deadline is caught in words and in search data; other past dates are not offers", () => {
  for (const html of [
    "<p>Anyone who starts paying for auditing by December 31, 2026 will not pay it for as long as they keep paying.</p>",
    "<p>Launch pricing through 2026.</p>",
    "<p>US$49 a year until 31 December 2026</p>",
    "<p>The price holds through Dec. 31, 2026.</p>",
    '<script type="application/ld+json">{"@type":"Offer","priceValidUntil":"2026-12-31"}</script>'
  ]) assert.equal(offerDatesPast(html, NOW).length, 1, html);
  for (const html of [
    "<p>Work created before November 2022, the public release of ChatGPT.</p>",
    "<p>The notice went out effective August 2, 2026.</p>",
    "<p>Announced on February 3, 2026, the marketplace has a price list.</p>",
    "<p>Effective Date: May 27, 2025</p>",
    "<p>Pay by December 31, 2027 to keep the price.</p>"
  ]) assert.deepEqual(offerDatesPast(html, NOW), [], html);
  const offer = "<p>Pay by December 31, 2026 to keep the price.</p>";
  assert.deepEqual(offerDatesPast(offer, new Date("2027-01-01T07:59:00Z")), [], "the last day counts to midnight Pacific");
  assert.equal(offerDatesPast(offer, new Date("2027-01-01T08:00:00Z")).length, 1);
});
test("PENDING text and links to the two unlaunched hosts are caught wherever they are served", () => {
  const ids = (rel, raw, site = "org") => servedProblems(site, rel, raw, NOW).map((p) => `${p.id}${p.held ? " held" : ""}`);
  assert.deepEqual(ids("a/index.html", "<p>Last Updated: LAUNCH-DATE-PENDING</p>"), ["pending-text"]);
  assert.deepEqual(ids("app.js", "var t = 'PRICE PENDING';"), ["pending-text"]);
  assert.deepEqual(ids("a/index.html", '<div class="embed-pending">pending review</div>'), []);
  assert.deepEqual(ids("a/index.html", '<a href="https://registry.credtent.org/x">x</a>'), ["unlaunched-host-link"]);
  assert.deepEqual(ids("a/index.html", "<a href='//badges.credtent.org/creative-origin'>x</a>"), ["unlaunched-host-link"]);
  assert.deepEqual(ids("vercel.json", '{"destination":"https://registry.credtent.org/"}'), ["unlaunched-host-link"]);
  assert.deepEqual(ids("a/index.html", '<a href="https://app.credtent.org/login">x</a>'), []);
});
test("two known, held items warn instead of stopping a build, and only in their own place", () => {
  const upcoming = "<p>Effective Date: EFFECTIVE-DATE-PENDING (30 days after the section 12 notice email)</p>";
  assert.deepEqual(servedProblems("com", "terms-of-service/upcoming/index.html", upcoming, NOW).map((p) => p.held), [true]);
  assert.deepEqual(servedProblems("com", "terms-of-service/upcoming/index.html", `${upcoming}<p>PRICE-PENDING</p>`, NOW).map((p) => Boolean(p.held)), [false]);
  assert.deepEqual(servedProblems("com", "pricing/index.html", upcoming, NOW).map((p) => Boolean(p.held)), [false]);
  const old = "<p>Basic plan price. Available through November 30, 2025.</p>";
  assert.deepEqual(servedProblems("org", "parking/lws/index.html", old, NOW).map((p) => p.held), [true]);
  assert.deepEqual(servedProblems("org", "lws/index.html", old, NOW).map((p) => Boolean(p.held)), [false]);
});
test("creative-origin stays out of search in production", () => {
  assert.ok(staysNoindex("creative-origin/index.html"));
  assert.match(buildSource, /page\.path === "\/creative-origin"\) page\.noindex = true/);
  assert.match(buildSource, /"\/creative-origin",\n\s*"\/creative-origin\/",/);
});
