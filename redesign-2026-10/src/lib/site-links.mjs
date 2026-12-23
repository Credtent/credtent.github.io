// Visitor links (<a href>) to a page on the site being built are root-relative, so they stay on whatever host
// serves the build: the real domain, a private preview or localhost. Canonical, og, sitemap and structured data
// are not <a> tags and keep the real address. Links to the other Credtent site keep its real address here;
// scripts/preview-bundle.mjs points them at the copy inside a preview.
export function stayOnSite(html, origin) {
  const own = origin.replace(/[.]/g, "\\.");
  const re = new RegExp(`(<a\\b[^>]*?\\shref=")${own}(?=["/?#])([^"]*)"`, "g");
  return html.replace(re, (_, open, rest) => `${open}${rest.startsWith("/") ? rest : `/${rest}`}"`);
}
