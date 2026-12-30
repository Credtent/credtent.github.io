// The credtent.com wording, link targets and service data, read from the page source (src/lib/com.mjs).
// Row numbers (C2, C3 and so on) are the ones in the pull request's wording table.
// Run: node --test scripts/test-copy-com.mjs. It needs no build and no private list.
import test from "node:test";
import assert from "node:assert/strict";
import { comPages } from "../src/lib/com.mjs";
import { renderPage } from "../src/lib/render.mjs";

const site = {
  id: "com",
  origin: "https://credtent.com",
  email: "hello@credtent.org",
  measurementId: "G-TEST",
  cta: { href: "https://app.credtent.org/", label: "Sign Up" },
  login: { href: "https://app.credtent.org/login", label: "Login" },
  nav: []
};
// Any photo key works: the pictures are not what this file checks.
const images = new Proxy({}, { get: (_, key) => ({ base: `/media/${String(key)}`, widths: [480, 960], width: 960, height: 640, alt: "" }) });
const pages = new Map(comPages(images).map((page) => [page.path, { page, html: renderPage(site, page) }]));

const htmlOf = (path) => pages.get(path).html;
const mainOf = (path) => htmlOf(path).match(/<main[\s\S]*<\/main>/)[0];
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const textOf = (html) => decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<\/?(?:a|strong|em|cite|span)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const text = (path) => textOf(mainOf(path));
const graph = (path) => [...htmlOf(path).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .flatMap((m) => { const data = JSON.parse(m[1]); return data["@graph"] || [data]; });
const links = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
  attrs: m[1], href: (m[1].match(/\bhref="([^"]*)"/) || [])[1], label: textOf(m[2]), button: /\bclass="[^"]*\bbtn\b/.test(m[1])
}));
const has = (path, sentence) => assert.ok(text(path).includes(sentence), `${path} is missing: ${sentence}`);
// The source and the words as shown: a phrase split by a wrapper ("<span>Opt-Out</span> Premium") must not slip by,
// and neither must one that is only in the search data or an attribute.
const lacks = (path, sentence) => assert.ok(!htmlOf(path).includes(sentence) && !textOf(htmlOf(path)).includes(sentence), `${path} still says: ${sentence}`);
// A card is found by the words of its heading, whatever the heading's level or markup.
const cardOf = (path, heading) => {
  const cards = mainOf(path).match(/<article class="card"[^>]*>[\s\S]*?<\/article>/g) || [];
  const found = cards.filter((c) => textOf((c.match(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>/) || ["", ""])[1]) === heading);
  assert.equal(found.length, 1, `${path}: one card headed "${heading}"`);
  return found[0];
};
const linkTo = (path, label) => links(mainOf(path)).filter((l) => l.label === label);

const BASELINE = "The free Baseline counts the works you add. It does not say what they are worth.";
const VALUATION = `${BASELINE} An optional paid custom valuation looks at your catalog, its evidence and its intended use, and gives you an informed starting point for a price conversation.`;

test("C2: the valuation page, its service data and the FAQ carry the same valuation summary", () => {
  has("/valuation", VALUATION);
  has("/faq", VALUATION);
  assert.equal(graph("/valuation").find((n) => n["@type"] === "Service").description, VALUATION);
  assert.equal(graph("/faq").find((n) => n["@type"] === "FAQPage").mainEntity.find((q) => q.name === "How should we read a valuation?").acceptedAnswer.text, VALUATION);
});

test("C3: the home valuation section separates the paid valuation from the free Baseline", () => {
  has("/", "A paid custom valuation assesses what your content is worth for AI licensing, so you start a price conversation with evidence. The free Baseline counts the works you add and does not say what they are worth.");
  lacks("/", "A baseline valuation comes when you register");
});

test("C4 and C5: the valuation card and questions", () => {
  assert.equal(textOf(cardOf("/valuation", "Baseline valuation")), `Baseline valuation ${BASELINE}`);
  has("/valuation", "The Baseline is a free count of your works. The paid custom valuation looks at the catalog, its evidence, and its intended use.");
  has("/valuation", "No. The diagram shows qualitative inputs only, and Credtent does not publish weights or scores.");
  lacks("/valuation", "valuation figures");
});

test("the pricing list and the services card separate the free Baseline from the paid valuation (EB 2026-12-28)", () => {
  assert.match(cardOf("/pricing", "Licensing for individuals"), /<li>Free Baseline count of your works<\/li>/);
  assert.doesNotMatch(mainOf("/pricing"), /<li>Content valuation<\/li>/);
  assert.equal(textOf(cardOf("/services", "Content valuation")), "Content valuation A paid custom valuation gives you an informed starting point for a price conversation. Explore content valuation");
  lacks("/services", "qualitative context for a pricing conversation");
});

test("every passage that mentions the Baseline says it is a count, and none calls it a valuation of worth", () => {
  let seen = 0;
  for (const [path, { html }] of pages) {
    // One block of page text, or one search-data string, at a time.
    const blocks = [
      ...[...html.replace(/<script\b[\s\S]*?<\/script>/g, " ").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1])),
      ...graph(path).flatMap((n) => [n.description, ...(n.mainEntity?.map?.((q) => q.acceptedAnswer?.text) || [])]).filter(Boolean)
    ].filter((t) => /baseline/i.test(t));
    for (const block of blocks) {
      seen++;
      assert.match(block, /Baseline (?:counts the works you add|is a free count of your works)/, `${path}: ${block}`);
    }
  }
  assert.ok(seen >= 6, `only ${seen} Baseline passages were found`);
});

test("C8: the pricing line for creatives does not offer a licensing plan", () => {
  has("/pricing", "Opt out for free, or license your work and earn from the deals Credtent closes with AI companies.");
  lacks("/pricing", "choose a licensing plan");
});

test("C9: no page says royalties", () => {
  has("/content-owners", "Four steps from catalog to payment.");
  has("/content-owners", "You are paid");
  for (const [path, { html }] of pages) assert.doesNotMatch(html, /royalt/i, path);
});

test("C10: home and content owners offer the free opt-out near the top", () => {
  for (const path of ["/", "/content-owners"]) {
    const found = linkTo(path, "Just want to opt out? It is free.");
    assert.equal(found.length, 1, path);
    assert.equal(found[0].href, "https://credtent.org/opt-out");
    // Above the first section, so a visitor sees it before scrolling through the page.
    assert.ok(mainOf(path).indexOf("Just want to opt out?") < mainOf(path).indexOf("<section"), `${path}: the line is below the opening band`);
  }
});

test("C11: the content-owner opening line names musicians and filmmakers", () => {
  has("/content-owners", "Credtent licenses work from authors, musicians, filmmakers, publishers, studios, archives, and data providers to AI companies, within limits the owner sets.");
});

test("C12: no button offers a booking, and every AI-company call button opens the AI-company form", () => {
  const calls = [];
  for (const [path] of pages) {
    for (const link of links(mainOf(path))) {
      assert.doesNotMatch(link.label, /^(?:book|schedule)\b/i, `${path}: ${link.label}`);
      if (/licensing call/.test(link.label)) calls.push([path, link.label, link.href]);
    }
  }
  assert.deepEqual(calls, [
    ["/ai-companies", "Request a licensing call", "/contact#ai-licensing"],
    ["/ai-companies", "Request a licensing call", "/contact#ai-licensing"],
    ["/pricing", "Request a licensing call", "/contact#ai-licensing"]
  ]);
  has("/ai-companies", "Request a 20-minute licensing call.");
});

test("both citation buttons open the AI-company form", () => {
  const found = linkTo("/citation-licensing", "Talk about Citation licensing");
  assert.equal(found.length, 2);
  for (const link of found) assert.equal(link.href, "/contact#ai-licensing");
  assert.ok(mainOf("/contact").includes('id="ai-licensing"'));
});

// EB 2026-12-28: the sites name the three licensed rights Train, RAG and Citation, each with an explanation in the page
// text on first use. He approved the three sentences below that day; src/lib/copy.mjs (RIGHT_MEANS) holds them once.
const MEANS = {
  train: "Train means using a work to build or improve an AI model.",
  rag: "RAG (retrieval-augmented generation) means an AI system looks a work up when it answers and uses it to form the answer.",
  citation: "Citation means answer-level use, with the source cited."
};
const ALL_THREE = `${MEANS.train} ${MEANS.rag} ${MEANS.citation}`;
const TRAIN_SUMMARY = `A Train license from Credtent covers a defined set of works with documented origins, with scope, compensation, and access to new work agreed in the license. ${MEANS.train}`;
const CITATION_SUMMARY = `${MEANS.citation} A Citation license sets excerpt limits, attribution, source links and compensation, including appearances without a click.`;
const answer = (path, question) => graph(path).find((n) => n["@type"] === "FAQPage").mainEntity.find((q) => q.name === question)?.acceptedAnswer.text;
const service = (path) => graph(path).find((n) => n["@type"] === "Service");

test("rights names: each explanation appears once on the page that needs it, before the name is used in a card", () => {
  for (const path of ["/", "/ai-companies"]) {
    assert.equal(text(path).split(ALL_THREE).length - 1, 1, path);
  }
  assert.ok(text("/").indexOf(ALL_THREE) < text("/").indexOf("License work for Train, RAG and Citation."));
  assert.ok(text("/ai-companies").indexOf(ALL_THREE) < text("/ai-companies").indexOf("Read how Train licensing works"));
  for (const path of ["/ai-training", "/citation-licensing", "/content-owners", "/services"]) has(path, MEANS.train);
  for (const path of ["/citation-licensing", "/content-owners", "/services"]) has(path, MEANS.citation);
});

test("rights names: home", () => {
  has("/", "License work for Train, RAG and Citation.");
  assert.match(mainOf("/"), /<h[2-4][^>]*>Train<\/h[2-4]>/);
  has("/", "License a defined set of works with documented origins. The Train license sets scope, compensation, and access to new work from creatives and subject-matter experts.");
  has("/", "A Citation license sets how much of your work an AI answer may show, how it credits and links to you, and how you are paid, including for appearances that earn no click.");
  for (const gone of ["AI training rights", "GRR", "Generative Results Referencing"]) lacks("/", gone);
});

test("rights names: the Train page", () => {
  assert.equal(pages.get("/ai-training").page.title, "Train licensing | Credtent");
  assert.match(mainOf("/ai-training"), /<p class="crumbs">.*<span>Train licensing<\/span><\/p>/);
  has("/ai-training", TRAIN_SUMMARY);
  assert.equal(service("/ai-training").name, "Train licensing");
  assert.equal(service("/ai-training").description, TRAIN_SUMMARY);
  assert.equal(linkTo("/ai-training", "Discuss Train licensing").length, 1);
  assert.equal(answer("/ai-training", "Does a Train license require payment forever?"), "A Train license does not automatically require recurring payments for every continued model use. Specific contracts define the scope, duration, compensation, and renewal arrangements.");
});

test("rights names: the Citation page", () => {
  assert.equal(pages.get("/citation-licensing").page.title, "Citation licensing | Credtent");
  has("/citation-licensing", CITATION_SUMMARY);
  assert.equal(service("/citation-licensing").name, "Citation licensing");
  assert.equal(service("/citation-licensing").description, CITATION_SUMMARY);
  assert.equal(answer("/citation-licensing", "What is Citation?"), CITATION_SUMMARY);
  assert.equal(answer("/citation-licensing", "Are source visits promised?"), "No. Source visits are not guaranteed. Compensation and excerpt limits depend on the agreement.");
  assert.equal(answer("/citation-licensing", "Does a Citation license include Train?"), "No. Train is a separate right and is agreed explicitly. A source link alone does not establish permission.");
  assert.equal(textOf(cardOf("/citation-licensing", "Train is a separate right")), `Train is a separate right ${MEANS.train} Agree it explicitly. A source link alone does not establish permission.`);
  cardOf("/citation-licensing", "Excerpts and attribution");
  for (const gone of ["GRR", "Generative Results Referencing", "Display and attribution", "display limits"]) lacks("/citation-licensing", gone);
});

test("rights names: AI companies, content owners, services and contact", () => {
  cardOf("/ai-companies", "Train licensing");
  assert.equal(linkTo("/ai-companies", "Read how Train licensing works").length, 1);
  assert.equal(linkTo("/ai-companies", "Read how Citation licensing works").length, 1);
  assert.equal(answer("/ai-companies", "Does a Citation license include Train?"), "No. Train and Citation are agreed separately. A source link on its own does not grant a Train license.");
  assert.equal(textOf(cardOf("/content-owners", "Train licensing")), `Train licensing ${MEANS.train} Define the works, the rights, and access to new work. Explore Train licensing`);
  assert.equal(textOf(cardOf("/content-owners", "Citation licensing")), `Citation licensing ${MEANS.citation} Set excerpt limits, attribution, and compensation. Explore Citation licensing`);
  assert.equal(pages.get("/services").page.description, "Valuation, Train licensing, Citation licensing, and auditing.");
  assert.equal(textOf(cardOf("/services", "Train licensing")), `Train licensing ${MEANS.train} License a defined set of works, with documented origins. Explore Train licensing`);
  assert.equal(textOf(cardOf("/services", "Citation licensing")), `Citation licensing ${MEANS.citation} The license sets excerpt limits, credit, and payment. Explore Citation licensing`);
  has("/contact", "Valuation, Citation licensing, or another question");
});

test("rights names: the same labels everywhere, in links and in the footer", () => {
  for (const [path, { html }] of pages) {
    for (const link of links(html)) assert.doesNotMatch(link.label, /training licensing|citation licensing|^AI training$|^Citations$/, `${path}: ${link.label}`);
    const footer = html.match(/<footer class="site-footer">[\s\S]*<\/footer>/)[0];
    assert.match(footer, /href="\/ai-training">Train licensing<\/a>/, path);
    assert.match(footer, /href="\/citation-licensing">Citation licensing<\/a>/, path);
  }
  // Legal hold item 11: the frozen page keeps its bytes, so its footer keeps the old labels.
  const frozen = renderPage({ ...site, id: "org", origin: "https://credtent.org" }, { path: "/parking/lws", title: "x", h1: "x", capsule: "x", designFrozen: true, main: "" });
  assert.match(frozen, /href="https:\/\/credtent\.com\/ai-training">AI training<\/a>/);
  assert.match(frozen, /href="https:\/\/credtent\.com\/citation-licensing">Citations<\/a>/);
});

test("the fictional source line is plain text", () => {
  has("/citation-licensing", "Read the original source");
  assert.equal(linkTo("/citation-licensing", "Read the original source").length, 0);
  assert.match(mainOf("/citation-licensing"), /<blockquote>[\s\S]*Read the original source[\s\S]*<\/blockquote>/);
});

test("C13: the contact button says what it does", () => {
  assert.match(mainOf("/contact"), /<button class="btn" type="submit">Open in email<\/button>/);
});

test("contact: the address panel sits beside the AI-company form, in the content-owner column", () => {
  const html = mainOf("/contact");
  assert.equal(html.match(/class="contact-panel"/g)?.length, 1);
  const order = ['id="ai-licensing"', 'id="content-partners"', 'class="contact-panel"', 'id="other"'].map((s) => html.indexOf(s));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), `order: ${order}`);
});

test("contact: the short form fills the width, and the licensing card does not stretch when its form is blocked", () => {
  const html = mainOf("/contact");
  assert.match(html, /<div id="other"[^>]*>\s*<h2>/);
  const form = html.match(/<form class="form"[^>]*data-subject="Credtent inquiry"[^>]*>/)[0];
  assert.match(form, /style="grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,420px\),1fr\)\)"/);
  assert.deepEqual([...html.matchAll(/ name="(\w+)"/g)].map((m) => m[1]), ["name", "email", "topic", "message"]);
  assert.match(html, /<div id="ai-licensing" style="align-self:start">/);
});

test("C14: the certified publisher page promises no public registry record", () => {
  lacks("/certified-publisher", "A public record");
  lacks("/certified-publisher", "public certification record");
  has("/certified-publisher", "certified organizations get a badge and display rights.");
});

test("C15: search titles", () => {
  const titles = {
    "/content-owners": "License Your Content to AI Companies | Credtent",
    "/ai-companies": "License Content for Train, RAG and Citation | Credtent",
    "/pricing": "Credtent Pricing: Standard 85/15 Terms, Free Opt-Out",
    "/faq": "Credtent FAQ: AI Content Licensing Questions"
  };
  for (const [path, title] of Object.entries(titles)) assert.equal(pages.get(path).page.title, title);
});

// EB 2026-12-28: the 85/15 label stays, every page that shows it says the costs come out, and the deduction besides the
// fee has one name, "third-party transaction costs". PAYOUT is his approved sentence and the one that follows it, word
// for word. Where a page speaks about owners, only the subject changes, as on the live site (squash merge 0880f6c3).
const COSTS = "minus Credtent's 15% platform fee, minus third-party transaction costs.";
const TERMS = "The Terms of Service list every deduction.";
const PAYOUT = `Under Credtent's standard 85/15 terms, you receive what Credtent receives for a license of your content, ${COSTS} ${TERMS}`;
const payoutFor = (who, verb = "receive", tier = "") => `Under Credtent's standard 85/15 terms${tier}, ${who} ${verb} what Credtent receives for a license of their content, ${COSTS} ${TERMS}`;
const COSTS_OUT = "Third-party transaction costs come out of a license payment.";
const FORM = /Under Credtent's standard 85\/15 terms(?: for Starter Partners)?, (?:you receive what Credtent receives for a license of your content|[a-z ]+ receives? what Credtent receives for a license of their content), minus Credtent's 15% platform fee, minus third-party transaction costs\. The Terms of Service list every deduction\./g;

test("payout: a page that states the split or the fee also names the third-party transaction costs", () => {
  let seen = 0;
  for (const [path, { html }] of pages) {
    const shown = decode(html);
    assert.doesNotMatch(shown, /\bgross\b|costs and taxes|payment costs/i, path);
    assert.doesNotMatch(textOf(html), /\b85\s?(?:%|percent)\s+(?:of|goes|to)\b|\bother 85\s?%/i, path);
    if (!/\b85\s?(?:%|\/\s?15)|Credtent's 15%|15% of licenses Credtent makes/.test(textOf(html))) continue;
    seen++;
    assert.ok(text(path).includes("minus third-party transaction costs"), `${path} leaves the costs out`);
  }
  assert.equal(seen, 4, "content owners, about, pricing and FAQ");
});

test("payout: every formula takes the approved form, on the page and in the search data (EB 2026-12-28)", () => {
  for (const [path, { html }] of pages) {
    const shown = decode(html).replace(/\s+/g, " ");
    assert.equal((shown.match(FORM) || []).length, shown.split("what Credtent receives").length - 1, `${path} words the payout another way`);
    assert.doesNotMatch(shown, /the rest of each license payment|set an 85\/15 split|minus that fee/, path);
  }
});

test("payout: content owners and the FAQ carry the approved sentence, and about carries it for rights holders", () => {
  for (const path of ["/content-owners", "/faq"]) {
    has(path, PAYOUT);
    assert.equal(answer(path, "How does the revenue split work?"), PAYOUT);
  }
  has("/about", payoutFor("rights holders"));
  assert.match(mainOf("/content-owners"), /<h2>Standard 85\/15 terms for the people whose work was licensed\.<\/h2>/);
});

test("payout: the line on what a payment statement shows names the third-party transaction costs", () => {
  assert.ok(answer("/content-owners", "When do Credtent partners get paid?").endsWith("Each payment comes with a statement of the licensing revenue, Credtent's 15% fee, third-party transaction costs, and the amount paid to you."));
});

test("payout: pricing says what a partner receives above the 85/15 cards, and names the costs beside the 15%", () => {
  const words = text("/pricing");
  has("/pricing", PAYOUT);
  assert.ok(words.indexOf(PAYOUT) < words.indexOf("Starter Partner"));
  for (const plan of ["Licensing for individuals", "Rights-Holder Licensing"]) assert.ok(textOf(cardOf("/pricing", plan)).includes(COSTS_OUT), plan);
  assert.ok(answer("/pricing", "What does licensing cost for individual creatives?").includes(`licensing costs only Credtent's 15% on deals it makes. ${COSTS_OUT}`));
  assert.ok(answer("/pricing", "How much does Credtent cost?").includes(`priced per deal. ${payoutFor("content partners and rights holders")} Creatives can opt out for free.`));
  assert.ok(answer("/pricing", "How much does Credtent cost for content partners?").startsWith(`${payoutFor("the rights holder", "receives", " for Starter Partners")} The Organization License keeps the same standard 85/15 split;`));
  // Wording EB approved earlier stands word for word.
  assert.equal(words.split("licensing costs only Credtent's 15% on deals it makes.").length - 1, 3);
  assert.equal(words.split("15% of licenses Credtent makes").length - 1, 2);
});

test("pricing: jump links under the headline reach a section on the page", () => {
  const html = mainOf("/pricing");
  const top = html.slice(0, html.indexOf("<section"));
  const jumps = links(top).filter((l) => l.href?.startsWith("#"));
  assert.deepEqual(jumps.map((l) => l.label), ["AI companies", "Content partners", "Individual creatives"]);
  for (const { href, label } of jumps) {
    const at = html.indexOf(`id="${href.slice(1)}"`);
    assert.ok(at > 0, `${href} is missing`);
    assert.equal(textOf(html.slice(at).match(/<p class="eyebrow">([\s\S]*?)<\/p>/)[1]), label);
  }
  // refine.css draws #ai-licensing and #content-partners as contact-page panels, so pricing must not reuse those ids.
  assert.doesNotMatch(html, /id="(?:ai-licensing|content-partners|other)"/);
});

test("pricing: every plan card ends in the same kind of button, with its label and target unchanged", () => {
  const cards = [...mainOf("/pricing").matchAll(/<article class="card"><p class="kicker">[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.deepEqual(cards.map((card) => links(card).map((l) => [l.label, l.href, l.button])), [
    [["Contact us", "https://app.credtent.org/inquiries/content-partner", true]],
    [["Talk with us", "https://app.credtent.org/inquiries/content-partner", true]],
    [["Contact us", "https://app.credtent.org/inquiries/content-partner", true]],
    [["Get started", "https://credtent.org/opt-out", true]],
    [["Ask to join the beta", "https://credtent.org/contact?request=opt-out-premium-beta", true], ["Read about Opt-Out Premium", "https://credtent.org/premium", true]],
    [["Ask to join the beta", "https://credtent.org/contact?request=opt-out-premium-beta", true], ["Read about Opt-Out Premium", "https://credtent.org/premium", true]],
    [["Get started", "https://app.credtent.org/", true]],
    [["Get started", "https://app.credtent.org/", true]]
  ]);
  for (const card of cards) assert.match(card.replace(/<\/?span\b[^>]*>/g, ""), /<div class="btn-row">(?:<a class="btn[^>]*>[^<]*<\/a>)+<\/div><\/article>$/);
});

test("the book shows its editions and one link to its own site, and no price (EB 2026-12-24)", () => {
  for (const [path] of pages) for (const gone of ["Prices are from collaborithmic.com", "9.99", "14.99", "24.99", "Launch pricing", "launch pricing", "What does the book cost?"]) lacks(path, gone);
  for (const path of ["/about", "/pricing"]) {
    const list = mainOf(path).match(/<ul class="editions">[\s\S]*?<\/ul>/)[0];
    assert.equal(textOf(list), "E-book A standalone digital edition. Paperback Preorder. A standalone printed edition. Living Book The digital book with updates each quarter through 2027 and 2028.");
    assert.doesNotMatch(list, /\$|class="price"/);
    assert.deepEqual(linkTo(path, "Explore the book").map((l) => l.href), ["https://collaborithmic.com/"]);
  }
});

test("content owners: service data for search repeats the page and states no price", () => {
  const nodes = graph("/content-owners").filter((n) => n["@type"] === "Service");
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0]["@id"], "https://credtent.com/content-owners#service");
  assert.ok(text("/content-owners").includes(nodes[0].description), "the description is not on the page");
  assert.doesNotMatch(JSON.stringify(nodes[0]), /offers|price|\$|%/i);
});

test("plan names, dates and representation terms are unchanged", () => {
  // EB 2026-12-24: the auditing offer runs to January 31, 2027, and the plan sentence ends after "2027".
  const OFFER = "Start paying by January 31, 2027, and you will not pay the paid licensing plan planned for 2027 for as long as you keep paying the auditing fee.";
  const PLAN = "A paid licensing plan for everyone is planned for 2027. Anyone who starts paying for auditing by January 31, 2027 will not pay it for as long as they keep paying the auditing fee.";
  assert.equal(text("/pricing").split(OFFER).length - 1, 2, "both Opt-Out Premium cards carry the offer");
  assert.equal(text("/pricing").split(PLAN).length - 1, 3, "the licensing card and two answers carry the plan sentence");
  for (const [path] of pages) for (const gone of ["December 31, 2026", "deals close."]) lacks(path, gone);
  has("/pricing", "Listing in the Credtent marketplace");
  has("/content-owners", "It holds only limited representation rights for AI licensing, and you can end them at any time.");
  has("/content-owners", "Exclusions by licensee or by whole category");
  has("/faq", "When you register your catalog, you can exclude specific licensees or whole categories.");
  for (const plan of ["Starter Partner", "Organization License", "Enterprise", "Opt-Out Free", "Opt-Out Premium", "Opt-Out Premium for rights holders", "Licensing for individuals", "Rights-Holder Licensing"]) {
    cardOf("/pricing", plan);
  }
});

test("C1: the services page ties audits to Opt-Out Premium only", () => {
  has("/services", "Opt-Out Premium enrolls works in Credtent's periodic AI model audits. Licensing does not include audits.");
  lacks("/services", "Every plan for creatives and content owners");
});

test("C6: the Starter Partner card gives both audit prices", () => {
  assert.ok(textOf(cardOf("/pricing", "Starter Partner")).includes("Periodic AI model audits available with Opt-Out Premium: US$49 a year for an individual, or from US$299 a year for an organization"));
  lacks("/pricing", "available with Opt-Out Premium, from US$299 a year");
});

test("C7: pricing carries the tabletop audit note beside the audit plans", () => {
  const note = "Tabletop game companies (not video game companies) that Credtent has verified receive free auditing through December 31, 2027, which Credtent may extend.";
  const html = mainOf("/pricing");
  const section = html.slice(html.indexOf('id="for-individual-creatives"')).split("</section>")[0];
  assert.ok(textOf(section).includes(note));
  assert.equal(textOf(html).split(note).length, 2, "the note appears once");
});
