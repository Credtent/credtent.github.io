export const LICENSE_SENTENCE = "Licenses include the rights the contracting holders warranted, a named manifest, and a disclosure pack your counsel can use for EU AI Act Art. 53 and CA AB 2013 filings. Those statutes still bind the developer. Indemnity, if any, is only as written in the signed license.";

// The three licensed rights are named Train, RAG and Citation (EB 2026-12-28), each explained in the page text on first
// use. He approved these three sentences that day; a change needs his word. Every page takes them from here.
export const RIGHT_MEANS = {
  train: "Train means using a work to build or improve an AI model.",
  rag: "RAG (retrieval-augmented generation) means an AI system looks a work up when it answers and uses it to form the answer.",
  citation: "Citation means answer-level use, with the source cited."
};
export const RIGHTS_EXPLAINED = `${RIGHT_MEANS.train} ${RIGHT_MEANS.rag} ${RIGHT_MEANS.citation}`;

// Creative Consent, Full Protection: EB approved this sentence word for word on 2026-12-28, moderation included. A
// change needs his word. Every page takes it from here.
export const FULL_PROTECTION = "The platform does not train AI on your work at all, and does not share it for AI training, whatever it is paid. The only exception is the platform's own search, recommendation and moderation models.";

// Optional Protection: EB ruled on 2026-12-28 that either path earns it, training only on opt-in, or a clear, free, simple
// opt-out that works. He approved this sentence word for word that day; a change needs his word. Every page takes it from here.
export const OPTIONAL_PROTECTION = "The platform trains AI on its members' work, but you have a real choice: it trains on yours only if you opt in, or it gives you a clear, free, simple opt-out that works.";

export const CAPSULE = {
  comHome: "Credtent is a neutral marketplace that helps content owners and AI companies agree permitted AI uses, value content, and license it for training and for use in AI answers.",
  training: `A Train license from Credtent covers a defined set of works with documented origins, with scope, compensation, and access to new work agreed in the license. ${RIGHT_MEANS.train}`,
  citation: `${RIGHT_MEANS.citation} A Citation license sets excerpt limits, attribution, source links and compensation, including appearances without a click.`,
  valuation: "The free Baseline counts the works you add. It does not say what they are worth. An optional paid custom valuation looks at your catalog, its evidence and its intended use, and gives you an informed starting point for a price conversation.",
  orgHome: "Credtent's free opt-out records your AI-training preferences and sends them to AI companies each quarter. It cannot guarantee every company acts on them.",
  consent: "Creative Consent rates how platforms handle AI training: Full, Optional or No Protection.",
  about: "Credtent, Inc. is a Delaware Public Benefit Corporation founded by E.R. Burgess (CEO) and Dr. Galen Buckwalter."
};

export const AEGIS = "https://app.credtent.org";
export const OPT_OUT_FLOW = AEGIS + "/opt-out";
export const SIGN_IN = AEGIS + "/login";
export const SIGN_UP = AEGIS + "/";
export const CONTENT_PARTNER_INQUIRY = AEGIS + "/inquiries/content-partner";
export const BOOK = "https://collaborithmic.com/";

// Opt-Out Premium is in beta (EB 2026-12-24). The label and the button stay on every place that uses them until EB says
// so, after the first audit after the pause is finished. Requests use the credtent.org contact form.
export const BETA_LABEL = '<span class="beta-tag">Beta</span>';
export const BETA_REQUEST = { "opt-out-premium-beta": "Ask to join the beta: Opt-Out Premium" };
export const BETA_BUTTON = '<a class="btn" href="https://credtent.org/contact?request=opt-out-premium-beta">Ask to join the beta</a>';

export function price(amount) {
  return `<span class="price">${amount}</span>`;
}

export const ADDRESS_LINE = "1822 E. Route 66, Suite A353, Glendora, California 91740";

export const ADDRESS_HTML = `<address>
  Credtent, Inc.<br>
  1822 E. Route 66, Suite A353<br>
  Glendora, California 91740
</address>`;
