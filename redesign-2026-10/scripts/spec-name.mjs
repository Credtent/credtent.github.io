// The content provenance specification's own name is kept off the new sites so that no page suggests Credtent belongs
// to the coalition behind it. The standards page is a catalog of other organizations' standards, so it names each one
// correctly; that page and its source are the only exceptions. The membership rule below holds there too.
const ALLOWED = new Set(["src/lib/standards.mjs", "sites/org/standards/index.html", "org/standards/index.html"]);

export const specNameAllowed = (rel) => ALLOWED.has(rel);

const SPEC = new RegExp("\\b" + "c" + "2pa" + "\\b|Coalition for Content Provenance", "i");
const US = /\b(Credtent|we|our)\b/i;
const TIE = /\b(member(ship)?s?|join(s|ed)?|belongs?|partner(s|ed|ship)?|approv(ed|al)|endorsed|certified|accredited|compliant|steering committee|part of|founding|contributors?|recogni[sz]ed|seals?)\b/i;

/** True when one sentence ties Credtent to the coalition as a member, partner or approved party. */
export const claimsSpecMembership = (text) => text.split(/(?<=[.?])\s+/).some((s) => SPEC.test(s) && US.test(s) && TIE.test(s));
