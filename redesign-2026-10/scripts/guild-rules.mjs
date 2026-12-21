// The Guild rules, LD-077 (EB 2026-12-02 and 2026-12-03): the Guild has not reviewed, approved or accepted any
// Credtent page or language and has no partnership or association with Credtent. No Guild name, claim, member
// offer, logo, page, link, redirect or sitemap entry, in source, built output or the live root pages.
// check-copy and check-launch both read these. Every pattern is assembled from pieces so this file, which the S3
// sync publishes with the rest of redesign-2026-10/, names no Guild (test-guild-rules.mjs holds every published
// file under redesign-2026-10 to that).
const ABBR = ["W", "GA"].join("");
const NAME = ["Wri", "ters"].join("");
const WORD = ["Gu", "ild"].join("");
const FULL = NAME + " " + WORD;
// Not preceded or followed by a letter or digit. An underscore, hyphen, slash or dot is a boundary here (unlike
// \b), so slugs and file names such as name_logo.png or /name-west are read as the name.
const START = "(?<![a-z0-9])";
const END = "(?![a-z0-9])";

// Any Guild name or abbreviation: the full name with a space, apostrophe, hyphen, underscore or nothing between
// the two words, and the abbreviation alone or with W or West. Other guilds whose names end in the same word
// (Songwriters, Screenwriters, Authors) do not match: the name must start the word.
export const GUILD_REFERENCE = new RegExp(START + NAME + "[\\u0027\\u2019]?[\\s_-]*" + WORD + "|" + START + ABBR + "(W|[\\s_-]*West)?" + END, "i");
// The live-copy gate's #45 claim rule, word for word.
export const GUILD_ENDORSEMENT = new RegExp("reviewed and accepted by the " + FULL + "|" + FULL + " of America reviewed|" + ABBR + "-reviewed|accepted by the " + FULL, "i");
// Older claim rules (removed from the live site in #23 and #24, and the 2026-11-01 review round).
export const GUILD_PARTNER = new RegExp(ABBR + "[^.<]{0,60}\\b(partner|endorse)", "i");
export const GUILD_DISCOUNT_WIDENED = new RegExp(ABBR + " members receive a discount|discount on certification fees", "i");
// A published path (it is the URL) that carries the name: a page, a folder, an image or any other file.
export const guildPath = (rel) => GUILD_REFERENCE.test(rel);
