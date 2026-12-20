// Builds the Flesh and Blood lookup files the manager reads when you type a card code:
//   tcg/data/fab-index.json  code -> name, pitch, rarity, type line, class, talent, TCGplayer id, printings
// Source: the open card data of the-fab-cube (github.com/the-fab-cube/flesh-and-blood-cards), the same data
// Fabrary's card package is built from. Images are English only (the translated folders hold a handful of cards), so a
// Japanese, Chinese or French card shows the English image unless you paste a link to your own photo.
// Run from the repo root when a new set comes out:  node tcg/tools/build-fab-index.mjs
import { writeFile } from 'node:fs/promises';

const BASE = 'https://raw.githubusercontent.com/the-fab-cube/flesh-and-blood-cards/develop/json/';
const IMG = 'https://legendstory-production-s3-public.s3.amazonaws.com/media/cards/large/';
const CLASSES = new Set(['Adjudicator', 'Assassin', 'Bard', 'Brute', 'Guardian', 'Illusionist', 'Mechanologist', 'Merchant',
  'Necromancer', 'Ninja', 'Pirate', 'Ranger', 'Runeblade', 'Shapeshifter', 'Thief', 'Warrior', 'Wizard', 'Generic']);
const TALENTS = new Set(['Chaos', 'Draconic', 'Earth', 'Elemental', 'Ice', 'Light', 'Lightning', 'Mystic', 'Revered', 'Reviled', 'Royal', 'Shadow']);
const today = new Date().toISOString().slice(0, 10);

async function load(lang) {
  const res = await fetch(BASE + lang + '/card.json');
  if (!res.ok) throw new Error(`Could not download the card data: HTTP ${res.status}`);
  return res.json();
}
const out = name => new URL('../data/' + name, import.meta.url);

const cards = {};
for (const c of await load('english')) {
  const types = c.types || [];
  for (const p of c.printings) {
    const e = cards[p.id] ??= {
      n: c.name, p: c.pitch || '', r: p.rarity, t: c.type_text || '',
      c: types.find(t => CLASSES.has(t)) || '', k: types.filter(t => TALENTS.has(t)).join(' '),
      tp: p.tcgplayer_product_id || '', v: [],
    };
    const img = (p.image_url || '').startsWith(IMG) ? p.image_url.slice(IMG.length) : (p.image_url || '');
    if (!e.v.some(([ed, f]) => ed === p.edition && f === p.foiling)) e.v.push([p.edition, p.foiling, img]);
  }
}
await writeFile(out('fab-index.json'), JSON.stringify({ source: 'the-fab-cube/flesh-and-blood-cards', built: today, img: IMG, cards }));
console.log(`fab-index.json: ${Object.keys(cards).length} codes`);

