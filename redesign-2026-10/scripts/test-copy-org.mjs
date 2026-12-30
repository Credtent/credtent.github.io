// Wording and links on credtent.org and on the ported pages, read from a build.
// Run after a build: node --test scripts/test-copy-org.mjs   (SITE_OUT=<folder> reads a build made elsewhere)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { servedProblems } from "./check-launch.mjs";

const root = path.resolve(import.meta.dirname, "..");
const OUT = process.env.SITE_OUT ? path.resolve(process.env.SITE_OUT) : path.join(root, "sites");
const OPT_OUT_FLOW_HOST = /^https:\/\/app\.credtent\.org\//;
// Retired hosts. No page or asset may send a reader to them.
const RETIRED_HOSTS = /\b(?:registry|badges)\.credtent\.org/i;
const NOTICE_SENTENCE = "Moving a licensable work back to opt-out takes written notice, and under the Standard Corpus addendum it takes effect 120 days after Credtent receives the notice.";

function files(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files(p, out);
    else if (/\.(?:html|xml|txt|json|js|css|svg|webmanifest)$/.test(e.name)) out.push(p);
  }
  return out;
}

const read = (site, page) => fs.readFileSync(path.join(OUT, site, page, "index.html"), "utf8");
const decode = (s) => s.replace(/&nbsp;|&#160;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = (html) => decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/ ([.,;:?])/g, "$1").trim();
const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const count = (haystack, needle) => haystack.split(needle).length - 1;
// Order is checked on the words, not the markup, so a heading level or a wrapped term cannot break it.
const comesBefore = (words, first, second) => words.includes(first) && words.includes(second) && words.indexOf(first) < words.indexOf(second);
const page = (site, name) => {
  const html = read(site, name);
  const main = mainOf(html);
  return { html, main, text: text(main) };
};
// Every link in a piece of markup as { href, label }.
const links = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: decode(m[1]), label: text(m[2]) }));
// A card is found by the words of its heading, whatever the heading's level or markup.
const card = (html, heading) => html.match(/<article class="card"[^>]*>[\s\S]*?<\/article>/g).find((c) => text((c.match(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>/) || ["", ""])[1]) === heading);
const answer = (html, question) => {
  const found = [...html.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].find((m) => text(m[1]) === question);
  return found && text(found[2]);
};

for (const site of ["org", "com"]) {
  test(`${site}: nothing in the build points to a retired Credtent host`, () => {
    const found = files(path.join(OUT, site)).filter((f) => RETIRED_HOSTS.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(OUT, f));
    assert.deepEqual(found, []);
  });
}

test("opt-out: changing your mind and leaving a license are two cards", () => {
  const { main, text: words } = page("org", "opt-out");
  assert.equal(text(card(main, "You can change your mind.")), "You can change your mind. You can update preferences later. Opting out and licensing are separate choices.");
  assert.equal(text(card(main, "If you license first, then opt out.")), `If you license first, then opt out. ${NOTICE_SENTENCE}`);
  assert.equal(count(words, NOTICE_SENTENCE), 1);
});

test("opt-out: the three added questions are on the page and in the search data", () => {
  const { html } = page("org", "opt-out");
  const added = {
    "Is the opt-out free?": "Registering a work for the opt-out costs nothing, and the opt-out is not a trial. Credtent does not plan to charge for the free opt-out.",
    "Can I opt out now and license later?": "Yes. The same account that records your opt-out can license your work on your terms, if you choose to opt in.",
    "What if an AI company ignores my opt-out?": "We cannot guarantee that every company will act on your request. Credtent keeps a dated record of each notice it sends, and you can point to that record as evidence that the notice was sent."
  };
  const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n");
  for (const [q, a] of Object.entries(added)) {
    assert.equal(answer(html, q), a);
    assert.ok(data.includes(JSON.stringify(q)) && data.includes(JSON.stringify(a)), `search data lacks: ${q}`);
  }
});

test("wording that must not move is still word for word", () => {
  const optOut = page("org", "opt-out");
  assert.ok(text(card(optOut.main, "It is free.")).endsWith("Credtent does not plan to charge for the free opt-out."));
  assert.ok(page("org", "guides/ai-training-data-licensing").text.includes(NOTICE_SENTENCE));
  const premium = page("org", "").main.match(/<section class="section" id="premium">[\s\S]*?<\/section>/)[0];
  assert.match(text(premium), /Opt-Out Premium for individuals US\$49 a year Audits for one creative's works\. Opt-Out Premium for rights holders from US\$299 a year, scaling with catalog size/);
});

test("home: the licensing route is in the upper half, and the audit section leads to Opt-Out Premium", () => {
  const { main, text: words } = page("org", "");
  assert.equal(count(words, "Would you rather license your work and be paid for it? See how licensing works."), 1);
  const route = links(main).find((l) => l.label === "See how licensing works");
  assert.equal(route?.href, "https://credtent.com/content-owners");
  assert.ok(comesBefore(words, "Would you rather license", "How your opt-out works"), "the licensing route is too far down");
  const premium = main.match(/<section class="section" id="premium">[\s\S]*?<\/section>/)[0];
  assert.ok(links(premium).some((l) => l.href === "/premium"), "the audit section does not link to /premium");
});

test("Creative Consent: pages that wait for the platform list and the guide say so", () => {
  const home = page("org", "");
  assert.ok(home.text.includes("Creative Consent uses three labels to describe how platforms handle AI training. The platform list is in preparation."));
  assert.ok(!home.text.includes("See how the platforms where you publish handle AI training"));
  assert.ok(home.text.includes("You can record your AI-training preferences and learn your options."));
  assert.ok(!home.text.includes("see how the platforms you use treat your work"));

  const status = "The platform list and the guide are in preparation.";
  const consent = page("org", "creative-consent");
  assert.ok(comesBefore(consent.text, status, "Your work is protected by default"), "the status is not near the top");
  assert.ok(consent.text.includes("Each assessment will show the terms we read, the choices the platform offers, and who is covered."));
  assert.ok(!consent.text.includes("Each assessment shows"));

  const list = page("org", "creative-consent/platforms");
  assert.ok(list.text.includes("The platform list is in preparation. It will show each platform's policy, the choices it offers, and its Creative Consent label."));
  assert.ok(!list.text.includes("The platform list shows"));
  assert.ok(page("org", "creative-consent/guide").text.includes("The guide is in preparation."));
});

test("forms that open an email say so on the button", () => {
  const labels = (name) => [...page("org", name).main.matchAll(/<button class="btn" type="submit">([^<]*)<\/button>/g)].map((m) => m[1]);
  assert.deepEqual(labels("contact"), ["Open in email"]);
  assert.deepEqual(labels("creative-consent"), ["Open in email", "Email us to subscribe"]);
});

test("opt-out limits: the free opt-out comes first, the company link second", () => {
  const { main } = page("org", "resources/opt-out-limitations");
  const at = links(main).filter((l) => ["Start your free opt-out", "Licensing questions for companies"].includes(l.label));
  assert.deepEqual(at.map((l) => l.label), ["Start your free opt-out", "Licensing questions for companies"]);
  assert.match(at[0].href, OPT_OUT_FLOW_HOST);
});

test("Creative Origin: the page points to the badge builder and stays out of search", () => {
  const { html, main, text: words } = page("org", "creative-origin");
  assert.ok(words.includes("The multi-format composer is not available right now."));
  assert.ok(!words.includes("The composer lives on the registry."));
  assert.equal(links(main).find((l) => l.label === "Use the badge builder")?.href, "/badge-builder");
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.ok(!fs.readFileSync(path.join(OUT, "org", "sitemap.xml"), "utf8").includes("/creative-origin"));
  assert.ok(!page("org", "badge-builder").text.includes("Open the multi-format composer"));
  // EB 2026-12-28: no page promises the composer.
  assert.match(html, /<meta name="description" content="The multi-format Creative Origin composer is not available right now\.">/);
  assert.ok(words.includes("For a work with one label, the free badge builder makes a badge you can download."));
  for (const f of files(path.join(OUT, "org"))) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /composer (?:lives|builds)/i, path.relative(OUT, f));
});

test("blog: no note about how a card was titled", () => {
  assert.ok(!page("org", "blog").text.includes("This card uses a descriptive title"));
});

// The finished standards page (source check of 2026-12-27). Hidden from search until EB approves its text.
const standardsRows = (main) => [...main.matchAll(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g)].map((m) => [...m[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => r[1]));

test("standards: the specification has its own name and links to its own site", () => {
  const { main, text: words } = page("org", "standards");
  assert.ok(!/CAI technical specification/i.test(words));
  const first = standardsRows(main)[0][0];
  assert.match(text(first), /^C2PA \(Coalition for Content Provenance and Authenticity\) /);
  assert.deepEqual(links(first), [{ href: "https://c2pa.org/", label: "c2pa.org" }]);
  assert.ok(words.includes("We reference C2PA openly and recommend creatives support tools that work with it."));
});

test("standards: the number of efforts in the text is the number of table rows", () => {
  const { main, text: words } = page("org", "standards");
  const rows = standardsRows(main);
  assert.deepEqual(rows.map((r) => r.length), [7, 5, 4, 4]);
  assert.ok(words.includes("This catalog lists twenty separate badge schemes, registries, watermarking systems, licensing protocols, and mandates."));
  for (const row of rows.flat()) assert.equal(links(row).filter((l) => l.href.startsWith("https://")).length, 1, text(row));
});

test("standards: statements the source check found wrong or could not verify are gone", () => {
  const { text: words } = page("org", "standards");
  for (const gone of [
    /physical product packaging/i, /open license/i, /v3\.1/i, /Credibility Council/i, /Membership-verified/i, /editor-test/i,
    /Over 5,000 members/i, /most widely adopted/i, /Linux Foundation/i, /M365/, /Meta Seal/i, /Hardware-secured/i, /originproject/i,
    /Glaze/, /W3C-developed/i, /Co-founded by/i, /Doug Leeds/i, /require AI tool disclosure/i, /VES On-Set/i, /general-purpose AI model providers/i,
    /visible labels/i, /\b(?:Suno|Udio|Klay|ElevenLabs|STVDIO)\b/, /Creative Coalition/i, /General Assembly/i, /2026-05-20|By mid-2026|pre-2022/i
  ]) assert.ok(!gone.test(words), String(gone));
});

test("standards: the Tower of Babel line names no organization, and early 2024 is said once", () => {
  const { text: words } = page("org", "standards");
  assert.ok(words.includes("We call the state of AI disclosure for creative work the Tower of Babel problem."));
  assert.equal(count(words, "early 2024"), 1);
});

test("standards: the page date waits for EB's approval, and an unset date cannot be published", async () => {
  const { STANDARDS_APPROVED, standardsDate } = await import("../src/lib/standards.mjs");
  const { html, text: words } = page("org", "standards");
  assert.ok(words.includes(`Last updated ${standardsDate()}`));
  const blocked = servedProblems("org", "standards/index.html", html).some((p) => p.id === "pending-text" && !p.held);
  assert.equal(blocked, STANDARDS_APPROVED === "");
});

test("standards: hidden from search, out of the sitemap and the crawler text file, and its links work", () => {
  const { html, main } = page("org", "standards");
  assert.match(html, /<meta name="robots" content="noindex/);
  for (const f of ["sitemap.xml", "llms.txt"]) assert.ok(!fs.readFileSync(path.join(OUT, "org", f), "utf8").includes("credtent.org/standards"), f);
  assert.equal(links(main).find((l) => l.label === "Browse the badges")?.href, "/badges/");
  assert.equal(links(main).find((l) => l.label.startsWith("How certification works"))?.href, "https://credtent.com/certified-publisher");
  assert.equal(links(main).find((l) => l.label === "how to read this page")?.href, "#how-to-read");
  assert.match(main, /id="how-to-read"/);
});

test("the auditing offer runs to January 31, 2027 Pacific, and from February 1 the launch check names both pages", () => {
  const ended = (now) => ["com", "org"].flatMap((site) => files(path.join(OUT, site)).flatMap((f) => {
    const rel = path.relative(path.join(OUT, site), f).split(path.sep).join("/");
    return servedProblems(site, rel, fs.readFileSync(f, "utf8"), now).filter((p) => p.id === "offer-date-past" && !p.held).map(() => `${site}/${rel}`);
  })).sort();
  assert.deepEqual(ended(new Date("2027-02-01T07:59:00Z")), []);
  assert.deepEqual(ended(new Date("2027-02-01T08:00:00Z")), ["com/pricing/index.html", "org/guides/ai-training-data-licensing/index.html"]);
});

test("payout: every built page that states the split or the fee names the third-party transaction costs (EB 2026-12-28)", () => {
  const stated = [];
  for (const site of ["com", "org"]) for (const f of files(path.join(OUT, site)).filter((f) => /\.(?:html|txt)$/.test(f))) {
    const rel = path.relative(OUT, f).split(path.sep).join("/");
    // The Terms keep their own wording.
    if (rel.includes("/terms-of-service/")) continue;
    const raw = decode(fs.readFileSync(f, "utf8"));
    assert.doesNotMatch(raw, /\bgross (?:licensing )?revenue|costs and taxes/i, rel);
    if (!/\b85\s?\/\s?15\b|Credtent's 15%|15% platform fee/.test(raw)) continue;
    stated.push(rel);
    assert.ok(raw.includes("minus third-party transaction costs"), `${rel} leaves the costs out`);
  }
  assert.deepEqual(stated.sort(), ["com/about/index.html", "com/content-owners/index.html", "com/faq/index.html", "com/llms.txt", "com/pricing/index.html", "org/guides/ai-training-data-licensing/index.html"]);
  const guide = page("org", "guides/ai-training-data-licensing").text;
  assert.ok(guide.includes("Under Credtent's standard 85/15 terms, rights holders and data providers receive what Credtent receives for a license of their content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction."));
  assert.ok(guide.includes("Until then, licensing costs only Credtent's 15% on deals it makes. Third-party transaction costs come out of a license payment."));
  assert.ok(fs.readFileSync(path.join(OUT, "com", "llms.txt"), "utf8").includes("Licensing is open to anyone at Credtent's 15% on deals it makes. Under Credtent's standard 85/15 terms, you receive what Credtent receives for a license of your content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction. A paid licensing plan"));
});

test("payout: every built page and text file words the formula in the approved form (EB 2026-12-28)", () => {
  const form = /Under Credtent's standard 85\/15 terms(?: for Starter Partners)?, (?:you receive what Credtent receives for a license of your content|[a-z ]+ receives? what Credtent receives for a license of their content), minus Credtent's 15% platform fee, minus third-party transaction costs\. The Terms of Service list every deduction\./g;
  let seen = 0;
  for (const site of ["com", "org"]) for (const f of files(path.join(OUT, site)).filter((f) => /\.(?:html|txt)$/.test(f))) {
    const raw = decode(fs.readFileSync(f, "utf8")).replace(/\s+/g, " ");
    const said = count(raw, "what Credtent receives");
    assert.equal((raw.match(form) || []).length, said, `${path.relative(OUT, f)} words the payout another way`);
    assert.doesNotMatch(raw, /the rest of each license payment/, path.relative(OUT, f));
    seen += said;
  }
  assert.ok(seen > 0, "no page carries the formula");
});

test("payout: no built page or text file says what the fee covers (cut by EB 2026-12-29)", () => {
  for (const site of ["com", "org"]) for (const f of files(path.join(OUT, site))) {
    assert.doesNotMatch(decode(fs.readFileSync(f, "utf8")).replace(/\s+/g, " "), /\bfee covers the platform\b/i, path.relative(OUT, f));
  }
});

test("company map: links show site names, each one distinct and kept on one line", () => {
  const { main } = page("com", "guides/ai-training-data-licensing-companies");
  const tables = main.match(/<table\b[\s\S]*?<\/table>/g).join("\n");
  const shown = links(tables);
  assert.equal(shown.length, 21);
  assert.match(read("com", "guides/ai-training-data-licensing-companies"), /"numberOfItems":16,/);
  assert.deepEqual(shown.filter((l) => /^https?:|^www\.|\/$/.test(l.label)).map((l) => l.label), []);
  assert.equal(new Set(shown.map((l) => l.label)).size, shown.length);
  // Table cells may break anywhere, so a name without this splits inside a word ("wirestock.i" / "o").
  assert.equal(count(tables, '<span style="white-space:nowrap">'), shown.length);
  for (const { href, label } of shown) {
    const target = new URL(href, "https://credtent.com");
    assert.equal(label.split("/")[0], target.hostname.replace(/^www\./, ""), `${label} does not name the site it opens`);
  }
});
