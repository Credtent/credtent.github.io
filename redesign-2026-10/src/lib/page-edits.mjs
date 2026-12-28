// Sentence-level edits to ported legacy pages, applied after scrub(). The live root pages are left untouched;
// only the new sites change. Source: Vonnegut's copy review of 2026-11-10
// (agents/vonnegut/2026-11-10-new-sites-copy-review.md in the Claudia repo), applied on EB's card "Apply, legal
// ones to Cherryh" (2026-11-10). Each `from` must appear exactly `count` times (default 1) or the build fails, so
// a change to the legacy page cannot silently skip an edit.

import { SERVICE_PROVIDERS, privacyDate } from "./privacy.mjs";

const PRIVACY_PROVIDERS_LIVE = "We use trusted third-party service providers to operate our platform, including Google Analytics for usage analytics. These providers access your information only to perform services on our behalf.";

// Privacy policy launch edits (Cherryh 2026-11-10, section 7). Keyed by site, since each names its own forms.
function privacyEdits(siteId) {
  return [
    ["Last Updated: April 9, 2025", `Last Updated: ${privacyDate()}`],
    [PRIVACY_PROVIDERS_LIVE, SERVICE_PROVIDERS[siteId]]
  ];
}

// The company map shows a site name where the live page prints a full web address. Credtent's own pages keep the
// page name, because five links reading only "credtent.com" or "credtent.org" could not be told apart. Each name
// stays on one line: table cells may break anywhere, which would split a name inside a word.
const siteLink = (url, name) => [`>${url}</a>`, `><span style="white-space:nowrap">${name}</span></a>`];
const COMPANY_MAP_SITES = [
  "https://datarade.ai/",
  "https://defined.ai/",
  "https://www.humannative.ai/",
  "https://www.withprotege.ai/",
  "https://calliopenetworks.ai/",
  "https://wirestock.io/",
  "https://www.createdbyhumans.ai/",
  "https://submit.shutterstock.com/help/en/articles/10594694-shutterstock-data-licensing-and-the-contributor-fund",
  "https://www.copyright.com/solutions-ai-systems-training-license/",
  "https://rslcollective.org/",
  "https://www.cloudflare.com/paypercrawl-signup/",
  "https://about.ads.microsoft.com/en/blog/post/february-2026/building-toward-a-sustainable-content-economy-for-the-agentic-web",
  "https://tollbit.com/",
  "https://prorata.ai/",
  "https://scale.com/",
  "https://www.shaip.com/"
].map((url) => siteLink(url, new URL(url).hostname.replace(/^www\./, "")));
const COMPANY_MAP_OWN_PAGES = [
  "https://credtent.com/about",
  "https://credtent.org/opt-out",
  "https://credtent.com/ai-companies",
  "https://credtent.com/content-owners",
  "https://credtent.org/badges/"
].map((url) => siteLink(url, url.replace(/^https:\/\/|\/$/g, "")));

export const PAGE_EDITS = {
  // Copy rewrite 2026-11-10 (Vonnegut AR1): the pointer page links the essay with a button.
  "/post/unfair-use-denormalizing-ai-theft": [
    ["<p>\n    This post now lives on Credtent's Substack:\n    <a href=\"https://credtent.substack.com/p/unfair-use-denormalizing-ai-theft\">Unfair Use: Denormalizing AI Theft</a>.\n  </p>",
      '<div class="btn-row"><a class="btn" href="https://credtent.substack.com/p/unfair-use-denormalizing-ai-theft">Unfair Use: Denormalizing AI Theft</a></div>']
  ],
  // /standards is no longer ported: its finished text is in standards.mjs.
  "/guides/ai-training-data-licensing-companies/": [
    // B14: "Independent Creative Registry" is a product category, not a brand name.
    ["Runs the Independent Creative Registry, where creatives and rights holders register works", "Runs a registry where creatives and rights holders register works"],
    // V15: the dangling clause the scrub left.
    ["with a manifest and a disclosure pack; under its standard terms. It also certifies", "with a manifest and a disclosure pack. It also certifies"],
    // V16.
    ["We would rather you read ours than take our word for it.", "Please read ours before you decide."],
    // Cherryh 2026-11-10 implementation check, item B: per-deal approval is not in every agreement (EB).
    ["Creatives and rights holders register works for a free opt-out, licensing, or both, and approve every deal before it executes.",
      "Creatives and rights holders register works for a free opt-out, licensing, or both, and set the limits Credtent licenses within."],
    // Copy rewrite 2026-11-10 (Tanith 13.2, 13.3, 15.17): no address inside a sentence; breadcrumb matches the h1; no "cleared" or "corpus".
    ["To request a correction or an addition, write to hello@credtent.org with a link to the page we should read.",
      'To request a correction or an addition, <a href="mailto:hello@credtent.org">email us</a> a link to the page we should read.'],
    ["<span>AI Training Data Licensing Companies: Who Does What in 2026</span>", "<span>Who licenses AI training data</span>"],
    ["because a developer looking for a cleared book corpus,", "because an AI company looking for a licensed set of books,"],
    ...COMPANY_MAP_SITES,
    ...COMPANY_MAP_OWN_PAGES
  ]
};

export function applyPageEdits(pagePath, body, siteId) {
  let out = body;
  const edits = [...(PAGE_EDITS[pagePath] || []), ...(pagePath === "/privacy-policy" ? privacyEdits(siteId) : [])];
  for (const [from, to, count = 1] of edits) {
    const found = out.split(from).length - 1;
    if (found !== count) throw new Error(`page edit for ${pagePath} expected ${count} match(es), found ${found}: ${from.slice(0, 60)}`);
    out = out.split(from).join(to);
  }
  return out;
}
