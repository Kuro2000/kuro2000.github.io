// Shared by the sale page and the manager: labels, card art, theme, foil pointer effect, small helpers.

export const GAMES = ['FAB', 'Pokémon', 'MTG', 'One Piece'];
export const GAME_NAME = { FAB: 'Flesh and Blood', 'Pokémon': 'Pokémon', MTG: 'Magic: The Gathering', 'One Piece': 'One Piece' };
export const LANG = { EN: 'Tiếng Anh', JP: 'Tiếng Nhật', CN: 'Tiếng Trung', KR: 'Tiếng Hàn', FR: 'Tiếng Pháp', DE: 'Tiếng Đức', IT: 'Tiếng Ý', ES: 'Tiếng Tây Ban Nha' };
export const COND = { NM: 'Near Mint', LP: 'Lightly Played', MP: 'Moderately Played', HP: 'Heavily Played', DMG: 'Damaged' };
// Finish: S standard, R Rainbow Foil, C Cold Foil, G Gold Foil (FAB codes); F foil and X other special for other games.
export const FINISH = { S: 'Thường', R: 'Rainbow Foil', C: 'Cold Foil', G: 'Gold Foil', F: 'Foil', X: 'Bản đặc biệt' };
export const FINISH_SHORT = { R: 'RF', C: 'CF', G: 'GF', F: 'Foil' };
export const EDITION = { A: 'Alpha', F: '1st Edition', U: 'Unlimited', N: '' };
export const GEM = { C: 'Common', R: 'Rare', S: 'Super Rare', M: 'Majestic', L: 'Legendary', F: 'Fabled', V: 'Marvel', T: 'Token', P: 'Promo', B: 'Basic' };
export const PITCH = { 1: 'Đỏ', 2: 'Vàng', 3: 'Xanh' };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const vnd = n => (Number(n) || 0).toLocaleString('vi-VN') + ' ₫';
export const fold = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();

// The label shown on a card tile: "RF", "CF" for FAB foils, otherwise the special-print text (SIR, Alt art...).
export const finishTag = c => c.special || FINISH_SHORT[c.finish] || '';
export const finishName = c => [FINISH[c.finish] || '', c.special || ''].filter(x => x && x !== 'Thường').join(' · ') || 'Thường';

// Card art: the image link, a foil sheen for Rainbow (and other) foils, a cold sheen for Cold Foil.
export function artHTML(c, { big = false, lazy = true } = {}) {
  const sheen = c.finish === 'C' ? 'is-cold' : (c.finish && c.finish !== 'S') ? 'is-foil' : '';
  const img = c.img ? `<img src="${esc(c.img)}" alt="${esc(c.name)}" ${lazy ? 'loading="lazy"' : ''} decoding="async" onerror="this.remove()">` : '';
  return `<div class="art ${sheen ? sheen + ' foilcard' : ''}${big ? ' big' : ''}">${esc(c.name)}${img}${sheen ? '<div class="shine"></div>' : ''}</div>`;
}

// Theme: ?theme=light|dark wins, else the visitor's system setting.
export function applyTheme() {
  const q = new URLSearchParams(location.search).get('theme');
  const light = q ? q === 'light' : matchMedia('(prefers-color-scheme: light)').matches;
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
}

// Foil cards follow the pointer: the sheen moves and the card tilts a little. Off when reduced motion is on.
export function foilPointer() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', e => {
    const art = e.target.closest?.('.foilcard'); if (!art || e.pointerType === 'touch') return;
    const r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    art.classList.add('live');
    art.style.setProperty('--px', (x * 100) + '%'); art.style.setProperty('--py', (y * 100) + '%');
    art.style.transform = `perspective(700px) rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg)`;
  });
  document.addEventListener('pointerout', e => {
    const art = e.target.closest?.('.foilcard');
    if (art && !art.contains(e.relatedTarget)) { art.classList.remove('live'); art.style.transform = ''; }
  });
}

export const ICON = {
  search: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  x: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  sliders: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  chat: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  chevron: '<svg class="icon" style="width:16px" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  plus: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  copy: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
};

export const crestSVG = letter => `<svg class="crest" viewBox="0 0 38 42" aria-hidden="true"><path d="M19 1 36 7v13c0 10-7 17-17 21C9 37 2 30 2 20V7z" fill="var(--accent)" stroke="#0b0604" stroke-width="1.5"/><path d="M19 5 32 9.6V20c0 8-5.4 13.6-13 16.9C11.4 33.6 6 28 6 20V9.6z" fill="none" stroke="#0b0604" stroke-opacity=".45"/><text x="19" y="27" text-anchor="middle" font-family="Alegreya SC, serif" font-weight="900" font-size="18" fill="var(--on-accent)">${esc(letter)}</text></svg>`;
