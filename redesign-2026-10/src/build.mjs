import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PHOTOS } from "../scripts/assets.mjs";
import { scrub } from "../scripts/scrub.mjs";
import { loadPrivateNames, redactLine } from "../scripts/private-names.mjs";
import { comPages } from "./lib/com.mjs";
import { ADDRESS_HTML, CAPSULE, LICENSE_SENTENCE } from "./lib/copy.mjs";
import { orgPages } from "./lib/org.mjs";
import { formId } from "./lib/forms.mjs";
import { applyPageEdits } from "./lib/page-edits.mjs";
import { privacyDate } from "./lib/privacy.mjs";
import { creditLine, renderPage } from "./lib/render.mjs";
import { stackTables } from "./lib/frame.mjs";
import { addSearchData, datePages, searchableOnly, sitemapXml } from "./lib/search-data.mjs";
import { securityHeaders } from "./lib/security-headers.mjs";
import { TERMS_SWAP, UPCOMING_TERMS_PATH, VERBATIM_START, VERBATIM_END, reviseTerms, termsGuard, liveTermsParts } from "./lib/terms.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const REPO = path.resolve(ROOT, "..");
const PRODUCTION = process.env.SITE_ENV === "production";

const OUT_ROOT = process.env.SITE_OUT
  ? path.resolve(process.env.SITE_OUT)
  : path.join(ROOT, "sites");

// Real page dates (search-data.mjs). A build of sites/ refreshes this file; a build anywhere else only reads it.
const PAGE_DATES = path.join(ROOT, "src/page-dates.json");

// SITE_MEDIA_FROM=<an earlier build's folder> copies its encoded photos instead of encoding all of them again. It is
// for scratch builds and page-only rebuilds; a photo that folder does not have is still encoded from its source.
const MEDIA_FROM = process.env.SITE_MEDIA_FROM ? path.resolve(process.env.SITE_MEDIA_FROM) : "";

const SITES = {
  com: {
    id: "com",
    origin: "https://credtent.com",
    email: "hello@credtent.org",
    dir: path.join(OUT_ROOT, "com"),
    // G-3BJJV0MSLW is the current public site's only GA4 id (components.js on credtent.org).
    // Reused for credtent.com per EB's 2026-10-29 card answer; one property, split by hostname
    // in reports. Swap in a separate G- id here if EB wants .com in its own stream.
    measurementId: "G-3BJJV0MSLW",
    cta: { href: "https://app.credtent.org/", label: "Sign Up" },
    login: { href: "https://app.credtent.org/login", label: "Login" },
    nav: [
      { href: "/content-owners", label: "Content Owners" },
      { href: "/ai-companies", label: "AI Companies" },
      { href: "/services", label: "Services" },
      { href: "/pricing", label: "Pricing" },
      { href: "/about", label: "About" }
    ]
  },
  org: {
    id: "org",
    origin: "https://credtent.org",
    email: "hello@credtent.org",
    dir: path.join(OUT_ROOT, "org"),
    measurementId: "G-3BJJV0MSLW",
    cta: { href: "https://app.credtent.org/opt-out", label: "Free Opt-Out", shortLabel: "Opt Out" },
    login: { href: "https://app.credtent.org/login", label: "Login" },
    nav: [
      { href: "/opt-out", label: "Opt-Out" },
      { href: "/creative-consent", label: "Creative Consent" },
      { href: "/resources", label: "Resources" },
      { href: "https://credtent.com/about", label: "About" }
    ]
  }
};

function photoSource(photo) {
  if (photo.abs) return path.join(REPO, photo.abs);
  if (photo.absTeam) return path.join(ROOT, "inputs/assets/team", photo.absTeam);
  return path.join(ROOT, "inputs/assets/photos", photo.file);
}

async function buildImages(dir, siteId) {
  const earlier = MEDIA_FROM ? path.join(MEDIA_FROM, siteId, "media") : "";
  const write = async (file, encode) => {
    const saved = earlier && path.join(earlier, file);
    if (saved && fs.existsSync(saved)) fs.copyFileSync(saved, path.join(dir, "media", file));
    else await encode().toFile(path.join(dir, "media", file));
  };
  const media = path.join(dir, "media");
  fs.mkdirSync(media, { recursive: true });
  const images = {};
  for (const photo of PHOTOS) {
    const src = photoSource(photo);
    const meta = await sharp(src).rotate().metadata();
    const widths = photo.widths.filter((w) => w <= meta.width);
    const use = widths.length ? widths : [meta.width];
    const name = photo.out || photo.key;
    for (const width of use) {
      const pipeline = () => sharp(src).rotate().resize({ width, withoutEnlargement: true });
      await write(`${name}-${width}.avif`, () => pipeline().avif({ quality: 50 }));
      await write(`${name}-${width}.webp`, () => pipeline().webp({ quality: 74 }));
    }
    images[photo.key] = {
      ...photo,
      base: `/media/${name}`,
      width: meta.width,
      height: meta.height,
      widths: use
    };
  }
  return images;
}

function placeholder(initials) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480" role="img">
    <rect width="480" height="480" fill="#E7E0D6"/>
    <circle cx="240" cy="180" r="68" fill="#C9C0B4"/>
    <ellipse cx="240" cy="400" rx="116" ry="86" fill="#C9C0B4"/>
    <text x="240" y="196" text-anchor="middle" font-family="Arial, sans-serif" font-size="54" fill="#3A342C">${initials}</text>
  </svg>`;
}

function copyShared(dir) {
  const css = path.join(dir, "css");
  fs.mkdirSync(css, { recursive: true });
  fs.copyFileSync(path.join(ROOT, "src/styles/tokens.css"), path.join(css, "tokens.css"));
  fs.copyFileSync(path.join(ROOT, "src/styles/site.css"), path.join(css, "site.css"));
  // Brackett's design layers (rounds one to three) and the deferred same-origin motion script (EB card "Yes, port this").
  fs.copyFileSync(path.join(ROOT, "src/styles/refine.css"), path.join(css, "refine.css"));
  const js = path.join(dir, "js");
  fs.mkdirSync(js, { recursive: true });
  fs.copyFileSync(path.join(ROOT, "src/js/motion.js"), path.join(js, "motion.js"));
  fs.copyFileSync(path.join(ROOT, "src/js/embed-fallback.js"), path.join(js, "embed-fallback.js"));
  const fonts = path.join(dir, "fonts");
  fs.mkdirSync(fonts, { recursive: true });
  for (const file of fs.readdirSync(path.join(ROOT, "src/fonts"))) {
    fs.copyFileSync(path.join(ROOT, "src/fonts", file), path.join(fonts, file));
  }
  const brand = path.join(dir, "brand");
  fs.mkdirSync(brand, { recursive: true });
  const svg = path.join(ROOT, "inputs/assets/svg");
  fs.copyFileSync(path.join(svg, "shield.svg"), path.join(brand, "shield.svg"));
  const kit = path.join(ROOT, "src/brand");
  fs.copyFileSync(path.join(kit, "wordmark.svg"), path.join(brand, "wordmark.svg"));
  fs.copyFileSync(path.join(kit, "wordmark-white.svg"), path.join(brand, "wordmark-white.svg"));
  fs.copyFileSync(path.join(kit, "logo-official.png"), path.join(brand, "logo-official.png"));
  fs.copyFileSync(path.join(kit, "logo-reverse.png"), path.join(brand, "logo-reverse.png"));
  const badgeDir = path.join(brand, "badges");
  fs.mkdirSync(badgeDir, { recursive: true });
  for (const file of fs.readdirSync(path.join(kit, "badges"))) {
    fs.copyFileSync(path.join(kit, "badges", file), path.join(badgeDir, file));
  }
  for (const name of ["consent-full.svg", "consent-optional.svg", "consent-none.svg"]) {
    const raw = fs.readFileSync(path.join(svg, name), "utf8").replaceAll("Nunito" + " Sans", "Inter");
    fs.writeFileSync(path.join(brand, name), raw);
  }
  const fav = path.join(dir, "favicon");
  fs.mkdirSync(fav, { recursive: true });
  for (const file of fs.readdirSync(path.join(REPO, "favicon"))) {
    if (file === "site.webmanifest") {
      const manifest = fs.readFileSync(path.join(REPO, "favicon", file), "utf8").replace("Credtent - Bringing", "Credtent: Bringing").replace('"short_name": "credtent"', '"short_name": "Credtent"');
      fs.writeFileSync(path.join(fav, file), manifest);
    } else fs.copyFileSync(path.join(REPO, "favicon", file), path.join(fav, file));
  }
  const media = path.join(dir, "media");
  fs.mkdirSync(media, { recursive: true });
  fs.writeFileSync(path.join(media, "placeholder-ea.svg"), placeholder("EA"));
}

function writePage(dir, site, page) {
  const html = renderPage(site, page);
  const rel = page.file
    ? page.file
    : page.path === "/"
      ? "index.html"
      : path.join(page.path.replace(/^\//, "").replace(/\/$/, ""), "index.html");
  const dest = path.join(dir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}

function hostLabel(site) {
  return site.id === "com" ? "Credtent for companies" : "Credtent for creatives";
}

function sitemapPage(site, pages) {
  const links = pages
    .filter((page) => !page.file && !page.noindex)
    .map((page) => {
      const href = site.origin + (page.path === "/" ? "/" : page.path);
      // Copy rewrite 2026-11-10 (Tanith 14.2): credtent.com lists plain page names, not title tags.
      const name = site.id === "com" ? ((page.crumbs || []).at(-1)?.name || page.title.replace(/\s*\|.*$/, "").replace(/^Credtent: .*$/, "Home")) : page.title;
      return `<li><a href="${href}">${name}</a></li>`;
    })
    .join("");
  return {
    path: "/sitemap",
    title: `Sitemap | ${hostLabel(site)}`,
    description: `HTML sitemap for ${site.origin.replace("https://", "")}.`,
    eyebrow: "Sitemap",
    h1: "Sitemap",
    capsule: `Every public page on ${site.origin.replace("https://", "")}.`,
    crumbs: [{ name: "Sitemap", href: site.origin + "/sitemap" }],
    faq: [],
    main: `<section class="section"><div class="wrap"><ul class="sitemap-cols">${links}<li><a href="${site.origin}/sitemap">Sitemap</a></li></ul></div></section>`
  };
}

function creditsPage(site, images, keys) {
  const items = keys.map((key) => {
    const img = images[key];
    return `<li><strong>${img.alt}.</strong> ${creditLine(img).replace(/<\/?figcaption[^>]*>/g, "")}</li>`;
  }).join("");
  return {
    path: "/credits",
    title: `Photo credits | ${hostLabel(site)}`,
    description: "Photo credits and licenses for images on this Credtent site.",
    eyebrow: "Credits",
    h1: "Photo credits",
    capsule: "Stock photographs are not pictures of Credtent customers, staff, or partners.",
    crumbs: [{ name: "Photo credits", href: site.origin + "/credits" }],
    faq: [],
    main: `<section class="section"><div class="wrap prose"><ul>${items}</ul><p>Pexels license: <a href="https://www.pexels.com/license/">pexels.com/license</a>. Unsplash license: <a href="https://unsplash.com/license">unsplash.com/license</a>.</p></div></section>`
  };
}

function notFound(site) {
  return {
    file: "404.html",
    noindex: true,
    path: "/404.html",
    title: "Page not found | Credtent",
    description: "That page could not be found.",
    eyebrow: "404",
    h1: "Page not found.",
    // Copy rewrite 2026-11-10: Tanith 14.1 for credtent.com; credtent.org keeps the built line (Vonnegut left it).
    capsule: site.id === "com" ? "The link may have moved. The sitemap lists every page on credtent.com." : "The link may have moved. Use the sitemap to continue.",
    faq: [],
    main: `<section class="section"><div class="wrap"><div class="btn-row"><a class="btn" href="/">Back home</a><a class="btn btn-ghost" href="/sitemap">Sitemap</a></div></div></section>`
  };
}

function extractLegacy(file) {
  const raw = fs.readFileSync(file, "utf8");
  const title = (raw.match(/<title>([^<]*)<\/title>/i) || [,"Credtent"])[1];
  const description = (raw.match(/name="description" content="([^"]*)"/i) || [,"Ported Credtent page."])[1];
  let body = (raw.split(/<body[^>]*>/i)[1] || "").split(/<\/body>/i)[0];
  body = body.replace(/<div id="nav-placeholder"[\s\S]*?<\/div>/i, "");
  body = body.replace(/<div id="footer-placeholder"[\s\S]*$/i, "");
  body = body.replace(/<script[\s\S]*?<\/script>/gi, "");
  body = body.replace(/<style[\s\S]*?<\/style>/gi, "");
  body = body.replace(/<img\b[^>]*>/gi, "");
  return { title, description, body };
}

function rewriteLinks(html, origin) {
  const rules = [
    [/href="(?:\.\.\/|\.\/|\/)*for-ai-companies(?:\.html)?"/g, 'href="https://credtent.com/ai-companies"'],
    [/href="(?:\.\.\/|\.\/|\/)*for-content-owners(?:\.html)?"/g, 'href="https://credtent.com/content-owners"'],
    [/href="(?:\.\.\/|\.\/|\/)*pricing(?:\.html)?[^"]*"/g, 'href="https://credtent.com/pricing"'],
    [/href="(?:\.\.\/|\.\/|\/)*about(?:\.html)?"/g, 'href="https://credtent.com/about"'],
    [/href="(?:\.\.\/|\.\/|\/)*faq(?:\.html)?"/g, 'href="https://credtent.com/faq"'],
    [/href="(?:\.\.\/|\.\/|\/)*standards(?:\.html)?"/g, 'href="https://credtent.org/standards"'],
    [/href="(?:\.\.\/|\.\/|\/)*certified-publisher(?:\.html)?[^"]*"/g, 'href="https://credtent.com/certified-publisher"'],
    [/href="(?:\.\.\/|\.\/|\/)*guides\/ai-training-data-licensing-companies\/?"/g, 'href="https://credtent.com/guides/ai-training-data-licensing-companies/"'],
    [/href="(?:\.\.\/|\.\/|\/)*guides\/ai-training-data-licensing\/?"/g, 'href="https://credtent.org/guides/ai-training-data-licensing/"'],
    [/href="(?:\.\.\/|\.\/|\/)*guides\/?"/g, 'href="https://credtent.org/guides/"'],
    [/href="(?:\.\.\/|\.\/|\/)*privacy-policy(?:\.html)?"/g, `href="${origin}/privacy-policy"`],
    [/href="(?:\.\.\/|\.\/|\/)*terms-of-service(?:\.html)?"/g, `href="${origin}/terms-of-service"`],
    [/href="(?:\.\.\/|\.\/|\/)*opt-out(?:\.html)?"/g, 'href="https://credtent.org/opt-out"'],
    [/href="(?:\.\.\/|\.\/|\/)*badge-builder(?:\.html)?"/g, 'href="https://credtent.org/badge-builder"'],
    [/href="(?:\.\.\/|\.\/|\/)*badges\/?"/g, 'href="https://credtent.org/badges/"'],
    [/href="(?:\.\.\/|\.\/|\/)*blog(?:\.html)?"/g, 'href="https://credtent.org/blog"'],
    [/href="(?:\.\.\/|\.\/|\/)*lws(?:\.html)?"/g, 'href="https://credtent.org/lws"'],
    [/href="https:\/\/app\.credtent\.org\/pricing[^"]*"/g, 'href="https://credtent.com/pricing"']
  ];
  let out = rules.reduce((acc, [re, to]) => acc.replace(re, to), html);
  const absolute = [
    ["https://credtent.org/about.html", "https://credtent.com/about"],
    ["https://credtent.org/for-ai-companies.html", "https://credtent.com/ai-companies"],
    ["https://credtent.org/for-content-owners.html", "https://credtent.com/content-owners"],
    ["https://credtent.org/pricing.html", "https://credtent.com/pricing"],
    ["https://credtent.org/faq.html", "https://credtent.com/faq"],
    ["https://credtent.org/certified-publisher.html", "https://credtent.com/certified-publisher"],
    ["https://credtent.org/standards.html", "https://credtent.org/standards"],
    ['href="blog/disneys-ai-gambit-how-a-billion-dollar.html"', 'href="https://credtent.org/parking/blog/disneys-ai-gambit-how-a-billion-dollar"']
  ];
  for (const [from, to] of absolute) out = out.replaceAll(from, to);
  return out;
}

function legacyPage(site, file, pagePath, opts = {}) {
  const extracted = extractLegacy(path.join(REPO, file));
  let body = applyPageEdits(pagePath, scrub(rewriteLinks(extracted.body, site.origin)), site.id);
  if (pagePath === "/parking/lws") {
    // No permanent free promise on any page (Cherryh, EB-approved 2026-11-01); the live parking/lws.html is untouched.
    body = body.replace("Basic protection is always free, no credit card required.", "Basic protection is free, with no credit card required. Credtent does not plan to charge for the free opt-out.");
  }
  if (opts.drop) {
    if (!opts.drop.test(body)) throw new Error(`the block to drop is not on ${pagePath}`);
    body = body.replace(opts.drop, "");
  }
  const termsParts = opts.terms ? liveTermsParts(fs.readFileSync(path.join(REPO, file), "utf8")) : null;
  if (opts.terms === "current") {
    // The current terms, verbatim (EB 2026-11-01): link targets are rewritten, the text is not scrubbed. The
    // live hero's eyebrow and summary render once, in the page header, instead of a second intro.
    body = `${VERBATIM_START}${rewriteLinks(termsParts.body, site.origin)}${VERBATIM_END}`;
  } else if (opts.terms === "revised") {
    // Cherryh's revised terms (EB-approved 2026-11-01), built from the same unscrubbed source so only the
    // approved changes differ from the current terms (the address lines stay as they are).
    body = reviseTerms(rewriteLinks(termsParts.body, site.origin));
  }
  if (pagePath === "/privacy-policy") {
    body = body.replace(
      "We use cookies and similar technologies to improve your experience, analyze usage, and support our Services. You can control cookie preferences through your browser settings, though disabling some cookies may affect functionality.",
      "We use cookies and similar technologies to improve your experience, analyze usage, and support our Services. On pages that use Google Analytics, it stays off until you choose Accept. Decline keeps it off. Cookie settings in the footer lets you change that choice later. You can also control cookies in your browser."
    );
  }
  body = body.replace(/<h1\b[\s\S]*?<\/h1>/i, "");
  const title = scrub(extracted.title).replace(/\(PBC\)/g, "").replace(/\s+/g, " ").trim();
  const description = scrub(extracted.description).replace(/\(PBC\)/g, "").slice(0, 220);
  return {
    path: pagePath,
    trailingSlash: pagePath.endsWith("/"),
    title: opts.title || title || "Credtent",
    description: opts.description || description || "Credtent page.",
    eyebrow: opts.terms === "current" ? termsParts.eyebrow : opts.eyebrow || "From the current site",
    h1: opts.h1 || opts.title || "Credtent",
    capsule: opts.terms === "current" ? termsParts.capsule.replace(/&#39;/g, "'") : opts.capsule || description || "Ported page.",
    noindex: Boolean(opts.noindex) || pagePath.startsWith("/parking"),
    designFrozen: Boolean(opts.designFrozen),
    crumbs: [{ name: opts.crumb || "Page", href: site.origin + pagePath }],
    faq: opts.faq || [],
    main: `<section class="section"><div class="wrap legacy">${opts.intro || ""}${body}</div></section>`
  };
}

function copyBadges(dir) {
  const dest = path.join(dir, "badges");
  fs.mkdirSync(dest, { recursive: true });
  for (const file of fs.readdirSync(path.join(REPO, "badges"))) {
    if (!file.endsWith(".svg")) continue;
    // Legacy Creation is a current tier (LD-001 amendment); the retired AI-Composed art 301s to /badges/.
    if (/ai-composed/i.test(file)) continue;
    const raw = fs.readFileSync(path.join(REPO, "badges", file), "utf8");
    fs.writeFileSync(path.join(dest, file), scrub(raw));
  }
}

// Brand files the old credtent.org served at these paths; kept so hot links and the old schema logo resolve.
function copyLegacyAssets(dir) {
  for (const file of ["credtent-logo-mark.svg", "credtent-wordmark.svg", "shield-check.svg"]) {
    fs.copyFileSync(path.join(REPO, file), path.join(dir, file));
  }
  const images = path.join(dir, "images");
  fs.mkdirSync(images, { recursive: true });
  for (const file of fs.readdirSync(path.join(REPO, "images"))) {
    if (file.endsWith(".svg")) fs.copyFileSync(path.join(REPO, "images", file), path.join(images, file));
  }
}

function copyBuilder(dir) {
  const engine = scrub(fs.readFileSync(path.join(REPO, "badge-builder.js"), "utf8"), { code: true });
  fs.writeFileSync(path.join(dir, "badge-builder.js"), engine);
  const html = fs.readFileSync(path.join(REPO, "badge-builder.html"), "utf8");
  const inline = html.split("<script>\n(function () {")[1].split("</script>")[0];
  const ui = "(function () {" + inline;
  const fixed = ui.replace(/badges\//g, "/badges/");
  fs.writeFileSync(path.join(dir, "badge-builder-ui.js"), scrub(fixed, { code: true }));
}

function robotsPreview(origin) {
  return `User-agent: *
Disallow: /

Sitemap: ${origin}/sitemap.xml
`;
}

function robotsProduction(site) {
  if (site.id === "com") {
    return `User-agent: *
Allow: /

Sitemap: https://credtent.com/sitemap.xml
`;
  }
  return `User-agent: GPTBot
Allow: /
Disallow: /parking/

User-agent: OAI-SearchBot
Allow: /
Disallow: /parking/

User-agent: ChatGPT-User
Allow: /
Disallow: /parking/

User-agent: ClaudeBot
Allow: /
Disallow: /parking/

User-agent: Claude-SearchBot
Allow: /
Disallow: /parking/

User-agent: PerplexityBot
Allow: /
Disallow: /parking/

User-agent: Google-Extended
Allow: /
Disallow: /parking/

User-agent: *
Allow: /
Disallow: /parking/

Sitemap: https://credtent.org/sitemap.xml
`;
}

function writeLlms(dir, site, pages, consentHidden) {
  const body = site.id === "com"
    ? `# Credtent
> Delaware Public Benefit Corporation and a Certified B Corp. Corporate site for content owners and AI companies.

${LICENSE_SENTENCE}

## Licensing
- [Home](https://credtent.com/): ${CAPSULE.comHome}
- [AI companies](https://credtent.com/ai-companies): License named works for AI training and AI citation rights under one standard contract, with a named manifest and a disclosure pack. The statutes still bind the developer.
- [Content owners](https://credtent.com/content-owners): Choose what to license, agree terms, and get paid. Valuation can stand on its own.
- [Train licensing](https://credtent.com/ai-training): License content from creatives and subject-matter experts, with a named list of works and separate training and display rights.
- [Citation licensing](https://credtent.com/citation-licensing): Set excerpt limits, support visits to the source, and agree compensation for licensed appearances in AI answers.
- [Valuation](https://credtent.com/valuation): Understand your content's value for AI licensing. An estimate supports a conversation. It is not a guaranteed price.
- [Company map](https://credtent.com/guides/ai-training-data-licensing-companies/): A neutral map of public licensing programs, marketplaces, and registries. It is not a list of Credtent customers.

## Company
- [About](https://credtent.com/about): Credtent, Inc. is a Delaware Public Benefit Corporation and a Certified B Corp, founded by E.R. Burgess and Dr. Galen Buckwalter.
- [FAQ](https://credtent.com/faq): Answers for AI companies and content owners on licensing scope, documentation, and valuation limits.
- [Pricing](https://credtent.com/pricing): Licensing is open to anyone at Credtent's 15% on deals it makes, with a paid licensing plan for everyone planned for 2027; auditing (Opt-Out Premium) is US$49 a year for an individual or from US$299 a year for an organization.
- [Contact](https://credtent.com/contact): AI companies can use the licensing form. Content owners start an inquiry in the app. Other questions ${formId("comContact") ? "use the short form" : "open an email"}.

${consentHidden ? "Opt-out" : "Opt-out and Creative Consent"}: see https://credtent.org/llms.txt
`
    : `# Credtent
> Delaware Public Benefit Corporation and a Certified B Corp. Resources for creatives.

${CAPSULE.orgHome}

## For creatives
- [Home](https://credtent.org/): ${CAPSULE.orgHome}
- [Free opt-out](https://credtent.org/opt-out): Register preferences once. Credtent records the reservation and sends notices to AI companies. Free, and not a guarantee.
- [Creative Consent](https://credtent.org/creative-consent): Full Protection means consent comes first. See how Credtent describes Full, Optional, and No Protection.
- [Auditing](https://credtent.org/resources/auditing): Opt-Out Premium enrolls works in periodic AI model audits. Audit results are not proof of dataset inclusion.
- [Opt-out limitations](https://credtent.org/resources/opt-out-limitations): What Credtent's free opt-out does not do: it cannot force every company to act, and it does not erase datasets.
- [Licensing guide](https://credtent.org/guides/ai-training-data-licensing/): What a training license grants, what it does not grant, and how rights holders keep the choice to opt out.
- [Premium](https://credtent.org/premium): Opt-Out Premium (opt-out plus enrollment in periodic AI model audits, no licensing): US$49 a year for an individual, from US$299 a year for an organization.
- [Blog](https://credtent.org/blog): Writing on AI, creative rights, and copyright, published on Substack and Medium.
- [Contact](https://credtent.org/contact): Contact Credtent about opt-out, Creative Consent, and resources.

Corporate licensing, valuation, and the company map: see https://credtent.com/llms.txt
`;
  fs.writeFileSync(path.join(dir, "llms.txt"), searchableOnly(body, site, pages));
}

function redirectRule(source, destination, statusCode) {
  return { source, destination, statusCode };
}

function crossHostVariants(stem, destination) {
  return [
    redirectRule(stem, destination, 301),
    redirectRule(`${stem}/`, destination, 301),
    redirectRule(`${stem}.html`, destination, 301)
  ];
}

function holdPartners() {
  return ["/partners", "/partners/", "/partners.html"].map((source) => redirectRule(source, "/", 302));
}

function noindexHeader(source) {
  return { source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] };
}

function hostNoindex(site) {
  const host = site.id === "com" ? "credtent\\.com" : "credtent\\.org";
  return {
    source: "/(.*)",
    missing: [{ type: "host", value: `(www\\.)?${host}` }],
    headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
  };
}

function slashRedirects(site, pages, reserved) {
  const rules = [];
  for (const page of pages) {
    if (page.file || !page.path || page.path === "/") continue;
    const keepSlash = Boolean(page.trailingSlash) || page.path.endsWith("/");
    const bare = page.path.replace(/\/$/, "");
    const source = keepSlash ? bare : `${bare}/`;
    if (reserved.has(source)) continue;
    const destination = site.origin + (keepSlash ? `${bare}/` : bare);
    rules.push(redirectRule(source, destination, 301));
  }
  return rules;
}

function vercel(site, pages) {
  // The host gate is first in both modes: every host except the real one stays noindex.
  // Preview builds also send an unconditional sitewide noindex. Production does not.
  // trailingSlash is left unset. Vercel's trailingSlash:false 308s every slash URL,
  // including /guides/*/, and a redirect back to the slash form loops. Slash duplicates
  // are 301s instead, and guide canonicals keep their slash.
  // The host gate stays first (check-redirects asserts it); the security headers follow and apply sitewide.
  const headers = [hostNoindex(site), securityHeaders()];
  if (!PRODUCTION) headers.push(noindexHeader("/(.*)"));
  if (site.id === "org") {
    for (const source of [
      "/parking/(.*)",
      "/standards",
      "/standards/",
      "/creative-origin",
      "/creative-origin/",
      "/resources/what-an-opt-out-can-do",
      "/resources/what-an-opt-out-can-do/",
      "/resources/how-to-read-platform-terms",
      "/resources/how-to-read-platform-terms/",
      "/resources/use-ai-without-giving-up-judgment",
      "/resources/use-ai-without-giving-up-judgment/",
      "/creative-consent",
      "/creative-consent/",
      "/creative-consent/platforms",
      "/creative-consent/platforms/",
      "/creative-consent/guide",
      "/creative-consent/guide/"
    ]) headers.push(noindexHeader(source));
  }
  // The upcoming terms page stays out of search until the swap (EB 2026-11-01, src/lib/terms.mjs).
  if (!TERMS_SWAP) for (const source of [UPCOMING_TERMS_PATH, `${UPCOMING_TERMS_PATH}/`, `${UPCOMING_TERMS_PATH}/index.html`]) headers.push(noindexHeader(source));
  // /creative-origin stays a page on this host. Do not send it to the registry until Eric decides.
  // /partners is withheld (302 to home) so the path can return after names are reconfirmed.
  const specific = site.id === "org" ? [
    ...crossHostVariants("/for-ai-companies", "https://credtent.com/ai-companies"),
    ...crossHostVariants("/for-content-owners", "https://credtent.com/content-owners"),
    ...crossHostVariants("/pricing", "https://credtent.com/pricing"),
    ...crossHostVariants("/about", "https://credtent.com/about"),
    ...crossHostVariants("/faq", "https://credtent.com/faq"),
    ...crossHostVariants("/certified-publisher", "https://credtent.com/certified-publisher"),
    redirectRule("/guides/ai-training-data-licensing-companies", "https://credtent.com/guides/ai-training-data-licensing-companies/", 301),
    redirectRule("/guides/ai-training-data-licensing-companies/", "https://credtent.com/guides/ai-training-data-licensing-companies/", 301),
    redirectRule("/guides/ai-training-data-licensing-companies.html", "https://credtent.com/guides/ai-training-data-licensing-companies/", 301),
    redirectRule("/guides/ai-training-data-licensing-companies/index.html", "https://credtent.com/guides/ai-training-data-licensing-companies/", 301),
    redirectRule("/privacy-policy.html", "https://credtent.org/privacy-policy", 301),
    redirectRule("/terms-of-service.html", "https://credtent.org/terms-of-service", 301),
    redirectRule("/opt-out.html", "https://credtent.org/opt-out", 301),
    redirectRule("/blog.html", "https://credtent.org/blog", 301),
    redirectRule("/badge-builder.html", "https://credtent.org/badge-builder", 301),
    redirectRule("/lws.html", "https://credtent.org/lws", 301),
    redirectRule("/standards.html", "https://credtent.org/standards", 301),
    redirectRule("/index.html", "https://credtent.org/", 301),
    redirectRule("/guides/index.html", "https://credtent.org/guides/", 301),
    redirectRule("/guides/ai-training-data-licensing/index.html", "https://credtent.org/guides/ai-training-data-licensing/", 301),
    redirectRule("/badges/index.html", "https://credtent.org/badges/", 301),
    redirectRule("/creative-origin/index.html", "https://credtent.org/creative-origin", 301),
    redirectRule("/post/unfair-use-denormalizing-ai-theft.html", "https://credtent.org/post/unfair-use-denormalizing-ai-theft", 301),
    ...crossHostVariants("/parking/badges", "https://credtent.org/badges/"),
    ...crossHostVariants("/parking/blog", "https://credtent.org/blog"),
    redirectRule("/parking/blog/disneys-ai-gambit-how-a-billion-dollar.html", "https://credtent.org/parking/blog/disneys-ai-gambit-how-a-billion-dollar", 301),
    redirectRule("/parking/lws.html", "https://credtent.org/parking/lws", 301),
    redirectRule("/licensing", "https://credtent.com/ai-companies", 301),
    redirectRule("/licensing/", "https://credtent.com/ai-companies", 301),
    ...["carmen-sinata", "colin-devenish", "eric-burgess", "erick-vallejos", "freddy-mota", "galen-buckwalter", "jim-li", "michael-thompson", "raymond-jia"]
      .map((name) => redirectRule(`/team/${name}.jpg`, "https://credtent.com/about", 301)),
    redirectRule("/badges/ai-composed-creation-badge.svg", "https://credtent.org/badges/", 301),
    redirectRule("/parking/services.html", "https://credtent.com/services", 301),
    redirectRule("/parking/services", "https://credtent.com/services", 301),
    redirectRule("/parking/services/", "https://credtent.com/services", 301)
  ] : [];
  // After the swap the old upcoming URL lands on the terms now in effect.
  const termsSwap = TERMS_SWAP ? [UPCOMING_TERMS_PATH, `${UPCOMING_TERMS_PATH}/`, `${UPCOMING_TERMS_PATH}/index.html`].map((source) => redirectRule(source, `${site.origin}/terms-of-service`, 301)) : [];
  const partners = [...holdPartners(), ...termsSwap];
  const reserved = new Set([...specific, ...partners].map((rule) => rule.source));
  // www to the apex first, one hop for every path (Niven 2026-11-10, launch-blocking item 5); DNS for www is a cutover step.
  const apex = new URL(site.origin).host;
  const www = { source: "/(.*)", has: [{ type: "host", value: `www.${apex}` }], destination: `https://${apex}/$1`, statusCode: 301 };
  const redirects = [www, ...specific, ...slashRedirects(site, pages, reserved), ...partners];
  fs.writeFileSync(path.join(site.dir, "vercel.json"), JSON.stringify({ headers, redirects }, null, 2) + "\n");
}

// Photos credited on each site's /credits page and credits.json. Brackett's round-two and round-three heroes add
// filmmaker, writer, resourceJudgment and training on .com, and editor and podcast on .org (r2 and r3 design.md).
// check-launch-style test: scripts/test-credits.mjs fails if a built page shows a /media photo not listed here.
const CREDIT_KEYS = {
  com: ["bridge", "editor", "aiTeam", "podcast", "citation", "training", "filmmaker", "writer", "resourceJudgment", "galen", "eric", "abigail", "carmen", "freddy", "michael", "raymond", "jim", "colin"],
  org: ["creative", "editor", "podcast", "writer", "filmmaker", "resourceOptout", "resourceTerms", "resourceJudgment", "eric", "galen"]
};

const DISNEY_TITLE = "Disney's AI Gambit: How a Billion-Dollar Deal and a Cease-and-Desist Letter Are Forcing Generative AI to License Content";

function reset(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

async function main() {
  const termsErrors = termsGuard();
  if (MEDIA_FROM && (MEDIA_FROM === OUT_ROOT || MEDIA_FROM.startsWith(OUT_ROOT + path.sep))) throw new Error("SITE_MEDIA_FROM is inside the folder this build empties");
  if (termsErrors.length) throw new Error(`terms settings: ${termsErrors.join("; ")}`);
  const imagesFor = {};
  for (const site of Object.values(SITES)) {
    reset(site.dir);
    copyShared(site.dir);
    // Brackett round four (EB card "Yes, port it", 2026-11-10): the richer .com layer, credtent.com only.
    if (site.id === "com") fs.copyFileSync(path.join(ROOT, "src/styles/refine-com.css"), path.join(site.dir, "css", "refine-com.css"));
    imagesFor[site.id] = await buildImages(site.dir, site.id);
  }
  copyBadges(SITES.org.dir);
  copyLegacyAssets(SITES.org.dir);
  copyBuilder(SITES.org.dir);

  const com = [
    ...comPages(imagesFor.com),
    legacyPage(SITES.com, "privacy-policy.html", "/privacy-policy", {
      title: `Privacy Policy | ${hostLabel(SITES.com)}`,
      description: "How Credtent collects, uses, and shares personal information when you use credtent.com, and how to contact the company about a privacy request.",
      h1: "Privacy Policy",
      eyebrow: "Legal",
      capsule: "How Credtent collects, uses, and protects information.",
      crumb: "Privacy Policy",
      intro: `<p>Last updated ${privacyDate()}. Privacy questions go to <a href="mailto:hello@credtent.org">hello@credtent.org</a>.</p>${ADDRESS_HTML}`
    }),
    legacyPage(SITES.com, "terms-of-service.html", "/terms-of-service", {
      terms: TERMS_SWAP ? "revised" : "current",
      title: `Terms of Service | ${hostLabel(SITES.com)}`,
      description: "These terms govern use of credtent.com, Credtent's site for content owners and AI companies, including the services described on these pages.",
      h1: "Terms of Service",
      eyebrow: "Legal",
      capsule: "The agreement governing use of Credtent's website, platform, and services.",
      crumb: "Terms of Service"
    }),
    ...(TERMS_SWAP ? [] : [legacyPage(SITES.com, "terms-of-service.html", UPCOMING_TERMS_PATH, {
      // PROPOSED copy (Vonnegut): the revised terms before their effective date. Noindex and linked from nowhere.
      terms: "revised",
      noindex: true,
      title: `Terms of Service, upcoming revision | ${hostLabel(SITES.com)}`,
      description: "A revised version of Credtent's terms of service that is not yet in effect.",
      h1: "Terms of Service: upcoming revision",
      eyebrow: "Legal",
      capsule: "These revised terms are not yet in effect. The terms in effect now are at /terms-of-service.",
      crumb: "Upcoming terms"
    })]),
    legacyPage(SITES.com, "guides/ai-training-data-licensing-companies/index.html", "/guides/ai-training-data-licensing-companies/", {
      title: "AI training data licensing companies | Credtent",
      h1: "Who licenses AI training data",
      eyebrow: "Guide",
      capsule: "A neutral map of public licensing programs, marketplaces, and registries. It is not a list of Credtent customers.",
      crumb: "Company map",
      intro: `<p class="fine">This is a map of the public market, and each company is described from its own pages.</p>`
    })
  ];
  const org = [
    ...orgPages(imagesFor.org),
    legacyPage(SITES.org, "standards.html", "/standards", {
      // Noindex and out of the sitemap and llms.txt until Vonnegut B9 to B12 are resolved (Niven 2026-11-10, drop-in 4).
      noindex: true,
      title: "AI disclosure standards | Credtent",
      description: "A working catalog of AI disclosure standards: badges, registries, watermarks, and protocols maintained by Credtent.",
      h1: "A working catalog of AI disclosure standards",
      eyebrow: "Standards",
      capsule: "A catalog of disclosure badges, registries, watermarks, and protocols maintained by Credtent.",
      crumb: "Standards",
      intro: `<p class="fine">This catalog describes public standards. It is not an endorsement, and it is not a Credtent certification.</p>`
    }),
    legacyPage(SITES.org, "privacy-policy.html", "/privacy-policy", {
      title: `Privacy Policy | ${hostLabel(SITES.org)}`,
      description: "How Credtent collects, uses, and shares personal information on credtent.org for creatives, and how to contact the company about a privacy request.",
      h1: "Privacy Policy",
      eyebrow: "Legal",
      capsule: "How Credtent collects, uses, and protects information.",
      crumb: "Privacy Policy",
      intro: ADDRESS_HTML
    }),
    legacyPage(SITES.org, "terms-of-service.html", "/terms-of-service", {
      terms: TERMS_SWAP ? "revised" : "current",
      title: `Terms of Service | ${hostLabel(SITES.org)}`,
      description: "These terms govern use of credtent.org, including the free opt-out, Creative Consent, and the other resources Credtent publishes for creatives.",
      h1: "Terms of Service",
      eyebrow: "Legal",
      capsule: "The agreement governing use of Credtent's website, platform, and services.",
      crumb: "Terms of Service"
    }),
    ...(TERMS_SWAP ? [] : [legacyPage(SITES.org, "terms-of-service.html", UPCOMING_TERMS_PATH, {
      // PROPOSED copy (Vonnegut): the revised terms before their effective date. Noindex and linked from nowhere.
      terms: "revised",
      noindex: true,
      title: `Terms of Service, upcoming revision | ${hostLabel(SITES.org)}`,
      description: "A revised version of Credtent's terms of service that is not yet in effect.",
      h1: "Terms of Service: upcoming revision",
      eyebrow: "Legal",
      capsule: "These revised terms are not yet in effect. The terms in effect now are at /terms-of-service.",
      crumb: "Upcoming terms"
    })]),
    legacyPage(SITES.org, "post/unfair-use-denormalizing-ai-theft.html", "/post/unfair-use-denormalizing-ai-theft", {
      title: "Unfair Use | Credtent",
      description: "An archived Credtent essay titled Unfair Use, kept at its previous address. The canonical copy is the version published on Credtent's Substack.",
      h1: "Unfair Use",
      eyebrow: "Archive",
      capsule: "This essay now lives on Credtent's Substack.",
      crumb: "Unfair Use"
    }),
    // parking/badges and parking/blog serve no copy: they 301 to /badges/ and /blog (Vonnegut B15, B16, 2026-11-10).
    legacyPage(SITES.org, "parking/blog/disneys-ai-gambit-how-a-billion-dollar.html", "/parking/blog/disneys-ai-gambit-how-a-billion-dollar", {
      title: `${DISNEY_TITLE} | Credtent`,
      h1: DISNEY_TITLE,
      eyebrow: "Parked",
      capsule: "Archived essay retained at its previous URL.",
      crumb: DISNEY_TITLE,
      // The old subscribe box had no address to send to, so it is not carried over.
      drop: /<div class="sidebar-card">\s*<h4>Stay Connected<\/h4>[\s\S]*?<\/form>\s*<\/div>/
    }),
    legacyPage(SITES.org, "parking/lws.html", "/parking/lws", {
      title: "Parked member page | Credtent",
      h1: "Parked member page",
      eyebrow: "Parked",
      capsule: "Older member page retained at its previous URL.",
      crumb: "Parked member page",
      designFrozen: true
    })
    // parking/services was removed from the live site on 2026-10-31 (PR #24): its round-the-clock
    // monitoring copy contradicts relay-and-record. Its old URLs 301 to the current services page.
  ];

  const bundles = { com, org };
  // Out of search until its badge content moves to the badge builder page; the page itself keeps its address.
  for (const page of org) if (page.path === "/creative-origin") page.noindex = true;
  const knownDates = JSON.parse(fs.readFileSync(PAGE_DATES, "utf8"));
  const dates = {};
  for (const site of Object.values(SITES)) {
    const pages = bundles[site.id];
    const withMeta = [
      ...pages,
      sitemapPage(site, pages),
      creditsPage(site, imagesFor[site.id], site.id === "com"
        ? CREDIT_KEYS.com
        : CREDIT_KEYS.org)
    ];
    Object.assign(dates, datePages(site.id, withMeta, knownDates));
    addSearchData(site, withMeta);
    for (const page of withMeta) {
      // Company map and standards tables: one block per row on phones. The frozen page is left alone.
      if (!page.designFrozen && page.main) page.main = stackTables(page.main);
      writePage(site.dir, site, page);
    }
    writePage(site.dir, site, notFound(site));
    const productionRobots = robotsProduction(site);
    fs.writeFileSync(path.join(site.dir, "robots.production.txt"), productionRobots);
    fs.writeFileSync(path.join(site.dir, "robots.txt"), PRODUCTION ? productionRobots : robotsPreview(site.origin));
    fs.writeFileSync(path.join(site.dir, "sitemap.xml"), sitemapXml(site, withMeta));
    writeLlms(site.dir, site, withMeta, bundles.org.some((page) => page.path === "/creative-consent" && page.noindex));
    vercel(site, withMeta);
    fs.writeFileSync(path.join(site.dir, "credits.json"), JSON.stringify({
      generatedFrom: "build manifest",
      note: "Filmmaker credit uses an ID-only photo URL.",
      photos: (site.id === "com"
        ? CREDIT_KEYS.com
        : CREDIT_KEYS.org
      ).map((key) => {
        const img = imagesFor[site.id][key];
        return { alt: img.alt, credit: img.credit, creditHref: img.creditHref || null, license: img.license, licenseHref: img.licenseHref || null };
      })
    }, null, 2));
  }
  if (!process.env.SITE_OUT) fs.writeFileSync(PAGE_DATES, JSON.stringify(dates, null, 2) + "\n");
  console.log(PRODUCTION ? "Built with production robots." : "Built preview (noindex).");
}

main().catch((error) => {
  // Build errors can quote page text; any listed name in them is printed only as a short hash.
  console.error(redactLine(String(error && error.stack ? error.stack : error), loadPrivateNames()));
  process.exit(1);
});
