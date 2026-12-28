// Search data that build.mjs adds page by page: the date a page's words last changed, article data on the guides,
// list data on the company map, the Unfair Use essay's original, sitemap.xml, and an llms.txt without hidden pages.
import crypto from "node:crypto";
import { ORG_ID } from "./render.mjs";
import { tableRows } from "./frame.mjs";

const strip = (html) => String(html || "").replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/** The words of a page, without the shared header and footer, so a menu change never counts as a new version. */
export function pageWords(page) {
  return strip([page.h1, page.capsule, page.capsuleNote, page.lede, page.heroHtml, page.main,
    ...(page.faq || []).flatMap((item) => [item.q, item.a])].filter(Boolean).join(" "));
}
const wordsHash = (page) => crypto.createHash("sha256").update(pageWords(page)).digest("hex").slice(0, 16);

/**
 * Real page dates. `known` is src/page-dates.json: for each page, a hash of its words and the day they last changed
 * (first filled from this repo's history). Unchanged words keep their day; changed words get the build's day.
 * Returns the refreshed record, which a build of sites/ writes back.
 */
export function datePages(siteId, pages, known, today = new Date()) {
  const day = today.toISOString().slice(0, 10);
  const next = {};
  for (const page of pages) {
    if (page.file || page.designFrozen) continue;
    const key = `${siteId}${page.path}`;
    const hash = wordsHash(page);
    const date = known[key]?.words === hash ? known[key].date : day;
    next[key] = { words: hash, date };
    page.dateModified = date;
  }
  return next;
}

const GUIDES = {
  "https://credtent.org/guides/ai-training-data-licensing/": { published: "2026-10-06" },
  "https://credtent.com/guides/ai-training-data-licensing-companies/": { published: "2026-10-06", list: true }
};
export const UNFAIR_USE = {
  path: "/post/unfair-use-denormalizing-ai-theft",
  original: "https://credtent.substack.com/p/unfair-use-denormalizing-ai-theft",
  headline: "Unfair Use: Denormalizing AI Theft",
  published: "2025-04-01"
};

/** Adds article and list data to the pages that carry it. Every word comes from the page itself. */
export function addSearchData(site, pages) {
  for (const page of pages) {
    const url = site.origin + page.path;
    const extra = [];
    const guide = GUIDES[url];
    if (guide) {
      page.ogType = "article";
      const article = {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: strip(page.h1).replace(/\.$/, ""),
        description: page.description,
        url,
        mainEntityOfPage: { "@id": `${url}#page` },
        image: `${site.origin}/brand/logo-official.png`,
        datePublished: guide.published,
        dateModified: page.dateModified,
        author: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
        inLanguage: "en"
      };
      page.mainEntity = { "@id": article["@id"] };
      extra.push(article);
      if (guide.list) {
        const rows = tableRows(page.main);
        if (!rows.length) throw new Error(`No table rows for the list data on ${url}`);
        extra.push({
          "@type": "ItemList",
          "@id": `${url}#companies`,
          name: strip(page.h1),
          description: page.capsule,
          itemListOrder: "https://schema.org/ItemListUnordered",
          numberOfItems: rows.length,
          itemListElement: rows.map((row, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: { "@type": "Organization", name: row.name, ...(row.url ? { url: row.url } : {}) }
          }))
        });
        article.mainEntity = { "@id": `${url}#companies` };
      }
    }
    if (site.id === "org" && page.path === UNFAIR_USE.path) {
      page.canonical = UNFAIR_USE.original;
      page.mainEntity = { "@id": `${UNFAIR_USE.original}#article` };
      extra.push({
        "@type": "Article",
        "@id": `${UNFAIR_USE.original}#article`,
        headline: UNFAIR_USE.headline,
        url: UNFAIR_USE.original,
        mainEntityOfPage: UNFAIR_USE.original,
        datePublished: UNFAIR_USE.published,
        author: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
        inLanguage: "en"
      });
    }
    if (extra.length) page.extraLd = [...(page.extraLd || []), ...extra];
  }
}

/** sitemap.xml: searchable pages that are their own original, each with the day its words last changed. */
export function sitemapXml(site, pages) {
  const urls = pages.filter((page) => !page.file && !page.noindex && !page.canonical).map((page) => {
    if (!page.dateModified) throw new Error(`No date for ${site.id}${page.path}`);
    return `  <url><loc>${site.origin}${page.path}</loc><lastmod>${page.dateModified}</lastmod></url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** llms.txt without the lines for pages that are kept out of search. A listed page that does not exist stops the build. */
export function searchableOnly(text, site, pages) {
  return text.split("\n").filter((line) => {
    const url = (line.match(/^- \[[^\]]+\]\((https:\/\/[^)]+)\)/) || [])[1];
    if (!url || new URL(url).origin !== site.origin) return true;
    const page = pages.find((item) => site.origin + item.path === url);
    if (!page) throw new Error(`llms.txt lists a page that is not built: ${url}`);
    return !page.noindex && !page.canonical;
  }).join("\n");
}
