// Fetch every card printed in a Final Fantasy product (FIN, FIC, FCA, promos)
// from Scryfall and collapse printings into one record per card.
import { writeFile } from 'node:fs/promises';
const SETS = ['fin', 'fic', 'fca', 'pfin', 'rfin', 'afic'];
const UA = { 'User-Agent': 'ff-commander-builder/1.0', Accept: 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function all(q) {
  let url = `https://api.scryfall.com/cards/search?unique=prints&order=set&q=${encodeURIComponent(q)}`;
  const out = [];
  while (url) {
    const res = await fetch(url, { headers: UA });
    const j = await res.json();
    if (j.object === 'error') throw new Error(j.details);
    out.push(...j.data);
    url = j.has_more ? j.next_page : null;
    await sleep(120);
  }
  return out;
}

const prints = await all(`(${SETS.map((s) => 'e:' + s).join(' OR ')}) game:paper`);
const byOracle = new Map();
for (const p of prints) {
  if (p.layout === 'token' || p.layout === 'art_series' || p.layout === 'emblem') continue;
  const id = p.oracle_id || p.card_faces?.[0]?.oracle_id;
  let c = byOracle.get(id);
  const faces = p.card_faces || [p];
  const img = p.image_uris || p.card_faces?.[0]?.image_uris || {};
  if (!c) {
    c = {
      id,
      n: p.name,
      mc: p.mana_cost ?? faces.map((f) => f.mana_cost).filter(Boolean).join(' // '),
      cmc: p.cmc,
      t: p.type_line,
      o: faces.map((f) => f.oracle_text || '').join('\n//\n'),
      pt: p.power != null ? `${p.power}/${p.toughness}` : faces[0].power != null ? `${faces[0].power}/${faces[0].toughness}` : '',
      ci: p.color_identity.join(''),
      r: p.rarity[0],
      kw: p.keywords,
      leg: p.legalities.commander,
      gc: !!p.game_changer,
      rank: p.edhrec_rank ?? null,
      usd: null,
      sets: [],
      img: img.normal || '',
      sm: img.small || '',
      ff: false, // first printed in a Final Fantasy product
      layout: p.layout,
    };
    byOracle.set(id, c);
  }
  if (!c.sets.includes(p.set)) c.sets.push(p.set);
  const usd = parseFloat(p.prices.usd || p.prices.usd_foil || '');
  if (!isNaN(usd) && (c.usd == null || usd < c.usd)) c.usd = usd;
  if (!p.reprint) c.ff = true;
  if (p.set === 'fin' && img.normal) { c.img = img.normal; c.sm = img.small; }
}
const cards = [...byOracle.values()].sort((a, b) => a.n.localeCompare(b.n));
await writeFile(new URL('../data/cards.json', import.meta.url), JSON.stringify(cards));
console.log(prints.length, 'prints ->', cards.length, 'cards;', cards.filter((c) => c.ff).length, 'new FF cards');
