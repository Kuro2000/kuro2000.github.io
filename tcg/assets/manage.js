// Manager: the whole collection lives in collection.json (private repo); "Đăng bán" writes only the cards for sale
// to tcg/for-sale.json (Pages repo). Every change is kept as a local draft in this browser until it is saved.
import { GAMES, LANG, COND, FINISH, EDITION, GEM, PITCH, esc, vnd, fold, finishName, artHTML, applyTheme, ICON, crestSVG } from './shared.js';
import { LOOKUP, CODE_HINT, tcgplayerURL } from './lookup.js';
import { loadSettings, saveSettings, connected, readJSON, writeJSON, check } from './github.js';

applyTheme();
const $ = id => document.getElementById(id);
crest.outerHTML = crestSVG('K'); searchIcon.outerHTML = ICON.search; addBtn.innerHTML = ICON.plus + 'Thêm card';
document.querySelectorAll('[data-close]').forEach(b => { if (b.classList.contains('icon-btn')) b.innerHTML = ICON.x; });

const DRAFT_KEY = 'tcg.draft';
const EMPTY = () => ({ version: 1, updated: '', shop: { name: '', tagline: '', messenger: '', zalo: '', payment: 'Chuyển khoản VietQR', note: '' }, cards: [] });
let S = loadSettings();
let db = EMPTY();          // the collection being edited
let sha = null;            // sha of collection.json on GitHub when it was read
let changes = 0;           // edits since the last save
const view = { q: '', sale: 'all', game: '' };

// ---------- draft and status
function keepDraft() { localStorage.setItem(DRAFT_KEY, JSON.stringify({ db, sha, changes, at: Date.now() })); }
function touch(n = 1) { changes += n; keepDraft(); render(); }
function status() {
  unsaved.hidden = !changes; unsaved.querySelector('span').textContent = `${changes} thay đổi chưa lưu`;
  const on = connected(S);
  connLine.innerHTML = `<i class="dot ${on ? 'ok' : 'off'}"></i>${on ? `GitHub: ${esc(S.owner)}/${esc(S.dataRepo)}` : 'Chưa kết nối GitHub (bản nháp trong trình duyệt)'}`;
  savedLine.textContent = db.updated ? `Lưu lần cuối ${new Date(db.updated).toLocaleString('vi-VN')}` : '';
  saveBtn.disabled = on && !changes;
}
let toastTimer;
function toast(msg, err = false) {
  const t = $('toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, err ? 7000 : 3200);
}
function notice(html, kind = '') { notices.innerHTML = html ? `<div class="notice ${kind}">${html}</div>` : ''; }

// ---------- table
const forSale = c => c.sale?.on && c.sale.qty > 0 && c.qty > 0;
function shownCards() {
  const words = fold(view.q).split(/\s+/).filter(Boolean);
  return db.cards.filter(c => (!view.game || c.game === view.game)
    && (view.sale === 'all' || (view.sale === 'on') === forSale(c))
    && words.every(w => fold([c.name, c.code, c.set, c.lang, c.cond, finishName(c), c.cls, c.note].join(' ')).includes(w)))
    .sort((a, b) => (b.added || '').localeCompare(a.added || ''));
}
function render() {
  status();
  const all = db.cards, sale = all.filter(forSale);
  navCount.textContent = all.length;
  stats.innerHTML = [
    ['card trong kho', all.reduce((n, c) => n + (c.qty || 0), 0), `${all.length} mẫu khác nhau`],
    ['đang bán', sale.reduce((n, c) => n + Math.min(c.sale.qty, c.qty), 0), `${sale.length} mẫu`],
    ['giá trị đang bán', vnd(sale.reduce((n, c) => n + c.sale.price * Math.min(c.sale.qty, c.qty), 0)), 'theo giá bạn đặt', true],
    ['game', new Set(all.map(c => c.game)).size, [...new Set(all.map(c => c.game))].join(' · ') || 'chưa có'],
  ].map(([k, v, s, gold]) => `<div class="stat"><span>${k}</span><b class="num${gold ? ' gold' : ''}">${v}</b><small>${esc(s)}</small></div>`).join('');
  segSale.innerHTML = [['all', 'Tất cả'], ['on', 'Đang bán'], ['off', 'Chưa bán']].map(([k, t]) => `<button class="${view.sale === k ? 'on' : ''}" data-sale="${k}">${t}</button>`).join('');
  segGame.innerHTML = ['', ...GAMES].map(g => `<button class="${view.game === g ? 'on' : ''}" data-game="${esc(g)}">${g || 'Mọi game'}</button>`).join('');
  const list = shownCards();
  shown.textContent = `${list.length} / ${all.length} mẫu`;
  rows.innerHTML = list.map(c => `<tr data-edit="${esc(c.id)}">
    <td><div class="namecell">${artHTML(c)}<div><b>${esc(c.name)}</b><div class="sub">
      ${c.game === 'FAB' && c.rarity ? `<span class="gem ${esc(c.rarity)}">${esc(c.rarity)}</span>` : ''}
      ${c.game === 'FAB' && c.pitch ? `<span class="pitch"><i class="p${esc(c.pitch)}"></i></span>` : ''}
      <small>${esc([c.code || c.set, finishName(c) !== 'Thường' ? finishName(c) : '', EDITION[c.edition]].filter(Boolean).join(' · '))}</small></div></div></div></td>
    <td>${esc(c.game)}</td><td>${esc(c.lang)}</td><td><span class="cond">${esc(c.cond)}</span></td>
    <td><span class="qty"><button data-qty="-1" data-id="${esc(c.id)}" aria-label="Bớt một" ${c.qty <= 0 ? 'disabled' : ''}>−</button><span class="num">${c.qty}</span><button data-qty="1" data-id="${esc(c.id)}" aria-label="Thêm một">+</button></span></td>
    <td class="r">${c.sale?.price ? `<span class="price num">${vnd(c.sale.price)}</span>` : '<span class="muted">—</span>'}</td>
    <td><button class="switch" role="switch" aria-checked="${forSale(c)}" aria-label="Bán ${esc(c.name)}" data-sell="${esc(c.id)}"></button></td></tr>`).join('');
  empty.hidden = !!list.length;
  empty.innerHTML = all.length ? '<b>Không có card khớp</b>Đổi chữ tìm hoặc bộ lọc.'
    : `<b>Kho đang trống</b>Bấm “Thêm card”, chọn game, gõ mã in trên card (vd. WTR167) là có ảnh và tên.<button class="btn primary" data-open-add>${ICON.plus}Thêm card đầu tiên</button>`;
}

// ---------- card drawer (add and edit)
let editing = null;        // the card being edited (a copy), or a new one
let found = null;          // the lookup result shown in the drawer
let lastFocus = null;
function openDrawer(el) { lastFocus = document.activeElement; scrim.hidden = false; el.hidden = false; el.querySelector('input,button')?.focus(); }
function closeDrawers() {
  cardDrawer.hidden = setDrawer.hidden = scrim.hidden = true;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  lastFocus?.focus?.();
}
const blank = game => ({ id: '', game, code: '', name: '', set: '', finish: 'S', special: '', edition: '', rarity: '', pitch: '', cls: '', talent: '', tp: '',
  lang: game === 'FAB' ? 'EN' : 'EN', cond: 'NM', qty: 1, img: '', note: '', sale: { on: false, qty: 1, price: 0 } });

function openCard(id) {
  const c = db.cards.find(x => x.id === id);
  editing = c ? structuredClone(c) : blank(localStorage.getItem('tcg.lastGame') || 'FAB');
  found = null;
  cdTitle.textContent = c ? 'Sửa card' : 'Thêm card';
  okBtn.textContent = c ? 'Lưu thay đổi' : 'Thêm vào kho';
  delBtn.hidden = !c;
  drawCard();
  history.replaceState(null, '', location.pathname + location.search + (c ? '#edit=' + encodeURIComponent(id) : '#add'));
  openDrawer(cardDrawer);
  if (!c) cardForm.querySelector('#fCode')?.focus();
}
const opt = (obj, v) => Object.entries(obj).map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(k === t ? k : `${k} · ${t}`)}</option>`).join('');
function drawCard() {
  const c = editing;
  cardForm.innerHTML = `
    <div class="field"><span class="lbl">Game</span><div class="seg4">${GAMES.map(g => `<button type="button" data-g="${esc(g)}" class="${c.game === g ? 'on' : ''}">${esc(g)}</button>`).join('')}</div></div>
    <div class="field"><label for="fCode">Mã card</label>
      <div class="codebox"><input id="fCode" value="${esc(c.code)}" placeholder="${c.game === 'FAB' ? 'WTR167' : c.game === 'MTG' ? 'DMU107' : c.game === 'Pokémon' ? 'sv03-223' : 'OP05-119'}" enterkeyhint="search"><button class="btn primary" type="button" id="lookBtn">${ICON.search}Tra</button></div>
      <span class="help">${esc(CODE_HINT[c.game])} Tra mã sẽ điền tên, ảnh và các bản in.</span></div>
    <div id="foundBox"></div>
    <div class="two">
      <div class="field"><label for="fName">Tên card</label><input id="fName" value="${esc(c.name)}" required></div>
      <div class="field"><label for="fSet">Set</label><input id="fSet" value="${esc(c.set)}"></div>
    </div>
    <div class="three">
      <div class="field"><label for="fLang">Ngôn ngữ</label><select id="fLang">${opt(Object.fromEntries(Object.keys(LANG).map(k => [k, LANG[k]])), c.lang)}</select></div>
      <div class="field"><label for="fCond">Tình trạng</label><select id="fCond">${opt(Object.fromEntries(Object.keys(COND).map(k => [k, k])), c.cond)}</select></div>
      <div class="field"><label for="fQty">Số lượng có</label><input id="fQty" type="number" min="0" inputmode="numeric" value="${c.qty}"></div>
    </div>
    <div class="two">
      <div class="field"><label for="fFinish">Bản</label><select id="fFinish">${Object.entries(FINISH).map(([k, t]) => `<option value="${k}"${k === c.finish ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <div class="field"><label for="fSpecial">Ghi chú bản in</label><input id="fSpecial" value="${esc(c.special)}" placeholder="vd. Extended Art, Alt art, SIR"></div>
    </div>
    <div class="sellbox">
      <div class="head">Đăng bán card này <button type="button" class="switch" role="switch" id="fSell" aria-checked="${!!c.sale.on}" aria-label="Đăng bán card này"></button></div>
      <div class="two">
        <div class="field"><label for="fPrice">Giá bán (₫)</label><input id="fPrice" type="number" min="0" step="1000" inputmode="numeric" value="${c.sale.price || ''}" placeholder="vd. 150000"></div>
        <div class="field"><label for="fSaleQty">Số lượng bán</label><input id="fSaleQty" type="number" min="0" inputmode="numeric" value="${c.sale.qty}"></div>
      </div>
      ${c.tp ? `<span class="help"><a href="${esc(tcgplayerURL(c.tp))}" target="_blank" rel="noopener">Xem giá TCGplayer ↗</a> để tham khảo khi đặt giá.</span>` : ''}
    </div>
    <details class="more"${c.img || c.note ? ' open' : ''}><summary>Ảnh riêng và ghi chú</summary>
      <div class="field"><label for="fImg">Link ảnh</label><input id="fImg" type="url" value="${esc(c.img)}" placeholder="https://…"><span class="help">Tra mã sẽ tự điền. Card tiếng Nhật, Trung… thì dán link ảnh chụp của bạn nếu muốn.</span></div>
      <div class="field" style="margin-top:12px"><label for="fNote">Ghi chú riêng</label><textarea id="fNote" placeholder="Chỉ bạn thấy; không đăng lên trang bán.">${esc(c.note)}</textarea></div>
    </details>`;
  drawFound();
}
function drawFound() {
  const box = cardForm.querySelector('#foundBox'); if (!box) return;
  if (!found) { box.innerHTML = editing.img || editing.name ? `<div class="found">${artHTML(editing, { lazy: false })}<div><h3>${esc(editing.name || 'Card')}</h3><div class="meta">${esc([editing.game, editing.code, finishName(editing)].filter(Boolean).join(' · '))}</div></div></div>` : ''; return; }
  if (found.error) { box.innerHTML = `<p class="msg err">${esc(found.error)}</p>`; return; }
  if (found.loading) { box.innerHTML = '<p class="msg">Đang tra…</p>'; return; }
  const r = found, i = found.pick;
  box.innerHTML = `<div class="found">${artHTML(editing, { lazy: false })}<div>
    <h3>${esc(r.name)}</h3>
    <div class="meta">${r.rarity ? `<span class="gem ${esc(r.rarity)}">${esc(r.rarity)}</span>${esc(GEM[r.rarity] || '')}` : ''}${r.pitch ? ` · pitch ${esc(r.pitch)} (${esc(PITCH[r.pitch] || '')})` : ''}${r.cls ? ` · ${esc([r.cls, r.talent].filter(Boolean).join(' '))}` : ''}${r.note ? esc(r.note) : ''}</div>
    <div class="chips" role="group" aria-label="Bản in">${r.variants.map((v, k) => `<button type="button" class="chip${k === i ? ' on' : ''}" data-variant="${k}" aria-pressed="${k === i}">${esc(v.label)}</button>`).join('')}</div>
    <p class="src">${editing.game === 'FAB' ? `Dữ liệu: the-fab-cube. <a href="https://fabrary.net/cards?query=${encodeURIComponent(r.name)}" target="_blank" rel="noopener">Fabrary ↗</a>` : ''}${r.tp ? ` <a href="${esc(tcgplayerURL(r.tp))}" target="_blank" rel="noopener">TCGplayer ↗</a>` : ''}</p>
  </div></div>`;
}
function readForm() {
  const v = id => cardForm.querySelector('#' + id)?.value ?? '';
  Object.assign(editing, { code: v('fCode').trim().toUpperCase().replace(/^(SV|SWSH|SM|XY)/, m => m.toLowerCase()), name: v('fName').trim(), set: v('fSet').trim(),
    lang: v('fLang'), cond: v('fCond'), qty: Math.max(0, parseInt(v('fQty')) || 0), finish: v('fFinish'), special: v('fSpecial').trim(),
    img: v('fImg').trim(), note: v('fNote').trim() });
  if (editing.game === 'Pokémon') editing.code = v('fCode').trim();
  editing.sale = { on: cardForm.querySelector('#fSell').getAttribute('aria-checked') === 'true',
    price: Math.max(0, parseInt(v('fPrice')) || 0), qty: Math.max(0, parseInt(v('fSaleQty')) || 0) };
}
async function lookup() {
  readForm();
  const code = editing.code; if (!code) return toast('Gõ mã card trước đã', true);
  found = { loading: true }; drawFound();
  try {
    const r = await LOOKUP[editing.game](code);
    if (!r) { found = { error: `Không tìm thấy mã ${code} trong dữ liệu ${editing.game}. Kiểm tra lại mã, hoặc tự gõ tên và dán link ảnh.` }; return drawFound(); }
    Object.assign(editing, { name: r.name, set: r.set, rarity: r.rarity || '', pitch: r.pitch || '', cls: r.cls || '', talent: r.talent || '', tp: r.tp || '' });
    // keep the finish already chosen if this card has it
    const k = Math.max(0, r.variants.findIndex(x => x.finish === editing.finish && (!editing.edition || x.edition === editing.edition)));
    found = { ...r, pick: k }; pickVariant(k);
  } catch (e) { found = { error: 'Không tra được: ' + e.message }; drawFound(); }
}
function pickVariant(k) {
  const v = found.variants[k]; found.pick = k;
  Object.assign(editing, { finish: v.finish, edition: v.edition || '', img: v.img || editing.img });
  if (v.special) editing.special = v.special;
  const keep = cardForm.querySelector('#fCode') === document.activeElement;
  drawCard(); if (keep) cardForm.querySelector('#fCode').focus();
}
function saveCard() {
  readForm();
  const c = editing;
  if (!c.name) return toast('Card cần có tên. Tra mã hoặc tự gõ tên.', true);
  if (c.sale.on && !c.sale.price) return toast('Đặt giá bán trước khi bật Đăng bán', true);
  if (c.sale.qty > c.qty) c.sale.qty = c.qty;
  if (c.id) {
    db.cards[db.cards.findIndex(x => x.id === c.id)] = c;
    toast(`Đã sửa ${c.name}`);
  } else {
    // the same card (code, bản, ngôn ngữ, tình trạng) is one row: add to its count
    const same = db.cards.find(x => x.game === c.game && x.code && x.code === c.code && x.finish === c.finish && x.edition === c.edition
      && x.special === c.special && x.lang === c.lang && x.cond === c.cond);
    if (same) { same.qty += c.qty; toast(`Đã có ${c.name} cùng bản; tăng số lượng lên ${same.qty}`); }
    else { c.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); c.added = new Date().toISOString(); db.cards.push(c); toast(`Đã thêm ${c.name}`); }
    localStorage.setItem('tcg.lastGame', c.game);
  }
  closeDrawers(); touch();
}

// ---------- settings drawer
function openSettings() {
  const f = (id, label, val, extra = '', help = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" value="${esc(val)}" ${extra}>${help ? `<span class="help">${help}</span>` : ''}</div>`;
  setForm.innerHTML = `
    <p class="section-title">Shop</p>
    ${f('sName', 'Tên shop', db.shop.name, 'placeholder="vd. Kuro Card"')}
    ${f('sTag', 'Dòng giới thiệu', db.shop.tagline, 'placeholder="vd. Card FAB tiếng Nhật, giao toàn quốc"')}
    <div class="two">${f('sMsgr', 'Link Messenger', db.shop.messenger, 'type="url" placeholder="https://m.me/…"')}${f('sZalo', 'Link Zalo', db.shop.zalo, 'type="url" placeholder="https://zalo.me/…"')}</div>
    ${f('sPay', 'Cách thanh toán', db.shop.payment, 'placeholder="Chuyển khoản VietQR"')}
    ${f('sNote', 'Ghi chú cuối trang bán', db.shop.note, 'placeholder="vd. Ship COD toàn quốc, đóng toploader"')}
    <p class="section-title">GitHub</p>
    ${f('gToken', 'Token GitHub', S.token, 'type="password" autocomplete="off" spellcheck="false"', 'Fine-grained token, quyền <b>Contents: Read and write</b> trên hai repo dưới. Chỉ lưu trong trình duyệt này. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Tạo token ↗</a>')}
    <div class="two">${f('gOwner', 'Tài khoản', S.owner)}${f('gBranch', 'Nhánh', S.branch)}</div>
    <div class="two">${f('gData', 'Repo bộ sưu tập (riêng tư)', S.dataRepo)}${f('gPages', 'Repo GitHub Pages', S.pagesRepo)}</div>
    <p class="section-title">Sao lưu</p>
    <div class="tools" style="margin:0"><button class="btn small" type="button" id="exportBtn">Tải file JSON</button><button class="btn small" type="button" id="importBtn">Nạp file JSON</button>${connected(S) ? '' : '<button class="btn small" type="button" id="sampleBtn">Dùng dữ liệu mẫu</button>'}</div>
    <p class="help" id="testOut"></p>`;
  history.replaceState(null, '', location.pathname + location.search + '#settings');
  openDrawer(setDrawer);
}
function readSettings() {
  const v = id => setForm.querySelector('#' + id).value.trim();
  db.shop = { name: v('sName'), tagline: v('sTag'), messenger: v('sMsgr'), zalo: v('sZalo'), payment: v('sPay'), note: v('sNote') };
  return { ...S, token: v('gToken'), owner: v('gOwner'), branch: v('gBranch') || 'main', dataRepo: v('gData'), pagesRepo: v('gPages') };
}

// ---------- GitHub
async function loadRemote({ quiet = false } = {}) {
  if (!connected(S)) return false;
  try {
    const f = await readJSON(S, S.dataRepo, S.dataPath);
    if (f) { db = { ...EMPTY(), ...f.data, shop: { ...EMPTY().shop, ...f.data.shop } }; sha = f.sha; }
    else { sha = null; if (!quiet) toast('Chưa có collection.json trên GitHub; bấm Lưu để tạo.'); }
    changes = 0; keepDraft(); notice(''); render(); return true;
  } catch (e) { notice(`<p><b>Không đọc được bộ sưu tập trên GitHub.</b> ${esc(e.message)}</p><button class="btn small" data-open-settings>Mở cài đặt</button>`, 'err'); return false; }
}
async function save() {
  if (!connected(S)) { toast('Chưa kết nối GitHub: thay đổi chỉ nằm trong trình duyệt này. Mở Cài đặt để kết nối.'); openSettings(); return false; }
  saveBtn.disabled = true; saveBtn.textContent = 'Đang lưu…';
  try {
    db.updated = new Date().toISOString();
    try { sha = await writeJSON(S, S.dataRepo, S.dataPath, db, sha, `Cập nhật bộ sưu tập (${db.cards.length} mẫu)`); }
    catch (e) {
      if (![409, 422].includes(e.status)) throw e;
      if (!confirm('collection.json trên GitHub đã bị sửa ở nơi khác (máy khác?).\nGhi đè bằng bản trên máy này?\n\nBấm Cancel để giữ nguyên và tải lại bản trên GitHub.')) {
        await loadRemote(); toast('Đã tải bản trên GitHub; thay đổi chưa lưu ở đây bị bỏ.'); return false;
      }
      sha = (await readJSON(S, S.dataRepo, S.dataPath))?.sha ?? null;
      sha = await writeJSON(S, S.dataRepo, S.dataPath, db, sha, `Cập nhật bộ sưu tập (${db.cards.length} mẫu)`);
    }
    changes = 0; keepDraft(); notice(''); toast('Đã lưu bộ sưu tập lên GitHub'); return true;
  } catch (e) { toast('Lưu không được: ' + e.message, true); return false; }
  finally { saveBtn.textContent = 'Lưu'; render(); }
}
function saleFile() {
  return { shop: db.shop, updated: new Date().toISOString(), cards: db.cards.filter(forSale).map(c => ({
    id: c.id, game: c.game, code: c.code, name: c.name, set: c.set, finish: c.finish, special: c.special, edition: c.edition,
    rarity: c.rarity, pitch: c.pitch, cls: c.cls, talent: c.talent, lang: c.lang, cond: c.cond, img: c.img, added: c.added,
    qty: Math.min(c.sale.qty, c.qty), price: c.sale.price })) };   // no private note, no cost
}
async function publish() {
  if (!connected(S)) { toast('Kết nối GitHub trước khi đăng bán'); openSettings(); return; }
  if (changes && !(await save())) return;
  pubBtn.disabled = true; pubBtn.textContent = 'Đang đăng…';
  try {
    const data = saleFile();
    const cur = await readJSON(S, S.pagesRepo, S.salePath);
    await writeJSON(S, S.pagesRepo, S.salePath, data, cur?.sha, `Cập nhật card đang bán (${data.cards.length} card)`);
    const url = `https://${S.pagesRepo.toLowerCase().endsWith('.github.io') ? S.pagesRepo : S.owner.toLowerCase() + '.github.io/' + S.pagesRepo}/${S.salePath.replace(/for-sale\.json$/, '')}`;
    toast(`Đã đăng ${data.cards.length} card. Trang bán cập nhật sau khoảng 1 phút: ${url}`);
  } catch (e) { toast('Đăng không được: ' + e.message, true); }
  finally { pubBtn.disabled = false; pubBtn.textContent = 'Đăng bán'; }
}

// ---------- events
document.addEventListener('click', async e => {
  const b = e.target.closest('button, tr[data-edit]'); if (!b) return;
  const d = b.dataset;
  if (d.qty) { e.stopPropagation(); const c = db.cards.find(x => x.id === d.id); c.qty = Math.max(0, c.qty + +d.qty); if (c.sale.qty > c.qty) c.sale.qty = c.qty; return touch(); }
  if (d.sell) {
    e.stopPropagation(); const c = db.cards.find(x => x.id === d.sell);
    if (!forSale(c) && (!c.sale.price || !c.qty)) return openCard(c.id), toast(c.qty ? 'Đặt giá bán cho card này trước' : 'Card này đang hết (số lượng 0)', true);
    c.sale.on = !forSale(c); if (c.sale.on && !c.sale.qty) c.sale.qty = c.qty; return touch();
  }
  if (d.edit) return openCard(d.edit);
  if (d.sale) { view.sale = d.sale; return render(); }
  if (d.game !== undefined) { view.game = d.game; return render(); }
  if (d.close !== undefined) return closeDrawers();
  if (d.openAdd !== undefined || b.id === 'addBtn' || b.id === 'navAdd') return openCard(null);
  if (d.openSettings !== undefined || b.id === 'navSettings') return openSettings();
  if (b.id === 'navAll') { closeDrawers(); return window.scrollTo({ top: 0, behavior: 'smooth' }); }
  if (d.g) { readForm(); editing.game = d.g; found = null; editing.code = ''; return drawCard(); }
  if (d.variant) return pickVariant(+d.variant);
  if (b.id === 'lookBtn') return lookup();
  if (b.id === 'fSell') { b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); return; }
  if (b.id === 'okBtn') return saveCard();
  if (b.id === 'delBtn') {
    if (!confirm(`Xoá ${editing.name} khỏi kho? (Chưa mất trên GitHub cho tới khi bấm Lưu.)`)) return;
    db.cards = db.cards.filter(x => x.id !== editing.id); closeDrawers(); toast(`Đã xoá ${editing.name}`); return touch();
  }
  if (b.id === 'saveBtn') return save();
  if (b.id === 'pubBtn') return publish();
  if (b.id === 'testBtn') {
    const s = readSettings(); testOut.textContent = 'Đang thử…';
    if (!s.token) { testOut.textContent = 'Chưa có token.'; return; }
    const problems = await check(s);
    testOut.innerHTML = problems.length ? problems.map(esc).join('<br>') : '✓ Token đọc và ghi được cả hai repo.';
    return;
  }
  if (b.id === 'setOk') {
    const before = JSON.stringify([S.token, S.owner, S.dataRepo, S.branch]);
    S = readSettings(); saveSettings(S); touch(); closeDrawers();
    if (before !== JSON.stringify([S.token, S.owner, S.dataRepo, S.branch]) && connected(S)) {
      if (!db.cards.length || confirm('Đã kết nối GitHub. Tải bộ sưu tập trên GitHub về?\n\nBấm Cancel để giữ bản trên máy này (rồi bấm Lưu để đưa lên).')) await loadRemote();
    }
    return toast('Đã lưu cài đặt');
  }
  if (b.id === 'exportBtn') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
    a.download = `tcg-collection-${new Date().toISOString().slice(0, 10)}.json`; a.click(); return;
  }
  if (b.id === 'importBtn') return importFile.click();
  if (b.id === 'sampleBtn') {
    const r = await fetch(new URL('../data/sample-collection.json', import.meta.url)); db = await r.json();
    closeDrawers(); toast('Đã nạp dữ liệu mẫu (chỉ trong trình duyệt này)'); return touch();
  }
});
importFile.addEventListener('change', async () => {
  const f = importFile.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.cards)) throw new Error('file không có danh sách cards');
    if (!confirm(`Thay kho hiện tại (${db.cards.length} mẫu) bằng file này (${data.cards.length} mẫu)?`)) return;
    db = { ...EMPTY(), ...data, shop: { ...EMPTY().shop, ...data.shop } }; closeDrawers(); toast('Đã nạp file'); touch();
  } catch (e) { toast('File không đọc được: ' + e.message, true); }
  finally { importFile.value = ''; }
});
cardForm.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fCode') { e.preventDefault(); lookup(); } });
cardForm.addEventListener('submit', e => e.preventDefault());
setForm.addEventListener('submit', e => e.preventDefault());
scrim.addEventListener('click', closeDrawers);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeDrawers();
  if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); }
});
q.addEventListener('input', () => { view.q = q.value.trim(); render(); });
window.addEventListener('beforeunload', e => { if (changes && connected(S)) e.preventDefault(); });

// ---------- start: the local draft wins if it holds unsaved changes, else read GitHub
(async function start() {
  const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
  if (draft?.db) { db = draft.db; sha = draft.sha; changes = draft.changes || 0; }
  render();
  if (!connected(S)) {
    notice(`<p><b>Chưa kết nối GitHub.</b> Bạn vẫn thêm và sửa card được; mọi thứ nằm trong trình duyệt này cho tới khi kết nối và bấm Lưu.</p><button class="btn small" data-open-settings>Kết nối GitHub</button>`);
  } else if (changes) {
    notice(`<p><b>Có ${changes} thay đổi chưa lưu từ lần trước.</b> Bấm Lưu để đưa lên GitHub, hoặc bỏ chúng và tải bản trên GitHub.</p><button class="btn small" id="dropDraft">Bỏ và tải lại</button>`);
    $('dropDraft').onclick = () => confirm('Bỏ các thay đổi chưa lưu?') && loadRemote();
  } else await loadRemote({ quiet: !!draft });
  const h = location.hash;
  if (h === '#add') openCard(null);
  else if (h === '#settings') openSettings();
  else if (h.startsWith('#edit=')) openCard(decodeURIComponent(h.slice(6)));
})();
