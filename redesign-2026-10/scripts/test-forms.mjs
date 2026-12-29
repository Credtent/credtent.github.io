// The four message forms (src/form-addresses.mjs), the Opt-Out Premium beta label and its button, and the box that
// shows an embedded form while it loads. Pages are rendered from source, so no build of sites/ is needed.
// Loaded by test-check-launch.mjs, which package.json already runs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { RIGHT_MEANS } from "../src/lib/copy.mjs";
import { FORMS, formId } from "../src/lib/forms.mjs";
import { emailForms, formAddressProblems } from "./check-launch.mjs";
import { SERVICE_PROVIDERS } from "../src/lib/privacy.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const NAMES = ["comContact", "orgContact", "consentClarification", "consentUpdates", "consentApplication"];
const UNSET = Object.fromEntries(NAMES.map((n) => [n, FORMS[n]?.placeholder]));
const SET = { comContact: "https://tally.so/r/testA1", orgContact: "https://tally.so/r/testB2", consentClarification: "https://tally.so/embed/testC3", consentUpdates: "https://tally.so/r/testD4/", consentApplication: "https://tally.so/r/testE5" };

// The real page source with other form addresses: a copy of src/ whose config file is replaced.
async function pagesWith(addresses) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "credtent-forms-"));
  try {
    fs.cpSync(path.join(ROOT, "src"), path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src/form-addresses.mjs"), `export const FORM_ADDRESSES = ${JSON.stringify(addresses)};\n`);
    const load = (rel) => import(pathToFileURL(path.join(dir, rel)).href);
    const { comPages } = await load("src/lib/com.mjs");
    const { orgPages } = await load("src/lib/org.mjs");
    const { renderPage } = await load("src/lib/render.mjs");
    const images = new Proxy({}, { get: (_, key) => ({ base: `/media/${String(key)}`, widths: [480, 960], width: 960, height: 640, alt: "" }) });
    const out = {};
    for (const [id, pages] of [["com", comPages(images)], ["org", orgPages(images)]]) {
      const site = { id, origin: `https://credtent.${id}`, email: "hello@credtent.org", measurementId: "G-TEST", cta: { href: "https://app.credtent.org/", label: "Sign Up" }, login: { href: "https://app.credtent.org/login", label: "Login" }, nav: [] };
      for (const page of pages) out[id + page.path] = renderPage(site, page);
    }
    return out;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const unset = await pagesWith(UNSET);
const set = await pagesWith(SET);
const mainOf = (html) => html.match(/<main[\s\S]*<\/main>/)[0];
const text = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const buttons = (html) => [...html.matchAll(/<a class="(btn[^"]*)" href="([^"]*)">([\s\S]*?)<\/a>/g)].map((m) => [text(m[3]), m[2], m[1]]);

// ---------- the config file ----------
test("forms: there are five, each with its own clearly named placeholder", () => {
  assert.deepEqual(Object.keys(FORMS), NAMES);
  for (const n of NAMES) assert.match(FORMS[n].placeholder, /^PLACEHOLDER-[a-z-]+-form$/);
  assert.equal(new Set(Object.values(UNSET)).size, 5);
});

test("forms: a placeholder means no address yet, and a Tally share or embed address gives its id", () => {
  for (const n of NAMES) assert.equal(formId(n, UNSET), "");
  assert.deepEqual(NAMES.map((n) => formId(n, SET)), ["testA1", "testB2", "testC3", "testD4", "testE5"]);
});

test("forms: anything that is not a placeholder or a form of its own stops the build", () => {
  for (const bad of ["", undefined, "testA1", "http://tally.so/r/testA1", "https://tally.so/forms/testA1/edit", "https://tally.so.example.com/r/testA1", "https://tally.so/r/testA1?x=1", 'https://tally.so/r/"><script>', FORMS.orgContact.placeholder]) {
    assert.throws(() => formId("comContact", { ...SET, comContact: bad }), /form-addresses\.mjs/, String(bad));
  }
  assert.throws(() => formId("comContact", { ...SET, comContact: SET.orgContact }), /same form/);
  // The AI-company form, the investor form and the two retired forms are not message forms.
  for (const id of ["BzbXK7", "2ExeBp", "VL10Ga", "nroELN"]) assert.throws(() => formId("comContact", { ...SET, comContact: `https://tally.so/r/${id}` }), /another purpose/);
  assert.throws(() => formId("nothing", SET), /no form called/);
});

// ---------- publishing ----------
test("publishing: the launch check names every form that still has its placeholder, and passes once all five are set", () => {
  const problems = formAddressProblems(UNSET);
  assert.equal(problems.length, 5);
  NAMES.forEach((n, i) => assert.ok(problems[i].includes(n) && problems[i].includes(FORMS[n].placeholder), problems[i]));
  assert.deepEqual(formAddressProblems(SET), []);
  assert.equal(formAddressProblems({ ...SET, consentUpdates: UNSET.consentUpdates }).length, 1);
  assert.equal(formAddressProblems({ ...SET, comContact: "https://example.com" }).length, 1);
});

test("publishing: a built page whose form only opens an email is found, whatever the config says", () => {
  assert.equal(emailForms(unset["com/contact"]), 1);
  assert.equal(emailForms(unset["org/creative-consent"]), 2);
  assert.equal(emailForms(unset["org/creative-consent/apply"]), 1);
  assert.equal(emailForms(set["org/creative-consent/apply"]) + emailForms(set["com/contact"]) + emailForms(set["org/contact"]) + emailForms(set["org/creative-consent"]), 0);
});

// ---------- the pages ----------
test("before the forms exist, the email buttons stay and no placeholder reaches a page", () => {
  const submit = (html) => [...html.matchAll(/<button class="btn" type="submit">([^<]*)<\/button>/g)].map((m) => m[1]);
  assert.deepEqual(submit(unset["com/contact"]), ["Open in email"]);
  assert.deepEqual(submit(unset["org/contact"]), ["Open in email"]);
  assert.deepEqual(submit(unset["org/creative-consent"]), ["Open in email", "Email us to subscribe"]);
  for (const [name, html] of Object.entries(unset)) assert.ok(!html.includes("PLACEHOLDER-"), name);
});

test("once the addresses are in, all five forms are embedded and nothing says an email app opens", () => {
  const at = { "com/contact": ["BzbXK7", "testA1"], "org/contact": ["testB2"], "org/creative-consent": ["testC3", "testD4"], "org/creative-consent/apply": ["testE5"] };
  for (const [name, ids] of Object.entries(at)) {
    const html = set[name];
    assert.deepEqual([...html.matchAll(/data-tally-src="https:\/\/tally\.so\/embed\/([A-Za-z0-9]+)\?/g)].map((m) => m[1]), ids, name);
    assert.ok(!/Open in email|Email us to subscribe|Sending opens your email app/.test(html), name);
    assert.ok(html.includes("/js/embed-fallback.js"), name);
  }
  // The sentence about how submissions are handled is not about email, so it stays in both states.
  for (const pages of [unset, set]) assert.ok(text(pages["org/creative-consent"]).includes("Submissions are reviewed and do not automatically change an assessment."));
});

test("privacy: the credtent.org policy names Tally, as the credtent.com policy does", () => {
  for (const id of ["com", "org"]) assert.match(SERVICE_PROVIDERS[id], /, and Tally to receive messages you send through our /);
});

// ---------- the Creative Consent badge request (EB 2026-12-28) ----------
const applyPage = (pages) => mainOf(pages["org/creative-consent/apply"]);

test("badge request: the platform page and the badges page lead to it, and it stays out of search", () => {
  for (const from of ["org/creative-consent", "org/badges/"]) assert.ok(buttons(mainOf(unset[from])).some((b) => b[1] === "/creative-consent/apply"), from);
  assert.match(unset["org/creative-consent/apply"], /<meta name="robots" content="noindex/);
});

// EB 2026-12-28, on decision cards: all three sentences approved word for word, and so are the heading and the "sharing"
// and "choice" questions tested below. A change to any of them needs his word.
const LABELS = {
  "Full Protection": "The platform does not train AI on your work at all, and does not share it for AI training, whatever it is paid. The only exception is the platform's own search, recommendation and moderation models.",
  "Optional Protection": "The platform trains AI on its members' work, but you have a real choice: it trains on yours only if you opt in, or it gives you a clear, free, simple opt-out that works.",
  "No Protection": "The platform's policy gives you no effective way to prevent AI training."
};
test("labels: every page that describes the three labels uses the same three sentences, and no older one is left", () => {
  for (const name of ["org/", "org/creative-consent", "org/creative-consent/apply", "org/badges/"]) {
    const words = text(mainOf(unset[name])).replace(/ Protection: /g, " Protection ");
    for (const [label, sentence] of Object.entries(LABELS)) assert.equal(words.split(`${label} ${sentence}`).length - 1, 1, `${name}: ${label}`);
  }
  for (const [name, html] of Object.entries(unset)) assert.ok(!/training happens only if you opt in|the opt-out is effective|consent comes first/.test(text(html) + html), name);
});

test("labels: the Creative Consent heading and search description fit the Full Protection rule", () => {
  const html = unset["org/creative-consent"];
  assert.equal(text(html.match(/<h1>[\s\S]*?<\/h1>/)[0]), "Full Protection means no AI training on your work.");
  assert.ok(html.includes('<meta name="description" content="Full Protection means no AI training on your work. See how Credtent describes Full, Optional, and No Protection.">'));
});

test("badge request: the answers tell the three labels apart", () => {
  const words = text(applyPage(unset));
  // Full Protection turns on sharing for training, so sharing for RAG or Citation must not be mixed into the answer.
  assert.ok(words.includes("Do you pass it to other companies to Train AI, whether or not you are paid?"));
  assert.ok(!words.includes("for AI use?"));
  // Optional Protection by opt-out turns on whether the opt-out is clear, simple, free and working.
  assert.ok(words.includes("What choice does a creative have, how do they find and use it, what does it cost them, and what changes once they use it?"));
});

// EB approved this question and its four answers word for word on 2026-12-28.
test("badge request: passing work on for RAG or Citation is its own question, right after passing it on to Train", () => {
  const page = applyPage(unset);
  assert.ok(page.includes('<label>Do you pass it to other companies for RAG or Citation, whether or not you are paid? <select name="sharing-answers" required>'));
  assert.match(page, /name="sharing" required>(?:(?!<label>)[\s\S])*<label>Do you pass it to other companies for RAG or Citation,/);
});

test("badge request: a platform's own search, recommendation and moderation models are answered apart from other Train use", () => {
  const words = text(applyPage(unset));
  assert.ok(words.includes("Do you use creatives' work to Train AI, including generative AI? Leave out models that only run your own search, recommendations or moderation."));
  assert.ok(words.includes("Do you use it to Train models that only run your own search, recommendations or moderation?"));
});

test("badge request: the terms and privacy dates are asked only if stated, and their links stay required", () => {
  const page = applyPage(unset);
  assert.ok(page.includes('<label>Date those terms took effect, if stated <input name="terms-date" type="date"></label>'));
  assert.ok(page.includes('<label>Date that policy took effect, if stated <input name="privacy-date" type="date"></label>'));
  for (const link of ["terms", "privacy"]) assert.ok(page.includes(`<input name="${link}" type="url" required>`), link);
});

// EB 2026-12-29, on decision cards: for Full or Optional Protection the promise or choice must cover earlier work, every
// region and every account type, each asked as its own question. The wording tested here waits for his yes.
test("badge request: earlier work, regions and account types are three required questions, and what is left out is optional", () => {
  const page = applyPage(unset);
  const asked = {
    "earlier-work": "Does your promise not to Train AI, or the choice you give, cover work posted earlier?",
    regions: "Does that promise or choice cover every region?",
    "account-types": "Does that promise or choice cover every account type, free and paid?"
  };
  for (const [name, question] of Object.entries(asked)) {
    const [, options] = page.match(new RegExp(`<select name="${name}" required>([\\s\\S]*?)</select>`)) || [];
    assert.ok(options && page.includes(`<label>${question} <select name="${name}" required>`), name);
    assert.deepEqual([...options.matchAll(/<option>([^<]*)<\/option>/g)].map((m) => m[1]), ["Yes", "In part", "No", "There is no promise or choice"], name);
  }
  assert.ok(page.includes('<label>If anything is left out, including any kind of work, what is it? <textarea name="left-out"></textarea></label>'));
  assert.ok(!/name="coverage"|Which label do you believe fits/.test(page));
});

test("badge request: the platform must agree to give at least 30 days' notice, and the page says the terms are then read again", () => {
  assert.ok(applyPage(unset).includes('<label><span><input name="notice" type="checkbox" required> I agree that this platform will tell Credtent at least 30 days before it changes its AI training terms, that Credtent will review the badge again at each change, and that Credtent can withdraw the badge if the platform does not give that notice.</span></label>'));
  for (const pages of [unset, set]) {
    const words = text(applyPage(pages));
    assert.ok(words.includes("You agree to tell us at least 30 days before your AI training terms change. We then read them again, and the label can change or be withdrawn."));
    assert.ok(!words.includes("When your terms change, we read them again."));
  }
});

test("badge request: the page says what a paid or hard opt-out gets and what must be covered, in both states", () => {
  for (const pages of [unset, set]) {
    const words = text(applyPage(pages));
    assert.ok(words.includes("An opt-out that costs money, or is hard to find or use, gets No Protection."));
    assert.ok(words.includes("For Full or Optional Protection, the platform's promise or choice must cover work posted earlier, every region and every account type."));
  }
});

test("badge request: Train, RAG and Citation are explained and each is asked with the same four answers", () => {
  const words = text(applyPage(unset));
  for (const line of [RIGHT_MEANS.train, RIGHT_MEANS.rag, "Citation means answer-level use, with the source cited."]) assert.ok(words.includes(line), line);
  for (const name of ["train", "own-models", "rag", "citation", "sharing", "sharing-answers"]) {
    const select = applyPage(unset).match(new RegExp(`<select name="${name}" required>([\\s\\S]*?)</select>`))[1];
    assert.deepEqual([...select.matchAll(/<option>([^<]*)<\/option>/g)].map((m) => m[1]), ["Never", "Only when the creative says yes", "Unless the creative says no", "Always"], name);
  }
});

test("badge request: every field reaches the email, and the authority, notice and agreement boxes are required", () => {
  const form = applyPage(unset).match(/<form class="form"[\s\S]*?<\/form>/)[0];
  const names = [...form.matchAll(/<(?:input|select|textarea) name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(names, ["name", "role", "email", "authority", "platform", "address", "work", "terms", "terms-date", "privacy", "privacy-date", "ai-policy", "ai-policy-date", "train", "own-models", "rag", "citation", "sharing", "sharing-answers", "choice", "earlier-work", "regions", "account-types", "left-out", "changes", "notice", "agreement"]);
  // The email is built from labels, so a field outside a label would be lost without a word.
  assert.equal((form.match(/<label>/g) || []).length, names.length);
  for (const box of ["authority", "notice", "agreement"]) assert.match(form, new RegExp(`<input name="${box}" type="checkbox" required>`));
});

test("badge request: both states say a person decides, the review is free and applying does not earn a badge, and neither names a price, a reply time or a platform", () => {
  for (const pages of [unset, set]) {
    const words = text(applyPage(pages));
    assert.ok(words.includes("Applying does not earn a badge."));
    assert.ok(words.includes("A person at Credtent reads the terms and decides."));
    // EB 2026-12-29: the review is free. "free" elsewhere is about a platform's opt-out or its accounts.
    assert.equal(words.split("The review is free.").length - 1, 1);
    const rest = [LABELS["Optional Protection"], "The review is free.", "every account type, free and paid?"].reduce((w, known) => w.replace(known, ""), words);
    assert.ok(!/\bfree\b|\bfee\b|US\$|business days?|\bweeks?\b|within \d/i.test(rest), "a fee or a time is named");
    assert.ok(!/YouTube|Facebook|Instagram|LinkedIn|Medium|Substack|Bluesky|Reddit|TikTok|Vimeo|Ghost|SoundCloud|Bandcamp|\bCara\b|AutoCrit|BackerKit|DeviantArt|beehiiv|Patreon|Draft2Digital/i.test(words), "a platform is named");
  }
});

// ---------- the beta label and button (EB 2026-12-24 and 2026-12-28) ----------
const LABEL = '<span class="beta-tag">Beta</span>';
const ASK = "Ask to join the beta";
const premiumOf = (html) => mainOf(html).match(/<section class="section" id="premium">[\s\S]*?<\/section>/)[0];

test("beta: the label and the button are on the Premium page, both Premium price cards and the home audit section", () => {
  const cards = mainOf(unset["com/pricing"]).match(/<article class="card"[^>]*>[\s\S]*?<\/article>/g).filter((c) => /<h3>(?:<[^>]*>)*Opt-Out(?:<[^>]*>)* Premium/.test(c));
  assert.equal(cards.length, 2);
  const hero = mainOf(unset["org/premium"]).split("<section")[0];
  for (const [where, html, href] of [["Premium page", hero, "/contact"], ["home", premiumOf(unset["org/"]), "/contact"], ["card 1", cards[0], "https://credtent.org/contact"], ["card 2", cards[1], "https://credtent.org/contact"]]) {
    assert.equal(html.split(LABEL).length - 1, 1, `${where}: label`);
    assert.deepEqual(buttons(html)[0], [ASK, `${href}?request=opt-out-premium-beta`, "btn"], `${where}: first button`);
    assert.equal(buttons(html).filter((b) => b[2] === "btn").length, 1, `${where}: one filled button`);
  }
  const everywhere = Object.values(unset).join("\n");
  assert.equal(everywhere.split(LABEL).length - 1, 4);
  assert.equal(everywhere.split(`>${ASK}</a>`).length - 1, 4);
});

// Runs the contact form's own script against a small stand-in for the page.
function contactForm(html, search, typed = "") {
  const form = mainOf(html).match(/<form class="form"[\s\S]*?<\/form>/)[0];
  const attr = (n) => { const m = form.match(new RegExp(`${n}="([^"]*)"`)); return m ? m[1].replace(/&quot;/g, '"') : null; };
  const message = { name: "message", value: typed, type: "textarea" };
  const window = { location: { search, href: "" } };
  let submit;
  const label = { querySelector: () => message, cloneNode: () => ({ querySelectorAll: () => [], textContent: "Message " }) };
  const element = { addEventListener: (_, fn) => { submit = fn; }, getAttribute: attr, querySelectorAll: () => [label], querySelector: (q) => (q === "[name=message]" ? message : null) };
  vm.runInNewContext(form.match(/<script>([\s\S]*?)<\/script>/)[1], { document: { currentScript: { parentElement: element } }, window, URLSearchParams, encodeURIComponent, JSON });
  submit({ preventDefault() {} });
  return { message: message.value, mail: new URL(window.location.href) };
}

test("beta: before the forms exist, a request opens an email that says what it is for", () => {
  const asked = contactForm(unset["org/contact"], "?request=opt-out-premium-beta");
  assert.equal(asked.message, "Ask to join the beta: Opt-Out Premium");
  assert.equal(asked.mail.searchParams.get("subject"), "Ask to join the beta: Opt-Out Premium");
  assert.equal(contactForm(unset["org/contact"], "?request=opt-out-premium-beta", "Already typed").message, "Already typed");
});

test("beta: an ordinary message, or a request the page does not know, is unchanged", () => {
  for (const search of ["", "?request=", "?request=toString", "?request=__proto__", "?request=Buy%20now"]) {
    const plain = contactForm(unset["org/contact"], search);
    assert.equal(plain.message, "", search);
    assert.equal(plain.mail.searchParams.get("subject"), "Credtent inquiry", search);
  }
});

// ---------- the box around an embedded form ----------
function embedBoxes({ observer = true } = {}) {
  const box = () => { const s = new Set(); const frame = { contentWindow: {} }; return { frame, s, classList: { add: (c) => s.add(c), remove: (...c) => c.forEach((x) => s.delete(x)), contains: (c) => s.has(c) }, querySelector: () => frame }; };
  const boxes = [box(), box()];
  const timers = []; let onMessage; let seen; const margin = [];
  const window = { addEventListener: (_, fn) => { onMessage = fn; } };
  class IntersectionObserver { constructor(fn, o) { seen = fn; margin.push(o.rootMargin); } observe() {} unobserve() {} }
  if (observer) window.IntersectionObserver = IntersectionObserver;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "src/js/embed-fallback.js"), "utf8"), { document: { querySelectorAll: () => boxes }, window, IntersectionObserver, setTimeout: (fn, ms) => timers.push([fn, ms]) });
  return { boxes, margin, near: (b) => seen([{ isIntersecting: true, target: b }]), far: (b) => seen([{ isIntersecting: false, target: b }]), message: (b, origin = "https://tally.so") => onMessage({ origin, source: b.frame.contentWindow }), pass: () => timers.splice(0).forEach(([fn, ms]) => { assert.equal(ms, 4000); fn(); }) };
}

test("embed: a form further down the page is not given up on before the reader comes near it", () => {
  const e = embedBoxes();
  e.far(e.boxes[1]);
  e.near(e.boxes[0]);
  e.pass();
  assert.deepEqual([...e.boxes[0].s], ["embed-failed"]);
  assert.deepEqual([...e.boxes[1].s], ["embed-pending"]);
  // Tally starts a frame 500 px before it is on screen, so the wait starts there too.
  assert.deepEqual(e.margin, ["500px"]);
  e.near(e.boxes[1]);
  e.message(e.boxes[1], "https://example.com");
  assert.deepEqual([...e.boxes[1].s], ["embed-pending"]);
  e.message(e.boxes[1]);
  e.pass();
  assert.deepEqual([...e.boxes[1].s], ["embed-ready"]);
});

test("embed: a browser that cannot watch the page starts the wait at once", () => {
  const e = embedBoxes({ observer: false });
  e.pass();
  for (const b of e.boxes) assert.deepEqual([...b.s], ["embed-failed"]);
});
