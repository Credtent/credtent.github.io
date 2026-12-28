import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RULES, scanText, run, served, jekyllExcludes } from "./check-live-copy.mjs";
import { findNames, MISSING_MESSAGE } from "./private-names.mjs";

const hit = (html, id) => { const r = RULES.find((x) => x.id === id); const t = scanText(html); return r.test ? r.test(t) : r.re.test(t); };
// Ten synthetic entries: the loader treats a shorter list as missing.
const LIST = ["Example Corp", "Acmeworks", "Filler One", "Filler Two", "Filler Three", "Filler Four", "Filler Five", "Filler Six", "Filler Seven", "Filler Eight"].join("\n");
const tmp = (files) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "live-copy-"));
  for (const [rel, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), body); }
  return dir;
};

test("fails closed with no names list", () => {
  const root = tmp({ "index.html": "<p>ok</p>" });
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: "" }, localFile: null, root }).includes(MISSING_MESSAGE));
});
test("a listed name fails with file, line and rule only, never the name", () => {
  const root = tmp({ "a.html": "<p>ok</p>\n<p>Example Corp signed</p>", "notes/b.md": "Example Corp" });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  assert.deepEqual(fails.sort(), ["a.html:2: private-name", "notes/b.md:1: private-name"]);
  assert.ok(fails.every((f) => !/Example/.test(f)));
});
test("claim failures print no page text", () => {
  const root = tmp({ "p.html": "<p>Opt-Out Premium is $249 a year</p>" });
  assert.deepEqual(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }), ["p.html:1: superseded-249"]);
});
test("LD-072 (2026-11-17): the $49 Opt-Out Premium auditing price passes", () => {
  const root = tmp({ "p.html": "<p>Auditing is Opt-Out Premium, $49 a year for an individual or from $299 a year for an organization, scaling with catalog size.</p>" });
  assert.deepEqual(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }), []);
  assert.ok(!RULES.some((r) => r.id === "hidden-49-premium"));
});
test("coverage: _config.yml excludes are skipped; underscore, dot and unlisted files are scanned; include wins", () => {
  const root = tmp({ "_config.yml": "exclude:\n  - drafts\ninclude:\n  - drafts/keep.md\n", "drafts/x.md": "x", "drafts/keep.md": "k", ".well-known/y.txt": "y", "_includes/z.html": "z", "data.csv": "a,b", ".github/w.yml": "w" });
  assert.deepEqual(jekyllExcludes(root), ["drafts"]);
  assert.deepEqual(served(root), [".well-known/y.txt", "_config.yml", "_includes/z.html", "data.csv", "drafts/keep.md"]);
  // The name scan follows the S3 sync, which publishes excluded files too.
  assert.ok(served(root, { forNames: true }).includes("drafts/x.md"));
});
test("names in paths, includes, Markdown, CSV and escaped JSON are found; Liquid needs review", () => {
  const root = tmp({ "case-studies/acmeworks/index.html": "<p>ok</p>", "_includes/footer.html": "<p>Acmeworks</p>", "page.markdown": "Acmeworks", "data.csv": "x,Acmeworks", "data.json": '{"n":"\\u0041cmeworks"}', "liq.html": '---\n---\n<p>{{ "Acme" | append: "works" }}</p>' });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  for (const f of ["_includes/footer.html:1: private-name", "page.markdown:1: private-name", "data.csv:1: private-name", "data.json:1: private-name", "liq.html:0: liquid-needs-review", "liq.html:3: private-name"]) assert.ok(fails.includes(f), f);
  // A path that names a listed entry is printed only as a short hash.
  assert.ok(fails.some((f) => /^\[redacted:[0-9a-f]{12}\]:0: private-name-in-path$/.test(f)));
  assert.ok(fails.every((f) => !/acmeworks/i.test(f)));
});
test("markup that renders the same does not hide a claim", () => {
  assert.ok(hit("<p>The opt-out is al<b>ways</b> free.</p>", "free-forever-promise"));
  assert.ok(hit("<p>Opt-Out Premium is $2<span>49</span> a year</p>", "superseded-249"));
  assert.ok(hit("<style>.p::after{content:'always free'}</style>", "free-forever-promise"));
  assert.ok(hit("<script>el.textContent='always free'</script>", "free-forever-promise"));
  assert.ok(hit("<p title=always&#32;free>x</p>", "free-forever-promise"));
  assert.ok(hit("<p>Under its terms, 85% of revenue goes to owners.</p>", "85-without-standard-terms"));
  assert.ok(hit("<p>Credtent also audits AI models periodically.</p>", "present-tense-audits"));
});
test("entities, attributes and JSON-LD are decoded and scanned", () => {
  assert.ok(hit("<p>a &mdash; b</p>", "em-dash"));
  assert.ok(hit("<p>a &#x2014 b</p>", "em-dash"));
  assert.ok(hit("<p>free&nbsp;forever</p>", "free-forever-promise"));
  assert.ok(hit("<img alt='Opt-Out Premium is &#x24;249 a year'>", "superseded-249"));
  assert.ok(hit('<div data-x="legally obligates"></div>', "pbc-legal-duty-claim"));
  assert.ok(hit('<script type="application/ld+json">{"t":"85% of every deal"}</script>', "85-every-deal"));
});
test("the review's misses are caught", () => {
  assert.ok(hit("<p>take control with a free opt-out, forever.</p>", "forever-near-free"));
  assert.ok(hit("<p>Built into every contract.</p>", "every-contract-or-no-exceptions"));
  assert.ok(hit("<p>Every deal Credtent closes returns 85% of revenue.</p>", "every-contract-or-no-exceptions"));
  assert.ok(hit("<li>Everything in Opt-Out Premium</li>", "premium-included-in-49"));
  assert.ok(hit("<p>and credtent does not plan to charge</p>", "lowercase-brand"));
  assert.ok(!hit("<p>hello@credtent.org and credtent.com</p>", "lowercase-brand"));
  assert.ok(hit("<p>As a Delaware Public Benefit Corporation, Credtent acts as a neutral agent</p>", "pbc-as-cause-of-neutrality"));
});
test("the soft free line and standard-terms 85/15 pass", () => {
  assert.ok(!hit("<p>Credtent does not plan to charge for the free opt-out.</p>", "free-forever-promise"));
  assert.ok(!hit("<p>Under Credtent's standard terms, content partners keep 85% of each licensing deal.</p>", "85-every-deal"));
});
test("names hide in comments, scripts, data attributes, entities and split strings, and are still found", () => {
  const list = { names: ["Example Corp"], allow: new Set() };
  for (const raw of ["<!-- Example Corp -->", "<script>x='Example Corp'</script>", '<i data-x="Example Corp">', "Exa&#x6d;ple Corp", "Exam​ple Corp", "Ex<b>ample</b> Corp", '"Example" + " Corp"']) {
    assert.equal(findNames(raw, ["a.html"], list).length, 1, raw);
  }
});

test("round four: UTF-16, NUL bytes, duplicate config keys, Liquid without front matter, render-time text", () => {
  const root = tmp({ "_config.yml": "exclude: [a]\nexclude: [b]\n", "plain.md": "{{ site.title }}", "s.html": "<script>t=atob('QQ==')</script>" });
  fs.writeFileSync(path.join(root, "utf16.html"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("<p>Acmeworks</p>", "utf16le")]));
  fs.writeFileSync(path.join(root, "nul.html"), "<p>ok<!-- \0 --> Acmeworks</p>");
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  for (const f of ["_config.yml:0: duplicate-top-level-key (exclude)", "plain.md:0: liquid-needs-review", "s.html:0: render-time-text-needs-review", "utf16.html:1: private-name", "nul.html:0: nul-byte-in-text", "nul.html:1: private-name"]) assert.ok(fails.includes(f), f);
});
test("exempt live pages are pinned: any change fails until the pin is reviewed", () => {
  const root = tmp({ "lws.html": "<p>changed</p>" });
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).some((f) => f.startsWith("lws.html:0: exempt-page-changed")));
});
test("85/15 statements need the standard qualifier; bare figures do not", () => {
  assert.ok(hit("<p>Payments follow the 85/15 split.</p>", "85-without-standard-terms"));
  assert.ok(!hit("<p>Payments follow the standard 85/15 split.</p>", "85-without-standard-terms"));
  assert.ok(!hit('<div><span>85/15</span><span>+ premium</span></div>', "85-without-standard-terms"));
  assert.ok(hit("<p>a \u2015 b</p>", "em-dash"));
});
test("the names list ignores a local file in CI and counts unique entries", async () => {
  const { loadPrivateNames } = await import("./private-names.mjs");
  assert.equal(loadPrivateNames({ CI: "true", CREDTENT_REVIEW_NAMES: "" }).missing, true);
  assert.equal(loadPrivateNames({ CREDTENT_REVIEW_NAMES: Array(12).fill("Same Name").join("\n") }).missing, true);
});
test("rules ported from the new-sites gate: whatever the deal size; every deal near 85% needs standard terms", () => {
  assert.ok(hit("<p>Royalties are paid quarterly, whatever the deal size.</p>", "every-contract-split"));
  assert.ok(hit("<p>Owners get every deal at 85% of revenue.</p>", "every-contract-or-no-exceptions"));
  assert.ok(!hit("<p>Owners approve every deal before it executes, receive 85% of licensing revenue under standard terms.</p>", "every-contract-or-no-exceptions"));
});

// Payout wording (EB cards 2026-12-28; LD-072 item 6): costs come out besides the 15% fee, so no page says "gross", and
// a page that says an owner keeps, earns or receives 85%, or that 85% flows to them, also names the third-party
// transaction costs.
test("gross-payout: gross beside revenue or a payout fails, in text, attributes and search data; other uses pass", () => {
  for (const html of [
    "<p>The split is applied to gross revenue, not net.</p>",
    "<p>Under standard terms, 85% of gross licensing revenue goes to you.</p>",
    "<p>Credtent's standard split is on the gross.</p>",
    "<p>You receive a share of the gross payout.</p>",
    '<meta name="description" content="Owners receive 85% of Gross Revenues under standard terms.">',
    '<script type="application/ld+json">{"text":"Credtent retains 15% of gross licensing revenue."}</script>',
  ]) assert.equal(hit(html, "gross-payout"), true, html);
  for (const html of [
    "<p>That claim is grossly inaccurate about licensing.</p>",
    "<p>The film was a gross-out comedy.</p>",
    "<p>You receive what Credtent receives, minus Credtent's 15% platform fee, minus third-party transaction costs.</p>",
  ]) assert.equal(hit(html, "gross-payout"), false, html);
});
test("payout-85-without-costs: fails unless the same page names the third-party transaction costs", () => {
  const costs = "<p>Third-party transaction costs come out of a license payment.</p>";
  for (const html of [
    "<p>Under standard terms, you keep 85% of each deal.</p>",
    "<p>Under our standard terms, you earn 85% of each deal we close.</p>",
    "<p>Under standard terms, the owner keeps the full 85 percent.</p>",
    '<meta name="description" content="Under standard terms, owners earn 85% of each deal.">',
    "<p>Under standard terms, owners receive 85% of each deal.</p>",
    "<p>Under standard terms, the owner receives the full 85 percent.</p>",
    "<p>Under standard terms, 85% flows to rights holders.</p>",
    "<p>Under standard terms, 85% of revenue flows to creatives each quarter.</p>",
    "<p>Under standard terms, 85% of revenue goes to creatives.</p>",
    "<p>Under standard terms, Credtent routes 85% of each deal to the owner.</p>",
    '<script type="application/ld+json">{"text":"Under standard terms, the other 85% flows to the rights holders."}</script>',
  ]) {
    assert.equal(hit(html, "payout-85-without-costs"), true, html);
    assert.equal(hit(html + costs, "payout-85-without-costs"), false, html);
  }
  // Another name for the costs does not count, and a label or a bare figure is not a payout claim.
  assert.equal(hit("<p>Under standard terms, you keep 85%.</p><p>Applicable transaction costs apply.</p>", "payout-85-without-costs"), true);
  for (const html of [
    "<h3>Standard 85/15 revenue split</h3>",
    "<div>85%</div><div>to rights holders &amp; data providers under standard terms</div>",
    "<p>You receive a statement each quarter. The standard 85/15 split applies.</p>",
  ]) assert.equal(hit(html, "payout-85-without-costs"), false, html);
});
test("the payout rules run on served pages and text files, and print the line", () => {
  const root = tmp({ "a.html": "<p>ok</p>\n<p>Under standard terms, 85% of gross revenue goes to owners.</p>", "llms.txt": "ok\nUnder standard terms, owners keep 85% of each deal." });
  assert.deepEqual(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }), ["a.html:2: gross-payout", "a.html:2: payout-85-without-costs", "llms.txt:2: payout-85-without-costs"]);
});

// Round-four verify (2026-11-02).
test("redactLine hides a multi-word entry, even split by extra spaces, and keeps the rest of the line", async () => {
  const { loadPrivateNames, redactLine, findNames: fn } = await import("./private-names.mjs");
  const list = loadPrivateNames({ CREDTENT_REVIEW_NAMES: LIST });
  for (const line of ["FAIL page.html:3: thrown near Example Corp in the text", "error: Example  Corp, then more", "Example\tCorp", "x Example-Corp y"]) {
    const out = redactLine(line, list);
    assert.equal(fn(out, [], { ...list, allow: new Set() }).length, 0, out);
    assert.match(out, /\[redacted/);
  }
  assert.equal(redactLine("FAIL a.html:1: em-dash", list), "FAIL a.html:1: em-dash");
  assert.match(redactLine("FAIL a.html:1: near Example Corp", list), /^FAIL a\.html:1: near \[redacted:[0-9a-f]{12}\]$/);
  // Each line of a multi-line message is handled on its own.
  const multi = redactLine("build failed\nsaw Example Corp here\nexit 1", list);
  assert.equal(fn(multi, [], { ...list, allow: new Set() }).length, 0);
  assert.match(multi, /^build failed\n.*\nexit 1$/);
});
test("&horbar; is an em dash; JSON and CSS escapes in non-HTML files are decoded for the claim rules", () => {
  assert.ok(hit("<p>a &horbar; b</p>", "em-dash"));
  const root = tmp({ "site.webmanifest": '{"name":"Credtent \\u2014 x"}', "s.css": ".a::after{content:\"Credtent \\2014  x\"}", "d.json": '{"t":"Credtent Ae\\u0067is"}' });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  for (const f of ["site.webmanifest:1: em-dash", "s.css:1: em-dash", "d.json:1: product-name"]) assert.ok(fails.includes(f), `${f} in ${fails}`);
});
test("a UTF-16LE page that starts with FF FE 00 00 is read as UTF-16, as browsers do", () => {
  const root = tmp({});
  fs.writeFileSync(path.join(root, "u.html"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("\0<p>Credtent Aegis</p>", "utf16le")]));
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).includes("u.html:1: product-name"));
});
test("Liquid in any served file with front matter needs review", () => {
  const root = tmp({ "llms.txt": "---\n---\n{{ 'a' | append: 'b' }}", "x.js": "---\n---\n{{ x }}", "plain.txt": "{{ not liquid without front matter }}" });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  assert.ok(fails.includes("llms.txt:0: liquid-needs-review"));
  assert.ok(fails.includes("x.js:0: liquid-needs-review"));
  assert.ok(!fails.includes("plain.txt:0: liquid-needs-review"));
});
test("_config.yml: quoted keys, a space before the colon, a second document and .nojekyll do not hide an exclude", () => {
  for (const cfg of ['exclude:\n  - p\n"exclude": []\n', "exclude:\n  - p\nexclude : []\n", "title: x\n---\nexclude:\n  - p\n"]) {
    const root = tmp({ "_config.yml": cfg, "p/a.html": "<p>Credtent Aegis</p>" });
    const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
    assert.ok(fails.some((f) => f.startsWith("_config.yml:0:")), `${JSON.stringify(cfg)} -> ${fails}`);
  }
  // With .nojekyll, Pages does not run Jekyll, so the exclude list does not apply and p/ is served.
  const root = tmp({ "_config.yml": "exclude:\n  - p\n", ".nojekyll": "", "p/a.html": "<p>Credtent Aegis</p>" });
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).includes("p/a.html:1: product-name"));
});
test("array joins and template interpolation in scripts are flagged for review", () => {
  const root = tmp({ "a.html": "<script>x=['Credtent ','Aegis'].join('')</script>", "b.html": "<script>x=`Credtent ${y}`</script>" });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root });
  assert.ok(fails.includes("a.html:0: render-time-text-needs-review"));
  assert.ok(fails.includes("b.html:0: render-time-text-needs-review"));
});
test("85/15 variants: 85 percent of every deal, 85-15 and 85 / 15", () => {
  assert.ok(hit("<p>Owners keep 85 percent of every deal.</p>", "85-every-deal"));
  assert.ok(hit("<p>Payments follow the 85-15 split.</p>", "85-without-standard-terms"));
  assert.ok(hit("<p>Payments follow the 85 / 15 split.</p>", "85-without-standard-terms"));
});
test("names in binary files are found from their text runs (PDF text, XMP and similar)", () => {
  const root = tmp({});
  fs.writeFileSync(path.join(root, "deck.pdf"), Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from([0, 1, 2, 3]), Buffer.from("(Example Corp) Tj")]));
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).includes("deck.pdf:0: private-name-in-binary"));
});
test("parking/lws.html is pinned like lws.html", () => {
  const root = tmp({ "parking/lws.html": "<p>changed</p>" });
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).some((f) => f.startsWith("parking/lws.html:0: exempt-page-changed")));
});
test("a render-time file a person has reviewed is pinned by hash; any change flags it again", async () => {
  const crypto = await import("node:crypto");
  const body = "x=`${base}a.html`";
  const root = tmp({ "c.js": body });
  const pin = crypto.createHash("sha256").update(body).digest("hex");
  assert.ok(!run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root, reviewed: new Map([["c.js", pin]]) }).includes("c.js:0: render-time-text-needs-review"));
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root, reviewed: new Map([["c.js", "0".repeat(64)]]) }).includes("c.js:0: render-time-text-needs-review"));
});
test("a claim soft-wrapped across a line break in a text file is still read", () => {
  const root = tmp({ "llms.txt": "About\nCredtent\nAegis is here" });
  assert.ok(run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).some((f) => /^llms\.txt:\d+: product-name$/.test(f)));
});

// LD-072 dated obligation (Clarke 2026-11-17): from 2027-01-01 00:00 Pacific a
// "by December 31, 2026" style deadline on a served page is stale copy.
test("stale-2026-deadline: passes before 2027-01-01 Pacific, fails from then", () => {
  const page = "<p>Start paying for auditing by December 31, 2026.</p>";
  const at = (iso) => { process.env.CHECK_NOW = iso; try { return hit(page, "stale-2026-deadline"); } finally { delete process.env.CHECK_NOW; } };
  assert.equal(at("2026-12-31T23:59:59-08:00"), false);
  assert.equal(at("2027-01-01T00:00:00-08:00"), true);
});

test("stale-2026-deadline: catches the date forms the pages use, including JSON-LD", () => {
  process.env.CHECK_NOW = "2027-01-02T00:00:00Z";
  try {
    for (const html of [
      "<p>for sign-ups by Dec 31, 2026</p>",
      "<p>through December 31 2026</p>",
      '<script type="application/ld+json">{"priceValidUntil":"2026-12-31"}</script>',
    ]) assert.equal(hit(html, "stale-2026-deadline"), true, html);
    for (const html of [
      "<p>Through 2026, licensing costs only Credtent's 15% on deals it makes.</p>",
      "<p>No plan fee in 2026; a paid licensing plan for everyone is planned for 2027, once AI-company deals close.</p>",
    ]) assert.equal(hit(html, "stale-2026-deadline"), true, html);
    assert.equal(hit("<p>December 31, 2027</p>", "stale-2026-deadline"), false);
  } finally {
    delete process.env.CHECK_NOW;
  }
});

test("the tabletop date (December 31, 2027) does not trip the 2026 rule, and its own rule fires only from 2028 Pacific", () => {
  const page = "<p>Tabletop game companies (not video game companies) that Credtent has verified receive free auditing through December 31, 2027, which Credtent may extend.</p>";
  const at = (iso, id) => { process.env.CHECK_NOW = iso; try { return hit(page, id); } finally { delete process.env.CHECK_NOW; } };
  assert.equal(at("2027-06-01T00:00:00Z", "stale-2026-deadline"), false);
  assert.equal(at("2027-12-31T23:59:59-08:00", "stale-2027-tabletop-date"), false);
  assert.equal(at("2028-01-01T00:00:00-08:00", "stale-2027-tabletop-date"), true);
  assert.equal(hit("<p>get free auditing through at least 2027</p>", "stale-2026-deadline"), false);
});

test("the approved plan line (EB 2026-12-24) passes all of 2027 and goes stale from 2028 Pacific", () => {
  const page = "<p>A paid licensing plan for everyone is planned for 2027.</p>";
  const at = (iso, id) => { process.env.CHECK_NOW = iso; try { return hit(page, id); } finally { delete process.env.CHECK_NOW; } };
  assert.equal(at("2027-01-01T00:00:00-08:00", "stale-2026-deadline"), false);
  assert.equal(at("2027-12-31T23:59:59-08:00", "stale-2027-tabletop-date"), false);
  assert.equal(at("2028-01-01T00:00:00-08:00", "stale-2027-tabletop-date"), true);
});

// The auditing offer ends January 31, 2027 (EB 2026-12-24). From February 1 Pacific its lines must be retired.
test("stale-jan-2027-offer: the January 31, 2027 offer lines pass through January 31 Pacific and fail from February 1", () => {
  const at = (iso, html) => { process.env.CHECK_NOW = iso; try { return hit(html, "stale-jan-2027-offer"); } finally { delete process.env.CHECK_NOW; } };
  for (const html of [
    "<p>Start paying by January 31, 2027, and you will not pay the paid licensing plan planned for 2027 for as long as you keep paying the auditing fee.</p>",
    "<p>Start paying for auditing by Jan. 31, 2027 and you never pay the paid licensing plan.</p>",
    '<script type="application/ld+json">{"text":"Anyone who starts paying for auditing by January 31, 2027 will not pay it."}</script>',
  ]) {
    assert.equal(at("2027-01-31T23:59:59-08:00", html), false, html);
    assert.equal(at("2027-02-01T00:00:00-08:00", html), true, html);
    assert.equal(at("2027-12-31T23:00:00-08:00", html), true, html);
  }
  // Other lines, and the sitemap form of the date (a page changed that day), are not the offer.
  for (const html of [
    "<p>A paid licensing plan for everyone is planned for 2027.</p>",
    "<p>free auditing through December 31, 2027, which Credtent may extend.</p>",
    "<lastmod>2027-01-31</lastmod>",
  ]) assert.equal(at("2027-02-01T00:00:00-08:00", html), false, html);
});

// The deals clause came off the plan line on 2026-12-24 (EB). It is refused on any date.
test("deals-close-clause: the retired clause fails on any date, and the approved plan line passes", () => {
  const at = (iso, html) => { process.env.CHECK_NOW = iso; try { return hit(html, "deals-close-clause"); } finally { delete process.env.CHECK_NOW; } };
  for (const iso of ["2026-12-28T12:00:00-08:00", "2027-01-01T00:00:00-08:00", "2028-06-01T00:00:00-07:00"]) {
    for (const html of [
      "<p>A paid licensing plan for everyone is planned for 2027, once AI-company deals close.</p>",
      "<p>until a paid licensing plan arrives in 2027, once AI-company\n deals close, Credtent's only fee</p>",
      '<script type="application/ld+json">{"text":"planned for 2027, Once AI-company deals close."}</script>',
    ]) assert.equal(at(iso, html), true, `${iso} ${html}`);
    assert.equal(at(iso, "<p>A paid licensing plan for everyone is planned for 2027.</p>"), false, iso);
  }
});

test("stale-2026-deadline ignores editorial year mentions", () => {
  process.env.CHECK_NOW = "2027-06-01T00:00:00Z";
  try {
    assert.equal(hit("<h2>AI Training Data Licensing: How It Works in 2026</h2>", "stale-2026-deadline"), false);
    assert.equal(hit("<p>No plan fee in 2026; a paid licensing plan for everyone is planned for 2027.</p>", "stale-2026-deadline"), true);
  } finally {
    delete process.env.CHECK_NOW;
  }
});

test("shut-down legacy hosts (2026-12-16): a link, script or text to registry or badges .credtent.org fails; exempt legal pages are not checked", () => {
  const root = tmp({
    "a.html": '<p>ok</p>\n<p><a href="https://registry.credtent.org/creative-origin">composer</a></p>',
    "b.html": '<meta http-equiv="refresh" content="0; url=https://BADGES.credtent.org/x">',
    "c.js": "location.replace('https://registry.credtent.org/creative-origin');",
    "d.md": "See //badges.credtent.org for more.",
    "ok.html": '<p><a href="https://credtent.org/badges/#creative-origin">badges</a> and app.credtent.org and hello@credtent.org</p>',
    "terms-of-service.html": '<p>registry.credtent.org</p>'
  });
  const fails = run({ env: { CREDTENT_REVIEW_NAMES: LIST }, localFile: null, root }).filter((f) => /legacy-host/.test(f));
  assert.deepEqual(fails.sort(), ["a.html:2: legacy-host-link", "b.html:1: legacy-host-link", "c.js:1: legacy-host-link", "d.md:1: legacy-host-link"]);
});
