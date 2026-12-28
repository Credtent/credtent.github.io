export const LICENSE_SENTENCE = "Licenses include the rights the contracting holders warranted, a named manifest, and a disclosure pack your counsel can use for EU AI Act Art. 53 and CA AB 2013 filings. Those statutes still bind the developer. Indemnity, if any, is only as written in the signed license.";

export const CAPSULE = {
  comHome: "Credtent is a neutral marketplace that helps content owners and AI companies agree permitted AI uses, value content, and license it for training and for use in AI answers.",
  training: "Credtent licenses a defined set of works with documented origins for AI training, with scope, compensation, and access to new work agreed in the license.",
  citation: "Generative Results Referencing (GRR) is Credtent's licensing for use in AI answers: excerpt limits, attribution, source links and compensation, including appearances without a click.",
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
