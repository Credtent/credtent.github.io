// The addresses of the five message forms on the new sites. This is the only file to change when a form is made.
//
// To turn a form on: replace its placeholder with the form's share address from Tally, which looks like
// https://tally.so/r/AbC123, then rebuild (npm run build). The page shows the form in place of its email button.
//
// While a placeholder is here, that page keeps its email button. The sites cannot be published with a placeholder:
// npm run check:production fails and names it.
export const FORM_ADDRESSES = {
  // credtent.com/contact, "Valuation, Citation licensing, or another question"
  comContact: "PLACEHOLDER-credtent-com-contact-form",
  // credtent.org/contact, which also takes the "Ask to join the beta" requests
  orgContact: "PLACEHOLDER-credtent-org-contact-form",
  // credtent.org/creative-consent, "Represent a platform?"
  consentClarification: "PLACEHOLDER-creative-consent-platform-form",
  // credtent.org/creative-consent, "Get Creative Consent updates."
  consentUpdates: "PLACEHOLDER-creative-consent-updates-form",
  // credtent.org/creative-consent/apply, where a platform requests its label and badge
  consentApplication: "PLACEHOLDER-creative-consent-application-form"
};
