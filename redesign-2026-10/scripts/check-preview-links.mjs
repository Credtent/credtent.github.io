// Fails when a private preview sends a visitor to credtent.com or credtent.org, where the new pages do not exist
// until launch, or to a page, file or section the preview does not have. Run:
//   node scripts/check-preview-links.mjs               bundles sites/ into a temporary folder and checks both previews
//   node scripts/check-preview-links.mjs DIR [DIR...]  checks folders as they would be uploaded
// Canonical, og, sitemap and structured-data addresses are not visitor links and keep the real domains.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadPrivateNames, redactLine } from "./private-names.mjs";
import { bundlePreviews } from "./preview-bundle.mjs";

const REAL_HOST = /^(?:www\.)?credtent\.(?:com|org)$/i;
const REAL_IN_SCRIPT = /["'`](https?:\/\/(?:www\.)?credtent\.(?:com|org)(?:[/?#][^"'`]*)?)["'`]/gi;
const BASE = "https://preview.invalid";

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

export function previewLinkProblems(dir) {
  const problems = [];
  const files = walk(dir);
  const configFile = path.join(dir, "vercel.json");
  const config = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, "utf8")) : {};
  // The www rule only answers on the real www host, so it never applies on a preview.
  const redirects = new Map((config.redirects || []).filter((r) => !(r.has || []).some((h) => h.type === "host")).map((r) => [r.source, r.destination]));

  const fileFor = (pathname) => {
    const rel = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "");
    return [path.join(dir, rel), path.join(dir, rel, "index.html")].find((f) => fs.existsSync(f) && fs.statSync(f).isFile()) || null;
  };
  const ids = new Map();
  const idsOf = (file) => {
    if (!ids.has(file)) ids.set(file, new Set([...fs.readFileSync(file, "utf8").matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => m[1])));
    return ids.get(file);
  };
  // Follows redirects inside the preview, then needs a real file and, for a #section, that section.
  const check = (where, raw, base) => {
    let url;
    try { url = new URL(raw.replace(/&amp;/g, "&"), base); } catch { problems.push(`${where}: bad address ${raw}`); return; }
    if (!/^https?:$/.test(url.protocol)) return;
    for (let hop = 0; url.origin === BASE && redirects.has(url.pathname); hop++) {
      if (hop > 5) { problems.push(`${where}: redirect loop at ${raw}`); return; }
      const next = new URL(redirects.get(url.pathname), BASE);
      if (!next.hash) next.hash = url.hash;
      url = next;
    }
    if (REAL_HOST.test(url.hostname)) { problems.push(`${where}: leaves the preview for ${raw}`); return; }
    if (url.origin !== BASE) return;
    const file = fileFor(url.pathname);
    if (!file) { problems.push(`${where}: nothing in the preview at ${raw}`); return; }
    const id = decodeURIComponent(url.hash.slice(1));
    if (id && file.endsWith(".html") && !idsOf(file).has(id)) problems.push(`${where}: no section #${id} at ${raw}`);
  };

  for (const file of files) {
    const rel = path.relative(dir, file).split(path.sep).join("/");
    const base = `${BASE}/${rel}`;
    const ext = path.extname(file);
    if (![".html", ".css", ".js"].includes(ext)) continue;
    let text = fs.readFileSync(file, "utf8");
    if (ext === ".html") {
      text = text.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
      for (const [, body] of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) for (const [, url] of body.matchAll(REAL_IN_SCRIPT)) check(rel, url, base);
      const markup = text.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1");
      for (const [tag] of markup.matchAll(/<[a-z][a-z0-9]*\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
        if (/^<link\b[^>]*rel=["']canonical/i.test(tag)) continue;
        for (const [, , url] of tag.matchAll(/\s(?:href|src|action|formaction)=(["'])(.*?)\1/gi)) if (url && url !== "#") check(rel, url, base);
        for (const [, , set] of tag.matchAll(/\s(?:srcset|imagesrcset)=(["'])(.*?)\1/gi)) for (const part of set.split(",")) check(rel, part.trim().split(/\s+/)[0], base);
        const refresh = /^<meta\b[^>]*http-equiv=["']?refresh/i.test(tag) && tag.match(/url=\s*([^"'>\s]+)/i);
        if (refresh) check(rel, refresh[1], base);
      }
    } else if (ext === ".css") {
      for (const [, , url] of text.matchAll(/url\((["']?)([^"')]+)\1\)/g)) check(rel, url, base);
    } else {
      for (const [, url] of text.matchAll(REAL_IN_SCRIPT)) check(rel, url, base);
    }
  }
  for (const [source, destination] of redirects) check(`vercel.json ${source}`, destination, BASE);
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  let dirs = process.argv.slice(2).map((d) => path.resolve(d));
  if (!dirs.length) {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "credtent-preview-"));
    bundlePreviews(path.resolve(import.meta.dirname, "../sites"), out);
    dirs = [path.join(out, "com"), path.join(out, "org")];
  }
  const names = loadPrivateNames();
  let total = 0;
  for (const dir of dirs) {
    const problems = previewLinkProblems(dir);
    total += problems.length;
    // Never print a path or URL that names a listed entry: it becomes a short hash.
    if (problems.length) console.error(`${problems.slice(0, 40).map((p) => redactLine(p, names)).join("\n")}\n${path.basename(dir)}: ${problems.length} preview link problem(s)`);
    else console.log(`preview link check passed (${path.basename(dir)}: ${walk(dir).filter((f) => f.endsWith(".html")).length} pages)`);
  }
  if (total) process.exit(1);
}
