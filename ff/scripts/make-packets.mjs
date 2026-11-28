// Build compact research packets (one per batch of commanders) for the
// writeup agents: rules text plus EDHREC's meta, split into FF-pool and
// outside-the-set cards.
import { readFile, writeFile } from 'node:fs/promises';
import { SYNERGIES } from './synergies.mjs';
const cards = JSON.parse(await readFile(new URL('../data/cards.json', import.meta.url)));
const ed = JSON.parse(await readFile(new URL('../data/edhrec.json', import.meta.url)));
const pool = new Set(cards.map((c) => c.n));
const poolFront = new Map(cards.map((c) => [c.n.split(' // ')[0], c.n]));
const isCommander = (c) => { const f = c.t.split(' // ')[0]; return c.leg === 'legal' && ((f.includes('Legendary') && f.includes('Creature')) || /can be your commander/.test(c.o)); };
const cmdrs = cards.filter(isCommander);
const packets = cmdrs.map((c) => {
  const e = ed[c.n] || {};
  const seen = new Map();
  for (const [h, l] of Object.entries(e.lists || {})) for (const [n, syn, inc] of l) {
    if (!seen.has(n) || seen.get(n).syn < syn) seen.set(n, { n, syn, inc, h });
  }
  const all = [...seen.values()];
  const inPool = (n) => pool.has(n) || poolFront.has(n.split(' // ')[0]);
  const ff = all.filter((x) => inPool(x.n)).sort((a, b) => b.syn - a.syn).slice(0, 25).map((x) => `${x.n} (syn ${x.syn}%, in ${x.inc}%)`);
  const out = all.filter((x) => !inPool(x.n) && !/^(Plains|Island|Swamp|Mountain|Forest)$/.test(x.n)).sort((a, b) => b.syn - a.syn).slice(0, 20).map((x) => `${x.n} (syn ${x.syn}%, in ${x.inc}%)`);
  return { name: c.n, ci: c.ci || 'C', cost: c.mc, type: c.t, pt: c.pt, text: c.o, sets: c.sets,
    edhrec: { decks: e.decks, rank: e.rank, themes: (e.themes || []).map((t) => `${t[0]} (${t[2]})`), combos: e.combos },
    ffCardsEdhrecLikes: ff, outsideCardsEdhrecLikes: out };
});
const N = 6, size = Math.ceil(packets.length / N);
for (let i = 0; i < N; i++) await writeFile(new URL(`../research/packets/batch${i + 1}.json`, import.meta.url), JSON.stringify(packets.slice(i * size, (i + 1) * size), null, 1));
await writeFile(new URL('../research/packets/synergy-ids.txt', import.meta.url), SYNERGIES.map((s) => `${s.id} — ${s.name}${s.kind === 'role' ? ' (role)' : ''}`).join('\n'));
console.log(packets.length, 'packets in', N, 'batches of', size);
