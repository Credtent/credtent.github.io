// Makes the two private-preview folders from the committed preview build. Run:
//   node scripts/preview-bundle.mjs OUT_DIR [SITES_DIR]
// OUT_DIR/org is the credtent.org preview: that site at the root, plus a copy of the new credtent.com under
// /credtent.com/. OUT_DIR/com is the reverse. A link from one site to the other opens the new page in the same preview.
//
// Why a copy and not the other preview's address: a preview's address is assigned when it is uploaded and its files
// never change afterwards, so two previews cannot each contain the other's address without an alias. A preview share
// link also opens one address only, so a reviewer crossing to a second address would meet a sign-in page.
//
// Only link and file addresses change. Canonical, og, structured data, sitemaps and all text stay as built.
import fs from "node:fs";
import path from "node:path";

const HOSTS = { com: "credtent.com", org: "credtent.org" };
const REAL = /^https?:\/\/(?:www\.)?credtent\.(com|org)(?=[/?#]|$)/i;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** Address rules for pages of site `id` inside the preview whose root is site `rootId`. */
function rules(rootId, id) {
  const prefix = (site) => (site === rootId ? "" : `/${HOSTS[site]}`);
  const own = (url) => (url.startsWith("/") && !url.startsWith("//") ? prefix(id) + url : url);
  const visit = (url) => {
    const real = url.match(REAL);
    if (!real) return own(url);
    const rest = url.slice(real[0].length);
    return prefix(real[1].toLowerCase()) + (rest.startsWith("/") ? rest : `/${rest}`);
  };
  return { prefix: prefix(id), own, visit };
}

function rewriteHtml(html, { own, visit }) {
  return html.replace(/<(a|area|form|button|iframe|link|img|source|script)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi, (tag, name) => {
    if (/^<link\b[^>]*rel="canonical"/i.test(tag)) return tag;
    const goes = /^(a|area|form|button|iframe)$/i.test(name) ? visit : own;
    return tag
      .replace(/(\s(?:href|src|action|formaction)=")([^"]*)"/gi, (_, open, url) => `${open}${goes(url)}"`)
      .replace(/(\s(?:srcset|imagesrcset)=")([^"]*)"/gi, (_, open, set) => `${open}${set.split(",").map((part) => part.replace(/^(\s*)(\S+)/, (m, gap, url) => gap + own(url))).join(",")}"`);
  });
}

const rewriteCss = (css, { own }) => css.replace(/url\((["']?)([^"')]+)\1\)/g, (_, q, url) => `url(${q}${own(url)}${q})`);
// Site scripts name files in quotes ('/badges/x.svg', "/brand/"); only folders that exist in the build are touched.
const rewriteJs = (js, { own }, folders) => js.replace(/(["'])(\/([a-z-]+)\/[^"']*)\1/g, (m, q, url, top) => (folders.has(top) ? q + own(url) + q : m));

function copySite(from, to, rule, isRoot) {
  const folders = new Set(fs.readdirSync(from, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));
  for (const file of walk(from)) {
    const rel = path.relative(from, file);
    if (rel === "vercel.json" || (!isRoot && rel === "404.html")) continue;
    const dest = path.join(to, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const edit = { ".html": rewriteHtml, ".css": rewriteCss, ".js": rewriteJs }[path.extname(file)];
    if (edit) fs.writeFileSync(dest, edit(fs.readFileSync(file, "utf8"), rule, folders));
    else fs.copyFileSync(file, dest);
  }
}

const hostRule = (rule) => (rule.has || []).some((item) => item.type === "host");
const moveRedirects = (config, rule) => (config.redirects || []).filter((r) => !hostRule(r))
  .map((r) => ({ ...r, source: rule.prefix + r.source, destination: rule.visit(r.destination) }));

export function bundlePreviews(sitesDir, outDir) {
  const configs = {};
  for (const id of ["com", "org"]) {
    configs[id] = JSON.parse(fs.readFileSync(path.join(sitesDir, id, "vercel.json"), "utf8"));
    const sitewide = (configs[id].headers || []).some((h) => h.source === "/(.*)" && !h.missing && (h.headers || []).some((x) => x.key === "X-Robots-Tag" && /noindex/.test(x.value)));
    if (!sitewide || !/^Disallow: \/$/m.test(fs.readFileSync(path.join(sitesDir, id, "robots.txt"), "utf8"))) {
      throw new Error(`sites/${id} is not a preview build (no sitewide noindex); nothing was bundled`);
    }
  }
  for (const id of ["com", "org"]) {
    const other = id === "com" ? "org" : "com";
    const dest = path.join(outDir, id);
    if (fs.existsSync(dest)) throw new Error(`${dest} already exists; use an empty folder`);
    copySite(path.join(sitesDir, id), dest, rules(id, id), true);
    copySite(path.join(sitesDir, other), path.join(dest, HOSTS[other]), rules(id, other), false);
    // The root site's sitewide headers already cover the copy.
    const redirects = [...moveRedirects(configs[id], rules(id, id)), ...moveRedirects(configs[other], rules(id, other))];
    fs.writeFileSync(path.join(dest, "vercel.json"), JSON.stringify({ ...configs[id], redirects }, null, 2) + "\n");
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const [out, sites = path.resolve(import.meta.dirname, "../sites")] = process.argv.slice(2);
  if (!out) {
    console.error("usage: node scripts/preview-bundle.mjs OUT_DIR [SITES_DIR]");
    process.exit(2);
  }
  bundlePreviews(path.resolve(sites), path.resolve(out));
  console.log(`preview folders written: ${path.resolve(out)}/com and ${path.resolve(out)}/org`);
}
