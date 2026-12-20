// Card lookup by code. FAB: data/fab-index.json, built from the-fab-cube's open data (tools/build-fab-index.mjs).
// MTG: Scryfall. Pokémon: TCGdex. One Piece: optcgapi. All are free and can be called from the browser.
// Each lookup returns { name, set, type, rarity, pitch, cls, talent, tp, variants: [{ label, finish, edition, special, img }] }
// or null when the code is not found.
import { FINISH, EDITION } from './shared.js';

let fabIndex = null;
async function fab(code) {
  fabIndex ??= await fetch(new URL('../data/fab-index.json', import.meta.url)).then(r => {
    if (!r.ok) throw new Error('Không tải được dữ liệu FAB (data/fab-index.json)');
    return r.json();
  });
  const e = fabIndex.cards[code.toUpperCase()]; if (!e) return null;
  const variants = e.v.map(([ed, f, img]) => ({
    label: [FINISH[f] || f, EDITION[ed]].filter(Boolean).join(' · '), finish: f === 'S' || FINISH[f] ? f : 'X', edition: ed,
    img: !img ? '' : img.startsWith('http') ? img : fabIndex.img + img,
  }));
  // Standard before foils, newest edition last, so the first choice is the plain card.
  const fo = { S: 0, R: 1, C: 2, G: 3 }, eo = { A: 0, F: 1, U: 2, N: 3 };
  variants.sort((a, b) => (fo[a.finish] ?? 9) - (fo[b.finish] ?? 9) || (eo[a.edition] ?? 9) - (eo[b.edition] ?? 9));
  return { name: e.n, set: code.slice(0, 3).toUpperCase(), type: e.t, rarity: e.r, pitch: e.p, cls: e.c, talent: e.k, tp: e.tp, variants };
}

async function json(url) {
  const r = await fetch(url);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Nguồn dữ liệu trả lỗi ${r.status}`);
  return r.json();
}

async function mtg(code) {   // DMU107, DMU-107, dmu 107
  const m = code.replace(/\s+/g, '').match(/^([A-Za-z0-9]{2,6}?)-?(\d+[a-z★]?)$/i); if (!m) return null;
  const d = await json(`https://api.scryfall.com/cards/${m[1].toLowerCase()}/${m[2]}`); if (!d) return null;
  const img = (d.image_uris || d.card_faces?.[0]?.image_uris || {}).normal || '';
  const variants = [];
  if (d.nonfoil) variants.push({ label: 'Thường', finish: 'S', img });
  if (d.foil) variants.push({ label: 'Foil', finish: 'F', img });
  if (!variants.length) variants.push({ label: 'Thường', finish: 'S', img });
  return { name: d.name, set: d.set.toUpperCase(), type: d.type_line, rarity: '', note: `${d.set_name} · ${d.rarity}`, variants };
}

async function pokemon(code) {   // sv03-223, swsh1-1; Japanese sets also exist in TCGdex
  const id = code.trim().toLowerCase();
  let d = await json(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(id)}`);
  if (!d) d = await json(`https://api.tcgdex.net/v2/ja/cards/${encodeURIComponent(code.trim())}`);
  if (!d) return null;
  return { name: d.name, set: (d.set?.id || '').toUpperCase(), type: d.category || '', rarity: '', note: [d.set?.name, d.rarity].filter(Boolean).join(' · '),
    variants: [{ label: 'Thường', finish: 'S', img: d.image ? d.image + '/high.webp' : '' }, { label: 'Holo / Foil', finish: 'F', img: d.image ? d.image + '/high.webp' : '' }] };
}

async function onepiece(code) {   // OP05-119, ST01-001, EB01-001
  const id = code.trim().toUpperCase();
  // Starter decks (ST..) and promos (P-..) have their own endpoints. A miss answers 404 without a CORS header, which the
  // browser reports as a network error, so a failed request here means "not found".
  const kind = /^ST/.test(id) ? 'decks' : /^P-/.test(id) ? 'promos' : 'sets';
  const d = await json(`https://optcgapi.com/api/${kind}/card/${encodeURIComponent(id)}/`).catch(() => null);
  const list = Array.isArray(d) ? d : d ? [d] : [];
  if (!list.length) return null;
  // card_name carries the print in brackets: "Monkey.D.Luffy (119) (Alternate Art) (Manga)", "(Wanted Poster)", "(SP) (Gold)".
  const tags = n => [...String(n).matchAll(/\(([^)]+)\)/g)].map(m => m[1]).filter(t => !/^(OP|ST|EB|PRB|P)?-?\d/.test(t));
  const first = list[0];
  return { name: String(first.card_name || '').replace(/\s*\(.*$/, ''), set: id.split('-')[0], type: first.card_type || '', rarity: '',
    note: [first.set_name, first.rarity].filter(Boolean).join(' · '),
    variants: list.map((x, i, all) => { const t = tags(x.card_name).join(' · ');
      const twin = all.filter(y => tags(y.card_name).join(' · ') === t).length > 1;   // two prints with the same tags: number them
      const label = (t || 'Thường') + (twin ? ` ${all.slice(0, i + 1).filter(y => tags(y.card_name).join(' · ') === t).length}` : '');
      return { label, finish: 'S', special: t ? label : '', img: x.card_image || '' }; }) };
}

export const LOOKUP = { FAB: fab, MTG: mtg, 'Pokémon': pokemon, 'One Piece': onepiece };
export const CODE_HINT = {
  FAB: 'Mã in ở góc dưới card, vd. WTR167, ARC159, MST131.',
  MTG: 'Mã set + số, vd. DMU107 hoặc DMU-107.',
  'Pokémon': 'Mã set + số theo TCGdex, vd. sv03-223, swsh1-1.',
  'One Piece': 'Mã in trên card, vd. OP05-119, ST01-001.',
};
export const tcgplayerURL = tp => tp ? `https://www.tcgplayer.com/product/${encodeURIComponent(tp)}` : '';
