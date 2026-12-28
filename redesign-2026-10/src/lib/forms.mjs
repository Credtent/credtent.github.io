// Reads src/form-addresses.mjs. A form is either still on its placeholder (the page keeps its email button) or has a
// Tally share address of its own. Anything else stops the build, so a mistyped address cannot be published.
import { FORM_ADDRESSES } from "../form-addresses.mjs";

export const FORMS = {
  comContact: { placeholder: "PLACEHOLDER-credtent-com-contact-form" },
  orgContact: { placeholder: "PLACEHOLDER-credtent-org-contact-form" },
  consentClarification: { placeholder: "PLACEHOLDER-creative-consent-platform-form" },
  consentUpdates: { placeholder: "PLACEHOLDER-creative-consent-updates-form" },
  consentApplication: { placeholder: "PLACEHOLDER-creative-consent-application-form" }
};

// The AI-company licensing form, the investor form, and two retired forms. None of them may stand in for these five.
const OTHER_FORMS = new Set(["BzbXK7", "2ExeBp", "VL10Ga", "nroELN"]);
const idOf = (address) => (String(address).match(/^https:\/\/tally\.so\/(?:r|embed)\/([A-Za-z0-9]+)\/?$/) || [])[1] || "";

/** The Tally id of one form, or "" while its placeholder is still in the config. */
export function formId(name, addresses = FORM_ADDRESSES) {
  if (!Object.hasOwn(FORMS, name)) throw new Error(`there is no form called ${name}`);
  if (addresses[name] === FORMS[name].placeholder) return "";
  const id = idOf(addresses[name]);
  if (!id) throw new Error(`src/form-addresses.mjs: ${name} is neither its placeholder (${FORMS[name].placeholder}) nor a Tally share address like https://tally.so/r/AbC123`);
  if (OTHER_FORMS.has(id)) throw new Error(`src/form-addresses.mjs: ${name} points to a form made for another purpose (${id})`);
  const twin = Object.keys(FORMS).find((other) => other !== name && idOf(addresses[other]) === id);
  if (twin) throw new Error(`src/form-addresses.mjs: ${name} and ${twin} point to the same form (${id})`);
  return id;
}
