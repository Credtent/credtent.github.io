// Page-body changes shared by every page of both sites, applied when a page is rendered. Each one adds markup only:
// the words a visitor or a search engine reads stay the same. The frozen /parking/lws page and the terms pages
// (served verbatim) never pass through here; renderPage decides that.

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
// Comments, scripts, styles and drawings are single tokens, so nothing inside them is ever changed.
const TOKEN = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<svg\b[\s\S]*?<\/svg>|<(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i")) || [])[1];
function addClass(tag, name) {
  const cls = attr(tag, "class");
  if (cls === undefined) return tag.replace(/^<([a-z][a-z0-9]*)/i, `<$1 class="${name}"`);
  return tag.replace(/(\sclass=")([^"]*)"/i, (_, open, value) => `${open}${value ? `${value} ` : ""}${name}"`);
}

/** Tokens in order, each text or tag with the element that holds it. */
function parse(html) {
  const tokens = [];
  const rootEl = { tag: "#root", classes: [], children: [], texts: [] };
  const stack = [rootEl];
  const text = (value) => {
    if (!value) return;
    const token = { type: "text", value, parent: stack[stack.length - 1] };
    token.parent.texts.push(token);
    tokens.push(token);
  };
  let at = 0;
  for (const m of html.matchAll(TOKEN)) {
    text(html.slice(at, m.index));
    at = m.index + m[0].length;
    const open = m[0].match(/^<([a-z][a-z0-9]*)/i);
    const close = m[0].match(/^<\/([a-z][a-z0-9]*)/i);
    if (close) {
      const tag = close[1].toLowerCase();
      const found = stack.map((el) => el.tag).lastIndexOf(tag);
      const el = found > 0 ? stack[found] : null;
      if (found > 0) stack.length = found;
      tokens.push({ type: "close", value: m[0], el });
      continue;
    }
    if (!open) { tokens.push({ type: "raw", value: m[0] }); continue; }
    const tag = open[1].toLowerCase();
    const el = { tag, classes: (attr(m[0], "class") || "").split(/\s+/).filter(Boolean), children: [], texts: [], parent: stack[stack.length - 1] };
    el.parent.children.push(el);
    const single = ["script", "style", "svg"].includes(tag);
    el.token = { type: single ? "raw" : "open", value: m[0], el };
    tokens.push(el.token);
    if (!single && !VOID.has(tag) && !/\/>$/.test(m[0])) stack.push(el);
  }
  text(html.slice(at));
  return tokens;
}
const print = (tokens) => tokens.map((t) => t.value).join("");

// ---------- "opt-out" never splits across two lines ----------
const OPT = /\bopt-(?:outs?|ins?)\b/gi;
// Elements whose text flows as ordinary lines. Everything else (links, buttons, summaries, labels, eyebrows) may lay
// its children out as separate boxes, so there the whole text stays in one wrapper and its spaces survive.
const FLOWING = /^(p|h[1-6]|li|td|th|dd|dt|strong|em|b|i|cite|blockquote|figcaption)$/;
const NO_MARKUP = new Set(["title", "textarea", "option", "select"]);
export const plainText = (html) => html.replace(/<span class="nb">([^<]*)<\/span>/g, "$1").replace(/<span class="nbt">([^<]*)<\/span>/g, "$1");
export function keepOptOutWhole(html) {
  const tokens = parse(html);
  for (const token of tokens) {
    if (token.type !== "text" || token.value.search(OPT) < 0) continue;
    const parent = token.parent;
    if (NO_MARKUP.has(parent.tag)) continue;
    const flows = FLOWING.test(parent.tag) && !parent.classes.includes("eyebrow");
    const whole = token.value.replace(OPT, (word) => `<span class="nb">${word}</span>`);
    token.value = flows ? whole : whole.replace(/^(\s*)([\s\S]*?)(\s*)$/, "$1<span class=\"nbt\">$2</span>$3");
  }
  return print(tokens);
}

// ---------- No skipped heading level ----------
// A heading that jumps a level (h1 straight to h3) and its siblings move up together, until the outline returns to a
// higher level. The class as-hN keeps the look of the original level.
export function normalizeHeadings(html) {
  const tokens = parse(html);
  const open = [{ from: 0, to: 0 }];
  for (const token of tokens) {
    if (token.type !== "open" || !/^h[1-6]$/.test(token.el.tag)) continue;
    const from = Number(token.el.tag[1]);
    while (open.length > 1 && open[open.length - 1].from >= from) open.pop();
    const to = open[open.length - 1].to + 1 < from ? open[open.length - 1].to + 1 : from;
    open.push({ from, to });
    if (to === from) continue;
    token.value = addClass(token.value.replace(/^<h[1-6]/i, `<h${to}`), `as-h${from}`);
    const end = tokens.find((t) => t.type === "close" && t.el === token.el);
    if (end) end.value = `</h${to}>`;
  }
  return print(tokens);
}

// ---------- Wide tables become one block per row on phones ----------
// Each cell carries its column's name for the phone layout (refine.css), and the table roles are written out because
// a block layout makes browsers drop them.
const cellText = (html) => html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
export function stackTables(html) {
  return html.replace(/<table class="(guide-table|std-table)">([\s\S]*?)<\/table>/g, (whole, cls, body) => {
    const head = (body.match(/<thead>([\s\S]*?)<\/thead>/) || [])[1];
    if (!head) return whole;
    const labels = [...head.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => cellText(m[1]));
    const rows = body
      .replace(/<(thead|tbody)>/g, '<$1 role="rowgroup">')
      .replace(/<th>/g, '<th role="columnheader">')
      .replace(/<tr>([\s\S]*?)<\/tr>/g, (_, cells) => {
        let n = 0;
        return `<tr role="row">${cells.replace(/<td>/g, () => `<td role="cell" data-label="${(labels[n++] || "").replace(/"/g, "&quot;")}">`)}</tr>`;
      });
    return `<table class="${cls} stack-table" role="table">${rows}</table>`;
  });
}

/** The first cell and first link of every row in the page's tables, for the list data on the company map. */
export function tableRows(html) {
  const out = [];
  for (const [, body] of html.matchAll(/<table class="(?:guide-table|std-table)[^"]*"[^>]*>([\s\S]*?)<\/table>/g)) {
    for (const [, row] of ((body.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/) || [])[1] || "").matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
      const name = cellText(cells[0] || "");
      const link = (row.match(/href="(https:\/\/[^"]+)"/) || [])[1];
      if (name) out.push({ name: name.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&"), url: link ? link.replace(/&amp;/g, "&") : undefined });
    }
  }
  return out;
}

export const frameBody = (html) => keepOptOutWhole(normalizeHeadings(html));
