// Pull EDHREC's aggregated meta data for every Final Fantasy commander:
// deck counts, popular themes, average type split, and the most-played cards.
import { readFile, writeFile } from 'node:fs/promises';
const cards = JSON.parse(await readFile(new URL('../data/cards.json', import.meta.url)));
export const isCommander = (c) => {
  const front = c.t.split(' // ')[0];
  return c.leg === 'legal' && ((front.includes('Legendary') && front.includes('Creature')) || /can be your commander/.test(c.o));
};
const slug = (n) => n.split(' // ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 -]/g, '').trim().replace(/\s+/g, '-');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {};
const cmdrs = cards.filter(isCommander);
for (const c of cmdrs) {
  const s = slug(c.n);
  try {
    const res = await fetch(`https://json.edhrec.com/pages/commanders/${s}.json`, { headers: { 'User-Agent': 'ff-commander-builder/1.0' } });
    if (!res.ok) { console.log('miss', res.status, c.n); continue; }
    const d = await res.json();
    const j = d.container.json_dict;
    const lists = {};
    for (const l of j.cardlists || []) {
      lists[l.header] = l.cardviews.map((v) => [v.name, Math.round((v.synergy || 0) * 100), v.potential_decks ? Math.round((100 * v.num_decks) / v.potential_decks) : 0]);
    }
    out[c.n] = {
      slug: s,
      decks: j.card?.num_decks ?? 0,
      rank: j.card?.rank ?? null,
      salt: j.card?.salt ? +j.card.salt.toFixed(2) : null,
      themes: (d.panels?.taglinks || []).slice(0, 10).map((t) => [t.value, t.slug, t.count]),
      types: Object.fromEntries((d.panels?.piechart?.content || []).map((p) => [p.label, p.value])),
      combos: (d.panels?.combocounts || []).slice(0, 6).map((x) => x.value || x.name || x).filter((x) => typeof x === 'string'),
      lists,
    };
    process.stdout.write('.');
  } catch (e) { console.log('err', c.n, e.message); }
  await sleep(150);
}
await writeFile(new URL('../data/edhrec.json', import.meta.url), JSON.stringify(out));
console.log('\n', Object.keys(out).length, 'of', cmdrs.length);
