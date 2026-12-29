// credtent.org/creative-consent/apply: where a platform asks for its Creative Consent label and badge (EB 2026-12-28).
// Most sentences here are drafts that wait for his approval, so the page stays out of search. The three label
// descriptions and the Train, RAG and Citation sentences are the same ones the rest of the site uses. EB approved the
// label descriptions that day, moderation included in Full Protection, so the two Train questions keep those models
// apart. He also approved the "sharing", "sharing-answers" and "choice" questions word for word; "sharing-answers" does
// not affect the label.
// EB 2026-12-29, on decision cards: a paid, hard-to-find or hard-to-use opt-out gets No Protection; for Full or Optional
// the promise or choice must cover earlier work, every region and every account type, each its own question; the
// platform agrees to at least 30 days' notice of a change to its AI training terms; the review is free. The rulings are
// his. The sentences that carry them here are drafts, and the "notice" and "agreement" boxes wait on legal review.
import { FULL_PROTECTION, OPTIONAL_PROTECTION, RIGHTS_EXPLAINED } from "./copy.mjs";
import { formSlot } from "./render.mjs";

const PATH = "/creative-consent/apply";
const USE = ["Never", "Only when the creative says yes", "Unless the creative says no", "Always"];
const COVERS = ["Yes", "In part", "No", "There is no promise or choice"];

// Each field sits in a label, because the email is built from the labels (inquiryForm in render.mjs).
const input = (label, name, type, extra = " required") => `<label>${label} <input name="${name}" type="${type}"${extra}></label>`;
const area = (label, name, extra = " required") => `<label>${label} <textarea name="${name}"${extra}></textarea></label>`;
const pick = (label, name, options) => `<label>${label} <select name="${name}" required><option value="">Choose one</option>${options.map((o) => `<option>${o}</option>`).join("")}</select></label>`;
const tick = (label, name) => `<label><span><input name="${name}" type="checkbox" required> ${label}</span></label>`;

const FIELDS = `<h3>1. You and your platform</h3>
          ${input("Your name", "name", "text", ' autocomplete="name" required')}
          ${input("Your role", "role", "text", ' autocomplete="organization-title" required')}
          ${input("Work email", "email", "email", ' autocomplete="email" required')}
          ${tick("I may speak for this platform about its terms.", "authority")}
          ${input("Platform name", "platform", "text")}
          ${input("Platform web address", "address", "url")}
          ${area("What do creatives post there?", "work")}
          <h3 style="margin-top:28px">2. Your terms</h3>
          ${input("Link to your terms of service", "terms", "url")}
          ${input("Date those terms took effect, if stated", "terms-date", "date", "")}
          ${input("Link to your privacy policy", "privacy", "url")}
          ${input("Date that policy took effect, if stated", "privacy-date", "date", "")}
          ${input("Link to your AI policy, if you have one", "ai-policy", "url", "")}
          ${input("Date the AI policy took effect", "ai-policy-date", "date", "")}
          <h3 style="margin-top:28px">3. What you do with creatives' work</h3>
          <p class="small">${RIGHTS_EXPLAINED}</p>
          ${pick("Do you use creatives' work to Train AI, including generative AI? Leave out models that only run your own search, recommendations or moderation.", "train", USE)}
          ${pick("Do you use it to Train models that only run your own search, recommendations or moderation?", "own-models", USE)}
          ${pick("Do you use it for RAG?", "rag", USE)}
          ${pick("Do you use it for Citation?", "citation", USE)}
          ${pick("Do you pass it to other companies to Train AI, whether or not you are paid?", "sharing", USE)}
          ${pick("Do you pass it to other companies for RAG or Citation, whether or not you are paid?", "sharing-answers", USE)}
          ${area("What choice does a creative have, how do they find and use it, what does it cost them, and what changes once they use it?", "choice")}
          ${pick("Does your promise not to Train AI, or the choice you give, cover work posted earlier?", "earlier-work", COVERS)}
          ${pick("Does that promise or choice cover every region?", "regions", COVERS)}
          ${pick("Does that promise or choice cover every account type, free and paid?", "account-types", COVERS)}
          ${area("If anything is left out, including any kind of work, what is it?", "left-out", "")}
          ${area("How do you tell creatives when your terms change?", "changes")}
          ${tick("I agree that this platform will tell Credtent at least 30 days before it changes its AI training terms, that Credtent will review the badge again at each change, and that Credtent can withdraw the badge if the platform does not give that notice.", "notice")}
          ${tick("I agree that Credtent decides the label from the terms themselves, may publish its reading of them, and may change or withdraw the label when the terms change.", "agreement")}`;

export function consentApplyPage() {
  return {
    path: PATH,
    noindex: true,
    title: "Request a Creative Consent badge | Credtent",
    description: "For platforms where creatives post their work: submit your terms and request a Creative Consent label and badge.",
    eyebrow: "Creative Consent / For platforms",
    h1: "Request a Creative Consent badge.",
    capsule: "If creatives post their work on your platform, you can submit your terms here and request a Creative Consent label and badge.",
    capsuleNote: "Applying does not earn a badge. A person at Credtent reads the terms and decides. The review is free.",
    crumbs: [{ name: "Creative Consent", href: "https://credtent.org/creative-consent" }, { name: "Request a badge", href: `https://credtent.org${PATH}` }],
    faq: [],
    main: `<section class="section section-white"><div class="wrap">
        <h2>What happens after you apply</h2>
        <div class="steps" style="margin-top:22px">
          <article class="step"><p class="kicker">01</p><h3>A person reads your terms</h3><p>We read the terms themselves, along with your answers. We may write to you with questions.</p></article>
          <article class="step"><p class="kicker">02</p><h3>Credtent decides the label</h3><p>The label may differ from the one you expected. We write to tell you the decision and the reason.</p></article>
          <article class="step"><p class="kicker">03</p><h3>The label follows your terms</h3><p>You agree to tell us at least 30 days before your AI training terms change. We then read them again, and the label can change or be withdrawn.</p></article>
        </div>
      </div></section>
      <section class="section section-tint"><div class="wrap">
        <h2>The three labels</h2>
        <p class="lede">The label describes how a platform handles AI training. We also ask about RAG and Citation, because your terms may treat them differently.</p>
        <div class="grid-3" style="margin-top:22px">
          <article class="card"><img src="/brand/consent-full.svg" width="96" height="96" alt=""><h3>Full Protection</h3><p>${FULL_PROTECTION}</p></article>
          <article class="card"><img src="/brand/consent-optional.svg" width="96" height="96" alt=""><h3>Optional Protection</h3><p>${OPTIONAL_PROTECTION}</p></article>
          <article class="card"><img src="/brand/consent-none.svg" width="96" height="96" alt=""><h3>No Protection</h3><p>The platform's policy gives you no effective way to prevent AI training.</p></article>
        </div>
        <p class="small">In these descriptions, "you" is the creative.</p>
        <p style="margin-top:18px">An opt-out that costs money, or is hard to find or use, gets No Protection.</p>
        <p>For Full or Optional Protection, the platform's promise or choice must cover work posted earlier, every region and every account type.</p>
      </div></section>
      <section class="section section-white" id="apply"><div class="wrap">
        <h2>Submit your terms</h2>
        ${formSlot({
          form: "consentApplication",
          title: "Creative Consent badge request",
          subject: "Creative Consent badge request",
          submitLabel: "Open in email",
          style: "margin-top:18px",
          note: "Credtent decides the label from your terms.",
          emailNote: "Sending opens your email app. You can attach a copy of your terms there.",
          fields: FIELDS
        })}
      </div></section>`
  };
}
