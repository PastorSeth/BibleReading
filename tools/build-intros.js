#!/usr/bin/env node
/* Builds intros/<book>.json, one per book of the Bible, from the Tyndale Open
   Study Notes (CC BY-SA 4.0, https://tyndaleopenresources.com).

   Usage: node tools/build-intros.js "<folder with BookIntros.xml and BookIntroSummaries.xml>"

   Each file: { name, title, facts: [[label, runs]], overview: runs,
   sections: [{ h, blocks }] }. A block is { p: runs }, { list: [runs] },
   { poem: [[runs, indent]] } or { quote: runs }. "runs" is text as an array of
   plain strings and ["b" | "i" | "sc" | "sup", text] pairs, so the app builds
   it with text nodes, never as HTML.

   Changes from the original (said on every page in the app): reformatted for
   the app, and Scripture references kept as plain text instead of links. */

const fs = require('fs');
const path = require('path');

const src = process.argv[2];
if (!src) { console.error('usage: node tools/build-intros.js <tyndale folder>'); process.exit(1); }
const out = path.join(__dirname, '..', 'intros');

const read = file => fs.readFileSync(path.join(src, file), 'utf8');
const items = xml => [...xml.matchAll(/<item [^>]*>([\s\S]*?)<\/item>/g)].map(m => m[1]);
const paras = item => [...item.matchAll(/<p class="([^"]+)">([\s\S]*?)<\/p>/g)].map(m => [m[1], m[2]]);

const KIND = {
  era: null, 'divine-name': 'sc', 'divine-name-ital': 'i', sc: 'sc', sup: 'sup',
  ital: 'i', hebrew: 'i', greek: 'i', latin: 'i',
  bold: 'b', 'bold-era': 'b', 'ital-bold': 'b', 'intro-h2': 'b', 'intro-h2-era': 'b',
};
const unknown = new Set();
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// "<span class="ital">x</span> and <a href=…>1:2</a>" → [["i", "x"], " and 1:2"].
function runs(html) {
  const list = [];
  const add = (kind, text) => {
    if (!text) return;
    const last = list[list.length - 1];
    if (kind === null && typeof last === 'string') list[list.length - 1] = last + text;
    else if (kind !== null && Array.isArray(last) && last[0] === kind) last[1] += text;
    else list.push(kind === null ? text : [kind, text]);
  };
  const flat = html.replace(/<a [^>]*>([\s\S]*?)<\/a>/g, '$1'); // references stay as text
  const re = /<span class="([^"]+)">([\s\S]*?)<\/span>/g;
  let at = 0;
  for (const m of flat.matchAll(re)) {
    add(null, decode(flat.slice(at, m.index)));
    if (!(m[1] in KIND)) unknown.add(m[1]);
    add(m[1] in KIND ? KIND[m[1]] : null, decode(m[2].replace(/<[^>]+>/g, '')));
    at = m.index + m[0].length;
  }
  add(null, decode(flat.slice(at)));
  const rest = list.map(r => (typeof r === 'string' ? r.replace(/<[^>]+>/g, '') : r));
  // Tidy the ends: no leading bullet, no doubled or trailing spaces.
  if (typeof rest[0] === 'string') rest[0] = rest[0].replace(/^\s*•\s*/, '');
  return rest.map(r => (typeof r === 'string' ? r.replace(/\s{2,}/g, ' ') : r))
    .filter(r => r !== '')
    .map((r, i, all) => (i === all.length - 1 && typeof r === 'string' ? r.replace(/\s+$/, '') : r));
}

const plain = rs => rs.map(r => (typeof r === 'string' ? r : r[1])).join('');
const slug = name => name.toLowerCase().replace(/\s+/g, '-');

const summaries = items(read('BookIntroSummaries.xml'));
const intros = items(read('BookIntros.xml'));
if (summaries.length !== 66 || intros.length !== 66) throw new Error(`expected 66 books, got ${summaries.length} and ${intros.length}`);

fs.mkdirSync(out, { recursive: true });
const names = [];
summaries.forEach((summary, n) => {
  const name = summary.match(/<title>([^<]*)<\/title>/)[1];
  names.push(name);
  const book = { name, title: name, facts: [], overview: [], sections: [] };
  let label = null;
  paras(summary).forEach(([cls, html]) => {
    if (cls === 'intro-title') book.title = plain(runs(html));
    else if (cls === 'intro-sidebar-h1') label = plain(runs(html));
    else if (cls === 'intro-sidebar-body-fl') book.facts.push([label, runs(html)]);
    else unknown.add(cls);
  });

  let section = null;
  const blocks = () => {
    if (!section) { section = { h: null, blocks: [] }; book.sections.push(section); }
    return section.blocks;
  };
  paras(intros[n]).forEach(([cls, html]) => {
    const text = runs(html);
    const last = blocks().length ? blocks()[blocks().length - 1] : null;
    if (cls === 'intro-overview') book.overview = text;
    else if (cls === 'intro-h1') { section = { h: plain(text), blocks: [] }; book.sections.push(section); }
    else if (/^intro-body/.test(cls)) blocks().push({ p: text });
    else if (cls === 'intro-list' && last && last.list) last.list.push(text);
    else if (/^intro-list/.test(cls)) blocks().push({ list: [text] });
    else if (cls === 'intro-poetry-2' && last && last.poem) last.poem.push([text, 1]);
    else if (/^intro-poetry/.test(cls)) blocks().push({ poem: [[text, 0]] });
    else if (cls === 'intro-extract') blocks().push({ quote: text });
    else unknown.add(cls);
  });
  book.sections = book.sections.filter(s => s.h || s.blocks.length);
  fs.writeFileSync(path.join(out, `${slug(name)}.json`), JSON.stringify(book));
});

if (unknown.size) console.warn('classes not handled:', [...unknown].join(', '));
console.log(`wrote ${names.length} books to intros/`);
