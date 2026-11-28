// Assemble the app's data file and the two builds:
//   ff/dist/ff-commander.html  one self-contained file (data inlined): open it
//                              from disk on Linux or a phone, no network needed
//   ff/dist/web/               index.html + data.json, for the Artifact and any
//                              static host (GitHub Pages)
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { SYNERGIES, SCRYFALL, tagCard } from './synergies.mjs';

const here = (p) => new URL(p, import.meta.url);
const cards = JSON.parse(await readFile(here('../data/cards.json')));
const ed = JSON.parse(await readFile(here('../data/edhrec.json')));

// Commander writeups from the research agents, keyed by name.
const writeups = {};
const outDir = here('../research/out/');
if (existsSync(outDir)) {
  for (const f of await readdir(outDir)) {
    if (!/^(batch|deep)\d+\.json$/.test(f)) continue;
    try { for (const w of JSON.parse(await readFile(new URL(f, outDir)))) writeups[w.name] = w; }
    catch (e) { console.warn('skip', f, e.message); }
  }
}
const meta = existsSync(here('../research/out/meta.json')) ? JSON.parse(await readFile(here('../research/out/meta.json'))) : null;

const isCommander = (c) => { const f = c.t.split(' // ')[0]; return c.leg === 'legal' && ((f.includes('Legendary') && f.includes('Creature')) || /can be your commander/.test(c.o)); };
const idx = new Map(cards.map((c, i) => [c.n, i]));
const front = new Map(cards.map((c, i) => [c.n.split(' // ')[0], i]));
const find = (n) => idx.get(n) ?? front.get(n) ?? front.get(n.split(' // ')[0]);
const synIdx = new Map(SYNERGIES.map((s, i) => [s.id, i]));

const outCards = cards.map((c) => ({
  n: c.n, mc: c.mc, cmc: c.cmc, t: c.t, o: c.o, pt: c.pt, ci: c.ci, r: c.r,
  rk: c.rank ?? 99999, usd: c.usd, s: c.sets.join(' '), img: c.img, sm: c.sm, ff: c.ff ? 1 : 0,
  leg: c.leg === 'legal' ? 1 : 0, gc: c.gc ? 1 : 0, tg: tagCard(c).map((id) => synIdx.get(id)),
}));

let missingWriteups = 0;
const commanders = [];
for (const c of cards.filter(isCommander)) {
  const e = ed[c.n] || {};
  const w = writeups[c.n] || null;
  if (!w) missingWriteups++;
  // EDHREC synergy for FF-pool cards: [cardIndex, synergy%, inclusion%]
  const syn = new Map();
  const outside = new Map();
  for (const l of Object.values(e.lists || {})) for (const [n, s, inc] of l) {
    const i = find(n);
    if (i != null) { if (!syn.has(i) || syn.get(i)[1] < s) syn.set(i, [i, s, inc]); }
    else if (!/^(Plains|Island|Swamp|Mountain|Forest|Wastes)$/.test(n) && (!outside.has(n) || outside.get(n)[1] < s)) outside.set(n, [n, s, inc]);
  }
  commanders.push({
    i: find(c.n),
    ed: e.slug ? { slug: e.slug, decks: e.decks, rank: e.rank, salt: e.salt, themes: e.themes, types: e.types, combos: (e.combos || []).filter((x) => x !== 'See More...') } : null,
    syn: [...syn.values()].sort((a, b) => b[1] - a[1]),
    out: [...outside.values()].sort((a, b) => b[1] - a[1]).slice(0, 16),
    w: w && {
      tagline: w.tagline, archetype: w.archetype, overview: w.overview,
      synergies: (w.synergies || []).filter((s) => synIdx.has(s)),
      key: (w.keyFFCards || []).map(find).filter((x) => x != null),
      outside: w.outsideSynergies || [], combos: w.combos || [], strengths: w.strengths || [],
      weaknesses: w.weaknesses || [], tips: w.tips || [], power: w.power, pairs: w.pairs || '',
    },
  });
}

const data = {
  built: new Date().toISOString().slice(0, 10),
  synergies: SYNERGIES.map((s) => ({ id: s.id, kind: s.kind, name: s.name, blurb: s.blurb, edh: s.edh, sf: SCRYFALL[s.id] || '', tribe: !!s.tribe })),
  cards: outCards, commanders, meta,
};
// Name index for Kami Deck Lab (ff-index.json): lets it tell which deck cards are FF and show commander info.
const synName = new Map(SYNERGIES.map((s) => [s.id, s.name]));
const idxCommanders = {};
for (const m of commanders) {
  const c = cards[m.i];
  idxCommanders[c.n] = {
    slug: c.n.split(' // ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 -]/g, '').trim().replace(/\s+/g, '-'),
    tagline: m.w?.tagline || '', archetype: m.w?.archetype || '',
    synergies: (m.w?.synergies || []).map((id) => synName.get(id)).filter(Boolean),
    decks: m.ed?.decks || 0, rank: m.ed?.rank || 0, power: m.w?.power || 0,
    themes: (m.ed?.themes || []).slice(0, 3).map((t) => t[0]),
    key: (m.w?.key || []).map((i) => cards[i].n),
  };
}
const ffNames = [...new Set(cards.flatMap((c) => [c.n, c.n.split(' // ')[0]]))].sort();
const ffIndex = { built: data.built, sets: [...new Set(cards.flatMap((c) => c.sets))], cards: ffNames, commanders: idxCommanders };
const json = JSON.stringify(data);
await mkdir(here('../dist/web/'), { recursive: true });
await writeFile(here('../dist/web/data.json'), json);
const ffIndexJson = JSON.stringify(ffIndex);
await writeFile(here('../dist/ff-index.json'), ffIndexJson);
const html = await readFile(here('../app/app.html'), 'utf8');
await writeFile(here('../dist/web/index.html'), html);
// Inline the data for the single-file build. `</` can't appear inside a script.
await writeFile(here('../dist/ff-commander.html'), html.replace('<script id="ffdata"></script>', `<script id="ffdata">window.FFDATA=${json.replace(/<\//g, '<\\/')}</script>`));
// Hosted build (GitHub Pages): same page plus a manifest and service worker so
// it installs to a phone home screen and works offline.
const pages = here('../dist/pages/');
await mkdir(new URL('icons/', pages), { recursive: true });
const version = createHash('sha1').update(json + html).digest('hex').slice(0, 10);
await writeFile(new URL('index.html', pages), html.replace('<meta name="theme-color"', '<link rel="manifest" href="manifest.json"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-192.png">\n<meta name="theme-color"'));
await writeFile(new URL('data.json', pages), json);
await copyFile(here('../app/manifest.json'), new URL('manifest.json', pages));
await writeFile(new URL('sw.js', pages), (await readFile(here('../app/sw.js'), 'utf8')).replace('__VERSION__', version));
for (const f of ['icon-192.png', 'icon-512.png', 'icon.svg']) await copyFile(here('../app/icons/' + f), new URL('icons/' + f, pages));
console.log(`${outCards.length} cards, ${commanders.length} commanders (${missingWriteups} without writeups), data ${(json.length / 1024).toFixed(0)} KB, ff-index ${ffNames.length} names, ${Object.keys(idxCommanders).length} commanders, ${(ffIndexJson.length / 1024).toFixed(0)} KB`);
