// Sale page: reads for-sale.json (written by the manager's Publish), then search, filters, sort and card detail.
import { GAME_NAME, LANG, COND, FINISH, EDITION, GEM, PITCH, esc, vnd, fold, finishTag, finishName, artHTML,
  applyTheme, foilPointer, ICON, crestSVG } from './shared.js';

applyTheme(); foilPointer();
const $ = id => document.getElementById(id);
searchIcon.outerHTML = ICON.search; clearQ.innerHTML = ICON.x; closeF.innerHTML = ICON.x; sortIcon.outerHTML = ICON.chevron;
openF.insertAdjacentHTML('afterbegin', ICON.sliders);

let SHOP = {}, CARDS = [];
const GROUPS = [   // key, title, value of a card, label of a value; a group shows only when its cards have values
  ['game', 'Game', c => c.game, v => v],
  ['lang', 'Ngôn ngữ', c => c.lang, v => `${v} · ${LANG[v] || v}`],
  ['cls', 'Class (FAB)', c => c.game === 'FAB' ? c.cls : '', v => v],
  ['pitch', 'Pitch (FAB)', c => c.game === 'FAB' ? c.pitch : '', v => PITCH[v] || v],
  ['gem', 'Độ hiếm (FAB)', c => c.game === 'FAB' ? c.rarity : '', v => GEM[v] || v],
  ['fin', 'Bản', c => finishName(c), v => v],
  ['cond', 'Tình trạng', c => c.cond, v => v],
];
const ORDER = { pitch: ['1', '2', '3'], gem: ['V', 'F', 'L', 'M', 'S', 'R', 'C', 'T', 'P', 'B'], cond: Object.keys(COND), lang: Object.keys(LANG), game: Object.keys(GAME_NAME) };
const state = { q: '', sort: 'new', f: Object.fromEntries(GROUPS.map(g => [g[0], new Set()])) };

// Plain words search every field, so "snatch", "wtr167", "jp", "nm", "rf", "ninja" all work; every word must match.
const hay = c => c._hay ??= fold([c.name, c.game, c.set, c.code, c.cond, c.lang, LANG[c.lang], finishTag(c), finishName(c),
  GEM[c.rarity], c.cls, c.talent, c.pitch ? 'pitch' + c.pitch : '', EDITION[c.edition]].join(' '));
function match(c, skip) {
  const words = fold(state.q).split(/\s+/).filter(Boolean);
  if (!words.every(w => hay(c).includes(w))) return false;
  return GROUPS.every(([k, , get]) => k === skip || !state.f[k].size || state.f[k].has(String(get(c) ?? '')));
}
function values(k, get) {
  const v = [...new Set(CARDS.map(c => String(get(c) ?? '')).filter(Boolean))];
  const o = ORDER[k];
  return o ? v.sort((a, b) => (o.indexOf(a) + 1 || 99) - (o.indexOf(b) + 1 || 99)) : v.sort();
}
const SORTS = {
  new: (a, b) => String(b.added || '').localeCompare(String(a.added || '')),
  low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

function panelHTML() {
  return GROUPS.map(([k, title, get, label]) => {
    const vals = values(k, get); if (vals.length < 2 && !state.f[k].size) return '';
    const opts = vals.map(v => {
      const n = CARDS.filter(c => String(get(c) ?? '') === v && match(c, k)).length, on = state.f[k].has(v);
      const mark = k === 'pitch' ? `<i class="pdot" style="background:var(--pitch-${esc(v)})"></i>` : k === 'gem' ? `<span class="gem ${esc(v)}">${esc(v)}</span>` : '';
      return `<button class="chip opt${on ? ' on' : ''}" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}>${mark}${esc(label(v))}<span class="count num">${n}</span></button>`;
    }).join('');
    return `<div class="fgroup"><h4>${title}</h4><div class="chips">${opts}</div></div>`;
  }).join('');
}

function tileHTML(c) {
  const tag = finishTag(c), tagCls = c.finish === 'R' ? 'rf' : c.finish === 'C' ? 'cf' : 'foil';
  return `<button class="tile" data-card="${esc(c.id)}" aria-label="${esc(c.name)}, ${vnd(c.price)}">
    <div class="stage">${artHTML(c)}
      <div class="badges">${c.game === 'FAB' && c.rarity ? `<span class="gem ${esc(c.rarity)}" title="${esc(GEM[c.rarity] || '')}">${esc(c.rarity)}</span>` : '<span></span>'}${tag ? `<span class="tag ${tagCls}">${esc(tag)}</span>` : ''}</div>
      <div class="pitch">${c.game === 'FAB' && c.pitch ? `<i class="p${esc(c.pitch)}"></i>` : ''}</div>
    </div>
    <div class="label"><h3>${esc(c.name)}</h3><div class="meta">${esc(c.game)} · ${esc(c.code || c.set)} · ${esc(c.cond)} · <b>${esc(c.lang)}</b></div>
      <div class="foot"><span class="price num">${vnd(c.price)}</span><span class="left num">còn ${c.qty}</span></div></div>
  </button>`;
}

function render() {
  const list = CARDS.filter(c => match(c)).sort(SORTS[state.sort]);
  const active = GROUPS.flatMap(([k, , , label]) => [...state.f[k]].map(v => ({ k, v, t: label(v) })));
  searchBox.classList.toggle('has', !!state.q);
  fcount.textContent = active.length; fcount.hidden = !active.length;
  const x = ICON.x.replace('class="icon"', 'class="icon" style="width:16px;height:16px"');
  tokens.innerHTML = (state.q ? `<button class="token" data-clear-q>“${esc(state.q)}”${x}</button>` : '')
    + active.map(a => `<button class="token" data-k="${a.k}" data-v="${esc(a.v)}" aria-label="Bỏ lọc ${esc(a.t)}">${esc(a.t)}${x}</button>`).join('')
    + (active.length + (state.q ? 1 : 0) > 1 ? '<button class="token clearall" data-all>Xoá hết</button>' : '');
  result.innerHTML = `Hiện <b>${list.length}</b> / ${CARDS.length} card`;
  const g = state.f.game, games = values('game', c => c.game);
  gameChips.innerHTML = games.length < 2 ? '' : `<button class="chip${g.size ? '' : ' on'}" data-game="">Tất cả<span class="count num">${CARDS.length}</span></button>` +
    games.map(v => `<button class="chip${g.has(v) ? ' on' : ''}" data-game="${esc(v)}">${esc(v)}<span class="count num">${CARDS.filter(c => c.game === v).length}</span></button>`).join('');
  side.innerHTML = sheetBody.innerHTML = panelHTML();
  applyF.textContent = `Xem ${list.length} card`;
  grid.innerHTML = !CARDS.length ? '<div class="state"><b>Shop chưa đăng card nào</b>Quay lại sau nhé, hoặc nhắn shop để hỏi card bạn cần.</div>'
    : list.length ? list.map(tileHTML).join('')
    : `<div class="state"><b>Không có card khớp</b>Thử bớt một bộ lọc hoặc đổi chữ tìm.<button class="btn" data-all>Xoá lọc</button></div>`;
  saveURL();
}

// The address keeps the search, so a link shows the same cards (like Fabrary). #card=<id> opens one card.
function saveURL() {
  const u = new URLSearchParams(location.search);
  ['q', ...GROUPS.map(g => g[0]), 'sort'].forEach(k => u.delete(k));
  if (state.q) u.set('q', state.q);
  GROUPS.forEach(([k]) => state.f[k].size && u.set(k, [...state.f[k]].join(',')));
  if (state.sort !== 'new') u.set('sort', state.sort);
  const s = u.toString();
  history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
}
function readURL() {
  const u = new URLSearchParams(location.search);
  state.q = u.get('q') || ''; q.value = state.q;
  state.sort = SORTS[u.get('sort')] ? u.get('sort') : 'new'; sort.value = state.sort;
  GROUPS.forEach(([k]) => (u.get(k) || '').split(',').filter(Boolean).forEach(v => state.f[k].add(v)));
}

// ---- dialogs (filter sheet on phones, card detail everywhere)
let lastFocus = null;
function openDialog(el) { lastFocus = document.activeElement; scrim.hidden = false; el.hidden = false; document.body.style.overflow = 'hidden'; el.querySelector('button')?.focus(); }
function closeDialogs() {
  if (detail.hidden && fsheet.hidden) return;
  detail.hidden = fsheet.hidden = scrim.hidden = true; document.body.style.overflow = '';
  if (location.hash.startsWith('#card=')) history.replaceState(null, '', location.pathname + location.search);
  lastFocus?.focus?.();
}

const message = c => `Chào shop, mình muốn mua: ${c.name} (${[c.code, finishName(c), c.cond, c.lang].filter(Boolean).join(', ')}) - ${vnd(c.price)}`;
function chatLink(kind, c) {
  const url = SHOP[kind]; if (!url) return '';
  return kind === 'messenger' && c ? url + (url.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent(message(c)) : url;
}
function showCard(id) {
  const c = CARDS.find(x => x.id === id); if (!c) return;
  const spec = [['game', GAME_NAME[c.game] || c.game], ['set · số', [c.set, c.code].filter(Boolean).join(' · ')],
    ['tình trạng', COND[c.cond] || c.cond], ['ngôn ngữ', [LANG[c.lang] || c.lang, EDITION[c.edition]].filter(Boolean).join(' · ')]];
  if (c.cls) spec.push(['class', [c.cls, c.talent].filter(Boolean).join(' · ')]);
  if (c.game === 'FAB' && c.pitch) spec.push(['pitch', `${c.pitch} · ${PITCH[c.pitch] || ''}`]);
  const msgr = chatLink('messenger', c), zalo = chatLink('zalo', c);
  detail.innerHTML = `<div class="stage"><div class="grab"></div>
      <button class="icon-btn close" data-close aria-label="Đóng">${ICON.x}</button>
      ${artHTML(c, { big: true, lazy: false })}
      <div class="pitch">${c.game === 'FAB' && c.pitch ? `<i class="p${esc(c.pitch)}"></i>` : ''}</div></div>
    <div class="info"><h2 id="dName">${esc(c.name)}</h2>
      <div class="tags">${c.game === 'FAB' && c.rarity ? `<span class="gem ${esc(c.rarity)}">${esc(c.rarity)}</span><span class="tag dim">${esc(GEM[c.rarity] || c.rarity)}</span>` : ''}${c.finish && c.finish !== 'S' ? `<span class="tag ${c.finish === 'C' ? 'cf' : 'rf'}">${esc(FINISH[c.finish])}</span>` : ''}${c.special ? `<span class="tag foil">${esc(c.special)}</span>` : ''}</div>
      <dl class="spec">${spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${c.note ? `<p class="hint" style="text-align:left;margin:0 0 14px">${esc(c.note)}</p>` : ''}
      <div class="pricebig"><b class="num">${vnd(c.price)}</b><span class="num">còn ${c.qty} bản</span></div>
      <div class="actions">
        ${msgr ? `<a class="btn primary" href="${esc(msgr)}" target="_blank" rel="noopener" data-copy="${esc(c.id)}">Messenger</a>` : ''}
        ${zalo ? `<a class="btn" href="${esc(zalo)}" target="_blank" rel="noopener" data-copy="${esc(c.id)}">Zalo</a>` : ''}
        <button class="btn${msgr || zalo ? ' wide' : ' primary wide'}" data-copy="${esc(c.id)}">${ICON.copy}Chép tin nhắn mua</button>
      </div>
      <p class="hint">Bấm nút nào cũng chép sẵn tin nhắn có tên card; dán vào khung chat là xong.${c.game === 'FAB' ? ` <a href="https://fabrary.net/cards?query=${encodeURIComponent(c.name)}" target="_blank" rel="noopener">Xem card trên Fabrary ↗</a>` : ''}</p>
    </div>`;
  history.replaceState(null, '', location.pathname + location.search + '#card=' + encodeURIComponent(id));
  openDialog(detail);
}
let toastTimer;
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 2600); }
async function copyMessage(id) {
  const c = CARDS.find(x => x.id === id); if (!c) return;
  try { await navigator.clipboard.writeText(message(c)); toast('Đã chép tin nhắn, dán vào khung chat nhé'); }
  catch { toast('Không chép được; hãy ghi tên card khi nhắn'); }
}

// ---- events
document.addEventListener('click', e => {
  const b = e.target.closest('button, a'); if (!b) return;
  const d = b.dataset;
  if (d.copy) { copyMessage(d.copy); if (b.tagName === 'A') return; return; }
  if (d.card) return showCard(d.card);
  if (d.close !== undefined) return closeDialogs();
  if (d.k && d.v !== undefined) { const s = state.f[d.k]; s.has(d.v) ? s.delete(d.v) : s.add(d.v); }
  else if (d.game !== undefined) { state.f.game.clear(); if (d.game) state.f.game.add(d.game); }
  else if (d.clearQ !== undefined || b.id === 'clearQ') { state.q = ''; q.value = ''; q.focus(); }
  else if (d.all !== undefined || b.id === 'resetF') { state.q = ''; q.value = ''; GROUPS.forEach(([k]) => state.f[k].clear()); }
  else if (b.id === 'openF') return openDialog(fsheet);
  else if (b.id === 'closeF' || b.id === 'applyF') return closeDialogs();
  else return;
  render();
});
scrim.addEventListener('click', closeDialogs);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialogs(); });
q.addEventListener('input', () => { state.q = q.value.trim(); render(); });
sort.addEventListener('change', () => { state.sort = sort.value; render(); });

// ---- load
function setShop(shop, updated, count) {
  SHOP = shop || {};
  const name = SHOP.name || 'Card đang bán';
  document.title = SHOP.name ? `${name} · Card đang bán` : name;
  shopName.textContent = name;
  if (SHOP.tagline) shopTag.textContent = SHOP.tagline;
  crest.outerHTML = crestSVG(SHOP.letter || name.trim()[0] || 'C');
  const when = updated ? new Date(updated).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
  heroLine.textContent = [`${count} card`, when && `cập nhật ${when}`, SHOP.payment].filter(Boolean).join(' · ');
  if (SHOP.payment) payLine.textContent = SHOP.payment;
  const chat = SHOP.messenger || SHOP.zalo;
  if (chat) {
    chatTop.href = chat; chatTop.hidden = false; chatTop.innerHTML = ICON.chat; chatTop.target = '_blank'; chatTop.rel = 'noopener';
    chatBar.href = chat; chatBar.target = '_blank'; chatBar.rel = 'noopener'; buybar.hidden = false;
  }
  siteFoot.innerHTML = [SHOP.note && esc(SHOP.note), 'Ảnh card thuộc về nhà phát hành; ảnh lấy từ the-fab-cube, Scryfall, TCGdex, optcgapi.'].filter(Boolean).join('<br>');
}
async function load() {
  grid.innerHTML = '<div class="state">Đang tải danh sách card…</div>';
  try {
    // ?demo shows the sample list, to try the page before anything is published
    const src = new URLSearchParams(location.search).has('demo') ? 'data/sample-for-sale.json' : 'for-sale.json';
    const r = await fetch(src + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    CARDS = (data.cards || []).filter(c => c.qty > 0);
    setShop(data.shop, data.updated, CARDS.length);
    readURL(); render();
    const m = location.hash.match(/^#card=(.+)$/); if (m) showCard(decodeURIComponent(m[1]));
  } catch (err) {
    heroLine.textContent = '';
    grid.innerHTML = `<div class="state"><b>Chưa tải được danh sách</b>Kiểm tra mạng rồi tải lại trang. (${esc(err.message)})<button class="btn" onclick="location.reload()">Tải lại</button></div>`;
  }
}
load();
