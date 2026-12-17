// ================== STORE CATALOG (TRAINER AID, IM4–IM9, UX2–UX3) ==================
// A supervisor can load a store's item list so free practice uses familiar products.
// Rules (docs/item-import-review-expert.md §3, docs/item-import-ux-design.md §2):
//  - The catalog is NEVER put in `state` (so never in the saved progress). State keeps only a short reference and
//    the items a student changed (deltas). Descriptions of changed catalog items are stripped when saved.
//  - Stored in this browser only (IndexedDB), never sent to the class server.
//  - Lessons, checks and tickets always use the demo store: presetStore() suspends the catalog.
//  - The catalog adds to the demo items; a demo PLU always wins.
var catalogSuspended = false;                        // set by presetStore while a lesson runs
let CAT = null;                                      // { meta, subDepts: Map, rows, byPlu: Map, byAlias: Map, cache: Map }

// ---------- Tax presets per sub-department (the dump has no tax flags; expert §3a.3) ----------
const SDP_PRESETS = {
  basic: { label: 'Basic groceries: no tax', t1: false, t2: false, dept: 'Grocery' },
  // Manitoba, from 1 July 2026 (Information Notice RST 26-01): snacks, candy, soft drinks and other drinks,
  // single-serve sweet baked goods and ready-to-eat prepared food are RST-exempt but still pay GST.
  // Restaurants, food-service counters with their own till, vending machines and catering still charge RST.
  gst:   { label: 'Tax 1 only', t1: true, t2: false, dept: 'Confectionary' },
  full:  { label: 'Fully taxable: Tax 1 + Tax 2', t1: true, t2: true, dept: 'Grocery Taxable' },
  none:  { label: 'No tax (lottery, gift cards, deposits)', t1: false, t2: false, dept: 'Lotto Ticket' }
};
function presetLabel(k) {
  const p = taxProfile(), t2 = p.t2.rate ? p.t2.name : '';
  const mb = state.taxProvince === 'MB' || !TAX_PRESETS[state.taxProvince];
  if (k === 'gst') return mb ? `${p.t1.name} only: snacks, candy, soft drinks, prepared food` : `${p.t1.name} only`;
  if (k === 'full') return t2 ? `Fully taxable: ${p.t1.name} + ${t2}${mb ? ' (general merchandise, pet food)' : ''}` : `Fully taxable: ${p.t1.name}`;
  return SDP_PRESETS[k].label;
}

// ---------- Runtime index ----------
function catalogLoaded() { return !!CAT; }
function catalogActive() { return !!CAT && state.catalogOn !== false && !catalogSuspended; }
// IM8 deployedHash: L-BOSS has the catalog as soon as it is loaded; a lane sells its items only after
// Deploy all changes has brought this version of the catalog there (posDb.catalogHash, one per lane).
function catalogHash() { return CAT ? String(CAT.meta.hash || (CAT.rows.length + '-' + CAT.meta.loadedAt)) : null; }
function laneCatalogActive() { return catalogActive() && !!state.posDb && state.posDb.catalogHash === catalogHash(); }
function catalogWaitingDeploy() { return catalogActive() && !laneCatalogActive(); }
function upcCheckDigit(d11) { let s = 0; for (let i = 0; i < 11; i++) s += (+d11[i]) * (i % 2 === 0 ? 3 : 1); return String((10 - s % 10) % 10); }
function buildCatalogIndex(data) {
  const byPlu = new Map(), byAlias = new Map();
  data.rows.forEach((r, i) => {
    const f01 = String(r[0]), plu = f01.replace(/^0+/, '') || f01;
    if (!byPlu.has(plu)) byPlu.set(plu, i);
    if (plu.length === 10 || plu.length === 11) { const d11 = plu.padStart(11, '0'); byAlias.set(d11 + upcCheckDigit(d11), i); }
  });
  CAT = { meta: data.meta, subDepts: new Map((data.subDepts || []).map(s => [String(s.no), s])), rows: data.rows, byPlu, byAlias, cache: new Map() };
}
// Compact row → the trainer's normal item shape (see DEFAULT_PLUS in 01-core-state.js).
function catalogItemAt(i) {
  if (CAT.cache.has(i)) return CAT.cache.get(i);
  const [f01, desc, posDesc, sdp, cents, qty, sku] = CAT.rows[i];
  const plu = String(f01).replace(/^0+/, '') || String(f01), sd = CAT.subDepts.get(String(sdp)) || { tax1: true, tax2: true, dept: 'Grocery Taxable', scale: false };
  const unit = qty > 1 ? +(cents / 100 / qty).toFixed(2) : cents / 100;
  const it = { plu, upc: plu.length >= 10 ? plu.padStart(11, '0') : plu, desc: desc || 'ITEM ' + plu, price: unit, salePrice: null, cost: 0, dept: sd.dept || 'Grocery', sdp: sdp || 0,
    tax1: !!sd.tax1, tax2: !!sd.tax2, fs: false, wic: false, disc: true, notForSale: false, bottle: 0, scalable: !!sd.scale, lqdQty: qty > 1 ? qty : 0, lqdPrice: qty > 1 ? cents / 100 : null,
    mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [], f01: String(f01), posDesc: posDesc || '', vendorSku: sku || '', cat: 1 };
  if (plu.length === 10 || plu.length === 11) { const d11 = plu.padStart(11, '0'); it.aliases = [d11 + upcCheckDigit(d11)]; }
  CAT.cache.set(i, it); return it;
}
function catalogFind(code) {
  if (!catalogActive()) return null;
  const raw = String(code || '').trim(), clean = raw.replace(/^0+/, '') || raw;
  let i = CAT.byPlu.get(clean); if (i === undefined) i = CAT.byAlias.get(raw.padStart(12, '0'));
  if (i === undefined && raw.length >= 11) { const nc = raw.slice(0, -1).replace(/^0+/, ''); i = CAT.byPlu.get(nc); }
  return i === undefined ? null : catalogItemAt(i);
}
function catalogSearch(q, limit) {
  if (!catalogActive()) return [];
  q = String(q || '').trim().toLowerCase(); const out = [];
  for (let i = 0; i < CAT.rows.length && out.length < limit; i++) {
    const r = CAT.rows[i], plu = String(r[0]).replace(/^0+/, '');
    if (!q || plu.startsWith(q) || String(r[1]).toLowerCase().includes(q)) out.push(catalogItemAt(i));
  }
  return out;
}
function catalogCount(q) {
  if (!catalogActive()) return 0; q = String(q || '').trim().toLowerCase(); if (!q) return CAT.rows.length;
  let n = 0; for (const r of CAT.rows) if (String(r[0]).replace(/^0+/, '').startsWith(q) || String(r[1]).toLowerCase().includes(q)) n++; return n;
}
// First change to a catalog item in L-BOSS copies it into lbossDb.plus (a delta). The lane keeps using the
// catalog copy until the change is sent, exactly like any other posted-but-not-sent change.
function adoptCatalogItem(plu) {
  if (state.lbossDb.plus.some(p => p.plu === plu)) return;
  const it = catalogFind(plu); if (it) state.lbossDb.plus.push(clone(it));
}
// Put back descriptions stripped from saved deltas (see saveState replacer).
function rehydrateDeltas() {
  if (!CAT) return;
  [state.lbossDb.plus, state.posDb.plus].forEach(arr => arr.forEach(p => {
    if (p.cat === 1 && !p.desc) { const i = CAT.byPlu.get(p.plu); if (i !== undefined) { p.desc = CAT.rows[i][1]; p.posDesc = CAT.rows[i][2] || ''; } else p.desc = 'ITEM ' + p.plu; }
  }));
}
function catalogSaveReplacer(k, v) { return (v && v.cat === 1 && v.desc) ? Object.assign({}, v, { desc: '', posDesc: '', vendorSku: '' }) : v; }

// ---------- Storage: IndexedDB; never localStorage, never the saved progress ----------
const IDB_NAME = 'lv_catalog', IDB_STORE = 'catalog';
function idb() { return new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no IndexedDB')); const r = indexedDB.open(IDB_NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbDo(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction(IDB_STORE, mode), st = tx.objectStore(IDB_STORE), rq = fn(st); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); }
async function storeCatalog(data) {
  try { await idbDo('readwrite', st => st.put(data, 'active')); return 'idb'; } catch (e) { return 'session'; }
}
async function fetchCatalog() {
  try { return (await idbDo('readonly', st => st.get('active'))) || null; } catch (e) { return null; }
}
async function deleteCatalog() {
  await idbDo('readwrite', st => st.delete('active')).catch(() => {});
}
async function loadStoredCatalog() {
  try { const d = await fetchCatalog(); if (d && d.v === 1 && Array.isArray(d.rows)) { buildCatalogIndex(d); rehydrateDeltas(); migrateCatalogDeploy(); refreshCatalogUi(); } } catch (e) {}
}
function migrateCatalogDeploy() {
  if (!state.catalogRef || state.catalogRef.deployRule) return;
  const h = catalogHash(); LANE_IDS.forEach(id => { const d = laneData(id); if (d && d.posDb) d.posDb.catalogHash = h; });
  state.catalogRef.deployRule = true; saveState();
}
function refreshCatalogUi() {
  if (typeof renderStoreBar === 'function') renderStoreBar();
  renderStoreShelfChip();
  if (currentView === 'lboss') renderLbossSub();
}

// ---------- Mapping and auto-detect (IM4) ----------
const CAT_FIELDS = [
  ['code', 'PLU / UPC (F01)', ['plu #', 'plu', 'upc', 'item', 'f01', 'code', 'item code', 'plu upc', 'plu no', 'plu number', 'plu code', 'upc code', 'barcode', 'bar code', 'ean', 'gtin', 'item no', 'item number', 'item #', 'product code', 'article', 'scan code', 'upc plu']],
  ['desc', 'Description (F02)', ['description', 'descript', 'f02', 'desc', 'item description', 'item name', 'name', 'product', 'product name', 'product description', 'long description', 'item desc']],
  ['posDesc', 'POS description', ['pos descript', 'pos description', 'pos desc', 'pos name', 'short description', 'receipt description', 'receipt desc', 'f155']],
  ['sdp', 'Sub-department (F04)', ['sdp', 'sub dept', 'subdept', 'sub department', 'f04', 'sub dpt', 'sub dept no', 'subdepartment', 'department', 'dept', 'dept no', 'dept #', 'department no']],
  ['price', 'Price (F30)', ['reg qty price', 'price', 'f30', 'reg price', 'retail', 'retail price', 'unit price', 'sell price', 'selling price', 'regular price', 'shelf price', 'price 1', 'price level 1', 'level 1 price', 'base price']],
  ['sku', 'Vendor SKU', ['vendor sku', 'f27', 'sku', 'vendor code', 'vendor item', 'supplier code', 'order code', 'vendor item code', 'reorder code']]
];
const normCap = s => String(s || '').toLowerCase().replace(/[^a-z0-9#]+/g, ' ').replace(/\s*#/g, ' #').trim();
const capKey = s => normCap(s).replace(/ #$/, ' #');
// cleanCode / parseMoney live in 16-catalog-io.js (they understand every file format's quirks).
const isCode = s => { const t = cleanCode(s); return /^\d{1,14}$/.test(t) && /[1-9]/.test(t); };
const numOf = s => parseMoney(s);
function colLetter(i) { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
function headerField(cell) { const n = capKey(cell); if (!n) return null; const f = CAT_FIELDS.find(f => f[2].includes(n) || f[2].includes(n.replace(/ #$/, ''))); return f ? f[0] : null; }

function detectLayout(rows) {
  const width = Math.max(0, ...rows.slice(0, 2000).map(r => r.length));
  let hdr = -1;
  for (let r = 0; r < Math.min(50, rows.length); r++) {
    const kinds = new Set(rows[r].map(headerField).filter(Boolean));
    if (kinds.size >= 3 || (kinds.size >= 2 && (kinds.has('code') || kinds.has('desc')))) { hdr = r; break; }
  }
  const headers = [];
  for (let i = 0; i < width; i++) headers.push(hdr >= 0 && String(rows[hdr][i] || '').trim() ? String(rows[hdr][i]).trim() : 'Column ' + colLetter(i));
  const map = {};
  if (hdr >= 0) headers.forEach((h, i) => { const f = headerField(h); if (f && map[f] === undefined) map[f] = i; });
  const sig = headers.map(normCap).join('|');
  let repeats = 0, empty = 0; const data = [];
  for (let r = hdr + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row.some(c => String(c).trim() !== '')) { empty++; continue; }
    if (hdr >= 0 && row.map(normCap).join('|') === sig) { repeats++; continue; }
    data.push(row);
  }
  const det = { hdr, headers, map, repeats, empty, data, shift: null, wholeDollars: false, guessed: [] };
  guessColumns(det);
  textSdpToNumbers(det);
  checkPriceColumn(det);
  return det;
}
// No heading for a field (or no heading row at all): guess from what the cells look like.
function guessColumns(det) {
  const sample = det.data.slice(0, 400), width = det.headers.length, used = new Set(Object.values(det.map));
  if (!sample.length) return;
  const stat = i => {
    let code = 0, codeLen = 0, alpha = 0, alphaLen = 0, money = 0, cents = 0, small = 0, filled = 0; const distinct = new Set();
    sample.forEach(r => {
      const v = String(r[i] == null ? '' : r[i]).trim(); if (!v) return; filled++; distinct.add(v);
      const c = cleanCode(v);
      if (/^\d{3,14}$/.test(c) && /[1-9]/.test(c)) { code++; codeLen += c.length; }
      if (/[a-z]/i.test(v)) { alpha++; alphaLen += v.length; }
      const n = parseMoney(v); if (n !== null && n >= 0 && n < 100000) { money++; if (Math.round(n * 100) % 100) cents++; }
      if (/^\d{1,4}$/.test(v)) small++;
    });
    const k = sample.length;
    return { code: code / k, codeLen: code ? codeLen / code : 0, alpha: alpha / k, alphaLen: alpha ? alphaLen / alpha : 0, money: money / k, cents: cents / k, small: small / k, filled: filled / k, distinct: distinct.size };
  };
  const st = []; for (let i = 0; i < width; i++) st.push(stat(i));
  const pick = (field, score) => {
    if (det.map[field] !== undefined) return;
    let best = -1, bestS = 0;
    st.forEach((s, i) => { if (used.has(i)) return; const v = score(s); if (v > bestS) { bestS = v; best = i; } });
    if (best >= 0) { det.map[field] = best; used.add(best); det.guessed.push(field); }
  };
  pick('code', s => s.code >= 0.6 ? s.code * 10 + s.codeLen + (s.distinct / sample.length) * 5 : 0);
  pick('desc', s => s.alpha >= 0.6 ? s.alpha * 10 + Math.min(s.alphaLen, 40) / 4 : 0);
  pick('price', s => s.money >= 0.7 && s.cents >= 0.2 && s.code < 0.5 ? s.money * 10 + s.cents * 10 : 0);
  if (det.hdr < 0) pick('sdp', s => s.small >= 0.8 && s.cents < 0.05 && s.distinct <= 300 && s.distinct < sample.length * 0.5 ? s.small * 10 - s.distinct / 100 : 0);
}
// Sub-departments given as names ("GROCERY", "DAIRY") instead of numbers: number them 1, 2, 3… and keep the names.
function textSdpToNumbers(det) {
  const i = det.map.sdp; det.sdpNames = det.sdpNames || new Map();
  if (i === undefined) return;
  const vals = det.data.map(r => String(r[i] == null ? '' : r[i]).trim()).filter(Boolean);
  if (!vals.length || vals.filter(v => /^\d+$/.test(v)).length >= vals.length * 0.8) return;
  const ids = new Map();
  det.data.forEach(r => {
    const v = String(r[i] == null ? '' : r[i]).trim(); if (!v || /^\d+$/.test(v)) return;
    const key = v.toUpperCase(); if (!ids.has(key)) { ids.set(key, ids.size + 1); det.sdpNames.set(ids.size, key.slice(0, 20)); }
    r[i] = String(ids.get(key));
  });
}
// The L-BOSS report export puts the price under the wrong heading (expert §2.3). Propose, never apply silently.
function checkPriceColumn(det) {
  const items = det.data.filter(r => isCode(r[det.map.code]));
  if (!items.length) return;
  const filled = i => items.filter(r => String(r[i] || '').trim() !== '').length / items.length;
  if (det.map.price === undefined || filled(det.map.price) < 0.05) {
    const used = new Set(Object.values(det.map));
    for (let i = 0; i < det.headers.length; i++) {
      if (used.has(i)) continue;
      const vals = items.map(r => numOf(r[i]));
      const ok = vals.filter(v => v !== null && v >= 0 && v <= 9999).length / items.length, cents = vals.some(v => v !== null && Math.round(v * 100) % 100 !== 0);
      if (ok >= 0.9 && cents) { det.shift = { col: i, from: det.map.price }; break; }
    }
  }
}
// "2/5.00", "2 @ 5.00", "2 for $5.00" = quantity pricing; anything else is a single price.
function parseQtyPrice(s) { const t = String(s || '').trim(); const m = t.match(/^(\d+)\s*(?:\/|@|for)\s*(.+)$/i); if (m) { const p = parseMoney(m[2]); if (p !== null) return [+m[1], p]; } const n = parseMoney(t); return n === null ? [1, null] : [1, n]; }

// Mapped rows → compact rows + checks (IM4 validation, real L-BOSS test names where one exists, PG p.126).
function buildCatalogRows(det, sdpMove) {
  const m = det.map, seen = new Set(), rows = [], chk = { skipped: [], dup: [], zero: [], over100: [], noSdp: [], longDesc: [], skuBlank: 0 };
  const skuCount = new Map();
  if (m.sku !== undefined) det.data.forEach(r => { const v = String(r[m.sku] || ''); skuCount.set(v, (skuCount.get(v) || 0) + 1); });
  const n = det.data.length;
  det.data.forEach(r => {
    const f01 = cleanCode(r[m.code]);   // "0 12345 67890 5", "123.0", 1.2E+11 and an apostrophe prefix all become plain digits
    if (!isCode(f01)) { if (f01) chk.skipped.push(f01.slice(0, 14)); return; }
    const plu = f01.replace(/^0+/, '');
    if (seen.has(plu)) { chk.dup.push(plu); return; } seen.add(plu);
    let desc = String(r[m.desc] || '').trim().toUpperCase(), posDesc = m.posDesc !== undefined ? String(r[m.posDesc] || '').trim().toUpperCase() : '';
    if (!desc || desc.length > 40) chk.longDesc.push(plu);
    desc = desc.slice(0, 40); posDesc = posDesc === desc ? '' : posDesc.slice(0, 40);
    let sdp = m.sdp !== undefined ? parseInt(r[m.sdp], 10) || 0 : 0;
    if (sdpMove && sdpMove[sdp] !== undefined) sdp = sdpMove[sdp];
    if (!sdp) chk.noSdp.push(plu);
    const [qty, price] = parseQtyPrice(r[m.price]);
    const cents = price === null ? 0 : Math.round(price * 100);
    if (!cents) chk.zero.push(plu); else if (cents > 10000) chk.over100.push(plu);
    const sku = m.sku !== undefined ? String(r[m.sku] || '').trim() : '';
    if (!sku || (skuCount.get(sku) || 0) > n * 0.2) chk.skuBlank++;
    rows.push([f01, desc, posDesc, sdp, cents, qty, sku]);
  });
  chk.wholeDollars = rows.length > 20 && rows.every(r => r[4] % 100 === 0);
  return { rows, chk };
}

// ---------- Wizard (IM5): File → Columns → Sub-departments & tax → Check → Load ----------
let W = null;   // wizard state, memory only: nothing is saved before step 5
const WZ_STEPS = ['File', 'Columns', 'Sub-departments & tax', 'Check', 'Load'];
window.openCatalogWizard = function() {
  if (L) { showToast('Finish or leave the lesson first.'); return; }
  closeModal();
  W = { step: 0, file: null, det: null, sdps: [], confirmTax: false, result: null, name: `Store catalog (${new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'short' })})`, mode: 'update', error: '', busy: false, back: currentView };
  switchView('catalog'); renderCatalogWizard();
};
window.closeCatalogWizard = function() { const back = W ? W.back : 'home'; W = null; switchView(back && back !== 'catalog' ? back : 'home'); };
function wzGo(n) { W.step = n; W.error = ''; if (n === 3) W.result = buildCatalogRows(W.det, sdpMoves()); renderCatalogWizard(); }
window.wzGo = wzGo;

window.wzPickFile = () => document.getElementById('wz-file').click();
window.wzFileChosen = async function(input) { const f = input.files && input.files[0]; if (f) await wzRead(f); };
window.wzDrop = async function(ev) { ev.preventDefault(); const f = ev.dataTransfer.files[0]; if (f) await wzRead(f); };
async function wzRead(file) {
  W.error = ''; W.busy = true; renderCatalogWizard();
  try {
    const t0 = performance.now(), res = await readCatalogFile(file);
    const det = detectLayout(res.rows);
    if (det.map.code === undefined || !det.data.some(r => isCode(r[det.map.code]))) throw new Error('No column of item codes (PLU / UPC) found. Is this an item list? Check that the file has one row per item with its code.');
    W.file = { name: file.name, size: file.size, kind: res.kind, sheet: res.sheet, rows: res.rows.length, ms: Math.round(performance.now() - t0) };
    W.det = det; wzSdpsFromMap();
  } catch (e) { W.error = e.message || String(e); W.file = null; W.det = null; }
  W.busy = false; renderCatalogWizard();
}
window.wzUseSample = function() {
  const rows = parseDelimited(SAMPLE_CATALOG_CSV), det = detectLayout(rows);
  W.file = { name: 'sample-catalog.csv (made-up items)', size: SAMPLE_CATALOG_CSV.length, kind: 'Sample: L-BOSS report layout', sheet: '', rows: rows.length, ms: 0 };
  W.det = det; W.name = 'Sample catalog'; wzSdpsFromMap(); W.error = ''; renderCatalogWizard();
};
window.wzMap = function(field, val) { if (val === '') delete W.det.map[field]; else W.det.map[field] = +val; if (field === 'price') W.det.shift = null; if (field === 'sdp') { textSdpToNumbers(W.det); wzSdpsFromMap(); } renderCatalogWizard(); };
window.wzAcceptShift = function() { W.det.map.price = W.det.shift.col; W.det.shift = null; renderCatalogWizard(); };
function wzSdpsFromMap() {
  const m = W.det.map, counts = new Map();
  W.det.data.forEach(r => { if (!isCode(r[m.code])) return; const s = m.sdp !== undefined ? parseInt(r[m.sdp], 10) || 0 : 0; counts.set(s, (counts.get(s) || 0) + 1); });
  const old = new Map((W.sdps || []).map(s => [s.no, s]));
  W.sdps = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([no, n]) => old.get(no) || { no, n, name: no ? ((W.det.sdpNames && W.det.sdpNames.get(no)) || 'SUB-DEPT ' + no) : 'NO SUB-DEPT', preset: 'full', set: false, scale: false, move: '' });
  W.confirmTax = false;
}
function sdpMoves() { const mv = {}; W.sdps.forEach(s => { if (s.move !== '' && s.move !== undefined) mv[s.no] = +s.move; }); return mv; }
window.wzSdp = function(i, key, val) { const s = W.sdps[i]; if (key === 'preset') { s.preset = val; s.set = true; } else if (key === 'scale') s.scale = val; else if (key === 'name') s.name = String(val).slice(0, 20).toUpperCase(); else if (key === 'move') s.move = val; renderCatalogWizard(); };
window.wzSetAll = function() { const v = document.getElementById('wz-setall').value; W.sdps.forEach(s => { if (!s.set) { s.preset = v; s.set = true; } }); renderCatalogWizard(); };

window.wzLoad = async function() {
  if (W.busy) return;
  const name = (document.getElementById('wz-name') || {}).value || W.name; W.name = name.trim().slice(0, 40) || 'Store catalog';
  const moved = new Set(Object.keys(sdpMoves()).map(Number));
  const subDepts = W.sdps.filter(s => !moved.has(s.no)).map(s => ({ no: s.no, name: s.name, tax1: SDP_PRESETS[s.preset].t1, tax2: SDP_PRESETS[s.preset].t2, dept: SDP_PRESETS[s.preset].dept, scale: !!s.scale, preset: s.preset, confirmed: !!s.set }));
  let rows = W.result.rows;
  if (CAT && W.mode === 'update') {   // add or update by PLU, never delete (real L-BOSS import rule, expert §1.2)
    const merged = CAT.rows.slice(), idx = new Map(CAT.rows.map((r, i) => [String(r[0]).replace(/^0+/, ''), i]));
    rows.forEach(r => { const k = String(r[0]).replace(/^0+/, ''); if (idx.has(k)) merged[idx.get(k)] = r; else merged.push(r); });
    rows = merged;
    CAT.subDepts.forEach((s, k) => { if (!subDepts.some(x => String(x.no) === k)) subDepts.push(s); });
  }
  const hash = String(rows.length) + '-' + rows.reduce((h, r) => (h * 31 + r[4] + String(r[0]).length) % 1000000007, 7);
  const data = { v: 1, meta: { name: W.name, itemCount: rows.length, loadedAt: new Date().toISOString().slice(0, 10), hash }, subDepts, fields: ['f01', 'desc', 'posDesc', 'sdp', 'cents', 'qty', 'sku'], rows };
  W.busy = true; renderCatalogWizard();
  try {
    if (W.mode === 'replace') { state.lbossDb.plus = state.lbossDb.plus.filter(p => p.cat !== 1); state.posDb.plus = state.posDb.plus.filter(p => p.cat !== 1); }
    const where = await storeCatalog(data);
    buildCatalogIndex(data); state.catalogOn = true;
    state.catalogRef = { name: data.meta.name, itemCount: rows.length, loadedAt: data.meta.loadedAt, hash, deployRule: true };
    W.saved = where; W.step = 5; W.busy = false;
    emit('catalog_loaded', { items: rows.length });
    saveState(); refreshCatalogUi(); renderCatalogWizard();
  } catch (e) { W.busy = false; W.error = 'Could not save the catalog file. Check free disk space, then try again.'; renderCatalogWizard(); }
};

function renderCatalogWizard() {
  const box = document.getElementById('catalog-wizard'); if (!box || !W) return;
  const st = W.step, det = W.det;
  const stepper = `<ol class="wz-steps">${WZ_STEPS.map((s, i) => `<li class="${i < st ? 'done' : i === st ? 'current' : ''}" ${i === st ? 'aria-current="step"' : ''}>${i < st && st < 5 ? `<button class="wz-steplink" onclick="wzGo(${i})">${i + 1} ${s}</button>` : `<span>${i + 1} ${s}</span>`}</li>`).join('')}</ol>`;
  const err = W.error ? `<div class="wz-error" role="alert">${escHtml(W.error)}</div>` : '';
  let body = '', next = '';
  if (st === 0) {
    body = `<h3>1 · Choose the item file</h3>
      <p class="wz-lead">This is a trainer task. Trainees: ask your trainer before loading a file.</p>
      <button class="wz-drop" onclick="wzPickFile()" ondragover="event.preventDefault()" ondrop="wzDrop(event)">${W.busy ? 'Reading the file…' : '<strong>Drop the store\'s item file here</strong>, or click to choose a file'}<br><span>Any item list: L-BOSS report export, Excel (.xlsx, old .xls), OpenDocument (.ods), CSV or text (any separator), fixed-width report, web-page or XML export, dBase (.dbf) or SIL file.</span></button>
      <input type="file" id="wz-file" accept=".xlsx,.xlsm,.xls,.ods,.csv,.tsv,.txt,.prn,.dat,.xml,.htm,.html,.dbf,.sil,.sql" hidden onchange="wzFileChosen(this)"/>
      ${err}
      ${W.file ? `<div class="wz-card">✓ <strong>${escHtml(W.file.name)}</strong> · ${(W.file.size / 1024).toFixed(0)} KB · ${escHtml(W.file.kind)}${W.file.sheet ? `, sheet '${escHtml(W.file.sheet)}'` : ''} · ${W.file.rows.toLocaleString()} rows</div>` : ''}
      <p>No real file to hand? <button class="lv-btn lv-btn-sm" onclick="wzUseSample()">Try the sample catalog (made-up items)</button></p>
      <p class="wz-tip">ⓘ Use the .xlsx itself. Saving it as CSV from Excel can drop the cents.</p>`;
    next = `<button class="lv-btn lv-btn-primary" ${det ? '' : 'disabled'} onclick="wzGo(1)">Next: Columns</button>`;
  } else if (st === 1) {
    const opts = sel => `<option value="">— none —</option>${det.headers.map((h, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${colLetter(i)} "${escHtml(h || '')}"</option>`).join('')}`;
    const items = det.data.filter(r => isCode(r[det.map.code])).length;
    const prev = buildCatalogRows(det, {}).rows.slice(0, 10);
    body = `<h3>2 · Check the columns</h3>
      <p class="wz-lead">${det.hdr >= 0 ? `Headings found on row ${det.hdr + 1}.` : 'No heading row found, so the columns were guessed from what the cells hold.'}${det.guessed && det.guessed.length ? ` Guessed: ${det.guessed.map(k => (CAT_FIELDS.find(f => f[0] === k) || [, k])[1]).join(', ')}. Check them against the preview below.` : ''} ${det.repeats ? `${det.repeats} repeated heading rows` : ''}${det.repeats && det.empty ? ' and ' : ''}${det.empty ? `${det.empty} empty rows` : ''}${det.repeats || det.empty ? ' skipped.' : ''}</p>
      ${det.shift ? `<div class="trainer-note"><span class="trainer-tag">Trainer</span><span>Price found in column ${colLetter(det.shift.col)} (headed "${escHtml(det.headers[det.shift.col])}"). This happens with L-BOSS report exports to Excel. <button class="lv-btn lv-btn-sm lv-btn-primary" onclick="wzAcceptShift()">Use column ${colLetter(det.shift.col)} for price</button></span></div>` : ''}
      <table class="wz-table"><thead><tr><th scope="col">Trainer field</th><th scope="col">From file column</th><th scope="col">Status</th></tr></thead><tbody>
      ${CAT_FIELDS.map(([k, label]) => { const i = det.map[k]; const status = k === 'code' ? (i === undefined ? '⚠ Pick the column that holds the item codes' : `✓ ${items.toLocaleString()} codes`) : k === 'price' ? (i === undefined ? '⚠ Pick the price column' : det.shift ? '⚠ This column is empty: see the note above' : '✓') : k === 'sku' ? 'ⓘ not used by the trainer' : (i === undefined ? 'ⓘ not in file' : '✓');
        return `<tr class="${(k === 'code' || k === 'price') && i === undefined ? 'wz-need' : ''}"><th scope="row"><label for="wz-map-${k}">${label}</label></th><td><select id="wz-map-${k}" class="lv-select" onchange="wzMap('${k}', this.value)">${opts(i)}</select></td><td>${status}</td></tr>`; }).join('')}
      <tr><th scope="row">Tax, scale, deposit, mix</th><td colspan="2">ⓘ Not taken from the file: set by sub-department in the next step.</td></tr>
      </tbody></table>
      <div class="wz-label">Preview: first 10 items after mapping</div>
      <div class="wz-scroll"><table class="wz-table"><thead><tr><th scope="col">PLU</th><th scope="col">Description</th><th scope="col">Sdp</th><th scope="col">Price</th></tr></thead><tbody>${prev.map(r => `<tr><td>${escHtml(String(r[0]).replace(/^0+/, ''))}</td><td>${escHtml(r[1])}</td><td>${r[3] || ''}</td><td>${r[5] > 1 ? `${r[5]} / ` : ''}${(r[4] / 100).toFixed(2)}</td></tr>`).join('')}</tbody></table></div>`;
    const ok = det.map.code !== undefined && det.map.price !== undefined && !det.shift;
    next = `<button class="lv-btn lv-btn-primary" ${ok ? '' : 'disabled'} onclick="wzSdpsFromMap(); wzGo(2)">Next: Sub-departments</button>`;
  } else if (st === 2) {
    const total = W.sdps.reduce((s, x) => s + x.n, 0), top6 = W.sdps.slice(0, 6).reduce((s, x) => s + x.n, 0);
    const unset = W.sdps.filter(s => !s.set && s.move === '').length;
    const presetOpts = v => Object.keys(SDP_PRESETS).map(k => `<option value="${k}" ${v === k ? 'selected' : ''}>${escHtml(presetLabel(k))}</option>`).join('');
    const moveOpts = (s) => `<option value="">keep</option>${W.sdps.filter(x => x.no !== s.no && x.no).map(x => `<option value="${x.no}" ${String(s.move) === String(x.no) ? 'selected' : ''}>move items to ${x.no}</option>`).join('')}`;
    body = `<h3>3 · Sub-departments and tax</h3>
      <p class="wz-lead">The file has no tax flags. Each sub-department sets the tax for its items, as in real L-BOSS. Province: <strong>${escHtml(taxProfile().label)}</strong> (change it in Settings).</p>
      <div class="wz-row"><label for="wz-setall">Set all unset to</label> <select id="wz-setall" class="lv-select">${presetOpts('full')}</select> <button class="lv-btn lv-btn-sm" onclick="wzSetAll()">Apply</button>
        <span class="wz-tip">Sorted by item count${W.sdps.length > 6 ? ` · the top 6 cover ${Math.round(top6 / total * 100)}% of items` : ''}.</span></div>
      <div class="wz-scroll tall"><table class="wz-table"><thead><tr><th scope="col">No.</th><th scope="col">Name</th><th scope="col">Items</th><th scope="col">Tax preset</th><th scope="col">Scale</th><th scope="col">Move</th></tr></thead><tbody>
      ${W.sdps.map((s, i) => `<tr class="${s.set ? '' : 'wz-unset'}"><td>${s.no || '—'}</td><td><input class="lv-input wz-name" aria-label="Name of sub-department ${s.no}" value="${escHtml(s.name)}" maxlength="20" onchange="wzSdp(${i}, 'name', this.value)"/></td><td>${s.n}</td>
        <td><select class="lv-select" aria-label="Tax preset for sub-department ${s.no}" onchange="wzSdp(${i}, 'preset', this.value)">${presetOpts(s.preset)}</select>${s.set ? '' : ' <span class="wz-flag">Tax not confirmed</span>'}</td>
        <td><input type="checkbox" aria-label="Scale items in sub-department ${s.no}" ${s.scale ? 'checked' : ''} onchange="wzSdp(${i}, 'scale', this.checked)"/></td>
        <td><select class="lv-select" aria-label="Move items of sub-department ${s.no}" onchange="wzSdp(${i}, 'move', this.value)">${moveOpts(s)}</select></td></tr>`).join('')}
      </tbody></table></div>
      <p class="wz-tip">Not in this file: deposit and scale flags. Tick Scale for produce or meat if you want weighed items.</p>
      ${state.taxProvince === 'MB' || !TAX_PRESETS[state.taxProvince] ? `<p class="wz-tip">Manitoba since 1 July 2026: snacks, candy, soft drinks and other drinks, single-serve sweet baked goods and ready-to-eat prepared food pay GST only (Information Notice RST 26-01). Restaurant or food-service counters with their own till, vending machines and catering still charge RST. Basic groceries pay no tax.</p>` : ''}
      ${unset ? `<label class="wz-confirm"><input type="checkbox" ${W.confirmTax ? 'checked' : ''} onchange="W.confirmTax = this.checked; renderCatalogWizard()"/> ${unset} sub-department${unset === 1 ? '' : 's'} still use the default. I have checked the tax presets, or I accept the default for the rest.</label>` : ''}`;
    next = `<button class="lv-btn lv-btn-primary" ${!unset || W.confirmTax ? '' : 'disabled'} onclick="wzGo(3)">Next: Check</button>`;
  } else if (st === 3) {
    const { rows, chk } = W.result;
    const line = (lvl, txt, list, real) => ({ lvl, txt, n: Array.isArray(list) ? list.length : list, list: Array.isArray(list) ? list : null, real });
    const lines = [
      line('Error', 'PLU all zeros or not a number (skipped)', chk.skipped, '—'),
      line('Error', 'Duplicate PLU (first kept)', chk.dup, '—'),
      line('Warning', 'Price is 0', chk.zero, 'PLU at zero price in level 1'),
      line('Warning', 'No sub-department', chk.noSdp, 'No sub-department'),
      line('Warning', 'Description empty or over 40 characters', chk.longDesc, '—'),
      line('Info', 'Price over $100.00', chk.over100, 'PLU price over 100.00'),
      line('Info', 'Vendor SKU blank or a placeholder', chk.skuBlank, '—')
    ];
    const shown = lines.filter(l => l.n), passed = lines.length - shown.length;
    body = `<h3>4 · Check before loading</h3>
      <p class="wz-lead">${W.det.data.length.toLocaleString()} rows read · <strong>${rows.length.toLocaleString()} items ready</strong> · ${chk.skipped.length + chk.dup.length} rows skipped</p>
      ${chk.wholeDollars ? `<div class="trainer-note"><span class="trainer-tag">Trainer</span><span>All prices are whole dollars. This often means the file was saved as CSV from Excel. Use the .xlsx if you can.</span></div>` : ''}
      ${rows.length ? '' : '<div class="wz-error" role="alert">No items could be read. Go back and check the PLU and price columns.</div>'}
      <table class="wz-table"><caption class="wz-label">Checks</caption><thead><tr><th scope="col">Level</th><th scope="col">Check</th><th scope="col">Count</th><th scope="col">Real L-BOSS test name</th></tr></thead><tbody>
      ${shown.map((l, i) => `<tr><td>${l.lvl === 'Error' ? '✖' : l.lvl === 'Warning' ? '⚠' : 'ⓘ'} ${l.lvl}</td><td>${l.txt}${l.list ? ` <details class="wz-codes"><summary>codes</summary>${escHtml(l.list.slice(0, 200).join(', '))}${l.list.length > 200 ? ' …' : ''}</details>` : ''}</td><td>${l.n.toLocaleString()}</td><td>${escHtml(l.real)}</td></tr>`).join('')}
      <tr><td>ⓘ Info</td><td>Tax, scale, deposit: set by sub-department</td><td>—</td><td>—</td></tr>
      </tbody></table>
      ${passed ? `<p class="wz-tip">${passed} other check${passed === 1 ? '' : 's'} passed.</p>` : ''}
      <p><button class="lv-btn lv-btn-sm" onclick="wzSaveReport()">Save report as text</button> <span class="wz-tip">Counts and codes only: no descriptions or prices.</span></p>`;
    next = `<button class="lv-btn lv-btn-primary" ${rows.length ? '' : 'disabled'} onclick="wzGo(4)">Next: Load</button>`;
  } else if (st === 4) {
    const n = W.result.rows.length;
    let cmp = '';
    if (CAT) {
      let nw = 0, up = 0, same = 0; const keys = new Set();
      W.result.rows.forEach(r => { const k = String(r[0]).replace(/^0+/, ''); keys.add(k); const i = CAT.byPlu.get(k); if (i === undefined) nw++; else if (JSON.stringify(CAT.rows[i]) === JSON.stringify(r)) same++; else up++; });
      const only = CAT.rows.filter(r => !keys.has(String(r[0]).replace(/^0+/, ''))).length;
      const deltas = state.lbossDb.plus.filter(p => p.cat === 1).length;
      cmp = `<fieldset class="wz-mode"><legend>A store catalog is already on this PC: "${escHtml(CAT.meta.name)}", ${CAT.rows.length.toLocaleString()} items.</legend>
        <label><input type="radio" name="wz-mode" ${W.mode === 'update' ? 'checked' : ''} onchange="W.mode='update'; renderCatalogWizard()"/> <strong>Update it from this file</strong><br><span>Adds new items and updates existing ones by PLU. Nothing is deleted. New ${nw} · Updated ${up} · Unchanged ${same} · Only in old catalog ${only} (kept)</span></label>
        <label><input type="radio" name="wz-mode" ${W.mode === 'replace' ? 'checked' : ''} onchange="W.mode='replace'; renderCatalogWizard()"/> <strong>Replace it with this file</strong> <span class="trainer-tag">Trainer action</span><br><span>The old catalog${deltas ? ` and ${deltas} student change${deltas === 1 ? '' : 's'} to it are` : ' is'} removed.</span></label></fieldset>`;
    }
    body = `<h3>5 · Load the catalog</h3>
      <label class="field-label">Name on screen <input id="wz-name" class="lv-input" value="${escHtml(W.name)}" maxlength="40"/></label><p class="wz-tip">Avoid the customer's name.</p>
      ${cmp}
      <div class="wz-label">What happens</div>
      <ul class="wz-list"><li>${n.toLocaleString()} items are added to L-BOSS. The lanes get them with <strong>Deploy all changes</strong>, as on a real site.</li><li>The ${state.posDb.plus.filter(p => p.cat !== 1).length} demo items stay. Lessons always use the demo items.</li><li>Free practice uses the store catalog. You can switch back in Settings.</li></ul>
      <div class="trainer-note"><span class="trainer-tag">Trainer</span><span>Real equivalent: on a real site the item file is already in L-BOSS. Dealers move catalogs with an export or a FileMaint backup (PG p.111, p.115).</span></div>${err}`;
    next = `<button class="lv-btn lv-btn-primary" ${W.busy ? 'disabled' : ''} onclick="wzLoad()">${W.busy ? 'Saving to this PC…' : CAT && W.mode === 'update' ? 'Update catalog' : 'Load catalog'}</button>`;
  } else {
    body = `<h3>✓ Catalog loaded</h3><p class="wz-lead">"${escHtml(CAT.meta.name)}": ${CAT.rows.length.toLocaleString()} items. Free practice now uses it.</p>
      <div class="trainer-note"><span class="trainer-tag">Trainer</span><span>The items are in L-BOSS now. The registers sell them after <strong>Events/Tasks → Deploy all changes</strong>. Until then a store item scanned at a lane is not found there, the same as a real item that was never sent.</span></div>
      ${W.saved === 'session' ? '<div class="wz-error" role="alert">This browser cannot keep the catalog. It works until you close the app. Load the file again next time.</div>' : ''}
      <div class="wz-row"><button class="lv-btn lv-btn-primary" onclick="W=null; switchView('lboss'); lbossSub('tasks')">Open L-BOSS Events/Tasks</button><button class="lv-btn" onclick="W=null; switchView('lpos')">Open L-POS</button><button class="lv-btn" onclick="W=null; switchView('lboss'); lbossSub('maint')">Open the L-BOSS PLU list</button><button class="lv-btn" onclick="openLbossExport()">Make L-BOSS import file…</button><button class="lv-btn" onclick="closeCatalogWizard(); openTrainerTools()">Back to Trainer tools</button></div>`;
  }
  box.innerHTML = `<div class="wz-card-frame">
    <div class="wz-head"><button class="lv-btn lv-btn-sm" onclick="closeCatalogWizard()">◄ Back</button><span class="trainer-tag">Trainer</span><strong>Load a store catalog</strong></div>
    ${stepper}<div class="wz-body">${body}</div>
    <div class="wz-foot"><span class="wz-privacy">🔒 This file stays on this PC. It is not sent anywhere and not saved in progress.</span>
      ${st < 5 ? `<span class="wz-actions"><button class="lv-btn" onclick="closeCatalogWizard()">Cancel</button>${st > 0 ? `<button class="lv-btn" onclick="wzGo(${st - 1})">Back</button>` : ''}${next}</span>` : ''}</div></div>`;
}
window.renderCatalogWizard = renderCatalogWizard;
window.wzSaveReport = function() {
  const { rows, chk } = W.result;
  const txt = [`Catalog check report (${new Date().toISOString().slice(0, 10)})`, `Rows read: ${W.det.data.length}`, `Items ready: ${rows.length}`, '',
    `Skipped (not a number): ${chk.skipped.length}`, `Duplicate PLU: ${chk.dup.length} ${chk.dup.join(' ')}`, `PLU at zero price in level 1: ${chk.zero.length} ${chk.zero.join(' ')}`,
    `No sub-department: ${chk.noSdp.length} ${chk.noSdp.join(' ')}`, `Description empty or over 40: ${chk.longDesc.length} ${chk.longDesc.join(' ')}`, `PLU price over 100.00: ${chk.over100.length} ${chk.over100.join(' ')}`].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'catalog-check-report.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// ---------- L-BOSS import file export (.csv + .hdr) ----------
// Writes the loaded catalog as a data file plus a matching header, in the shape PG p.107-110 describes.
// Field numbers marked Verified come from the manuals (item-import-plan-expert.md §1.4). The rest are
// PLACEHOLDERS until the supervisor sends the ServDic rows; the header says so and must not be loaded yet.
const LB_EXPORT_NAME = 'STOREPLU';
const LB_EXPORT_FIELDS = [   // [column, field in the header, verified?, value]
  ['PLU / UPC',        'F01',  true,  r => r.f01],
  ['Description',      'F02',  true,  r => r.desc],
  ['Sub-department',   'F04',  true,  r => r.sdp || 99],
  ['Price',            'F30',  true,  r => r.price.toFixed(2)],
  ['Price quantity',   'F31',  true,  r => r.qty],
  ['POS description',  'TBC_POS_DESC',   false, r => r.posDesc],
  ['Vendor SKU',       'TBC_VENDOR_SKU', false, r => r.sku],
  ['Tax 1',            'TBC_TAX1',       false, r => r.tax1 ? 1 : 0],
  ['Tax 2',            'TBC_TAX2',       false, r => r.tax2 ? 1 : 0],
  ['Scale item',       'TBC_SCALE',      false, r => r.scale ? 1 : 0]
];
function csvCell(v) { const t = String(v == null ? '' : v); return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
// Catalog rows with the trainees' L-BOSS edits (price, description, tax) applied on top.
function lbossExportRows() {
  const edits = new Map(state.lbossDb.plus.filter(p => p.cat === 1).map(p => [p.plu, p]));
  return CAT.rows.map((row, i) => {
    const it = catalogItemAt(i), e = edits.get(it.plu), sd = CAT.subDepts.get(String(it.sdp)) || {};
    const src = e || it, qty = src.lqdQty > 1 ? src.lqdQty : 1;
    return { f01: String(row[0]), desc: (e && e.desc) || it.desc, posDesc: (e && e.posDesc) || it.posDesc, sdp: src.sdp, sku: it.vendorSku,
      qty, price: qty > 1 && src.lqdPrice != null ? +src.lqdPrice : +src.price, tax1: !!src.tax1, tax2: !!src.tax2, scale: !!(src.scalable || sd.scale) };
  });
}
function lbossExportFiles() {
  const rows = lbossExportRows(), today = new Date().toISOString().slice(0, 10);
  const csv = rows.map(r => LB_EXPORT_FIELDS.map(f => csvCell(f[3](r))).join(',')).join('\r\n') + '\r\n';
  const width = { F01: 'CHAR(20)@STRIP(\' \')', F02: 'CHAR(40)', F04: 'NUMBER(4)@DEF(\'99\')', F30: 'NUMBER(8)', F31: 'NUMBER(5)' };
  const cols = LB_EXPORT_FIELDS.map(f => '  ' + f[1] + ' ' + (width[f[1]] || 'CHAR(40)') + ',' + (f[2] ? '' : '   /* PLACEHOLDER: real field number not confirmed */'));
  const hdr = [
    `/* ${LB_EXPORT_NAME}.hdr  made by LogiVision Training Studio on ${today}`,
    `   Data file: ${LB_EXPORT_NAME}.csv, ${rows.length} items, price level 1.`,
    '',
    '   !!! DRAFT: DO NOT LOAD INTO A REAL L-BOSS YET !!!',
    '   Fields named TBC_... are placeholders. Replace them with the real field numbers',
    '   from this store\'s \\LBOSS\\ServDic.csv (ask the supervisor), or delete those',
    '   columns from both files. Also to confirm: whether F30 takes dollars (2.49) or',
    '   cents (249), whether CSV text in "quotes" is accepted, and the HEADER_DCT line.',
    '',
    '   Rule (PG p.107): put the .csv in \\LBOSS\\Office\\Inbox and this .hdr in',
    '   \\LBOSS\\Office\\Import, then clear the archive bit on the .csv.',
    '   Adds new items and updates existing ones by PLU (F01). Nothing is deleted. */',
    '@STYLE(\'CSV\');',
    'CREATE TABLE ITEM_CHG(',
    cols.join('\r\n'),
    '  F126 CHAR(0)@VAL(\'1\'),',
    '  F1001 CHAR(0)@VAL(\'1\'),',
    '  PRIMARY KEY(F01));',
    'INSERT INTO ITEM_CHG VALUES',
    '@FILEDATA',
    ';',
    '@UPDATE_VIEW(ADD,obj_tab,ITEM_CHG);',
    '@UPDATE_VIEW(ADD,pos_tab,ITEM_CHG);',
    '@UPDATE_VIEW(ADD,price_tab,ITEM_CHG);',
    'DROP TABLE ITEM_CHG;'
  ].join('\r\n') + '\r\n';
  return { csv, hdr, count: rows.length, placeholders: LB_EXPORT_FIELDS.filter(f => !f[2]).length };
}
function saveTextFile(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
window.openLbossExport = function() {
  if (!CAT) return showToast('Load a store catalog first.');
  const ph = LB_EXPORT_FIELDS.filter(f => !f[2]);
  openModal('Make an L-BOSS import file', `<p class="u-mt0">Saves <strong>${LB_EXPORT_NAME}.csv</strong> (${CAT.rows.length.toLocaleString()} items) and <strong>${LB_EXPORT_NAME}.hdr</strong> to your Downloads folder. Edits made in L-BOSS Maintenance are included.</p>
    <div class="wz-error" role="alert"><strong>Draft: do not load it into a real L-BOSS yet.</strong> ${ph.length} columns use placeholder field names (${ph.map(f => escHtml(f[0])).join(', ')}). They need the real field numbers from the store's ServDic.csv, which we are waiting on from the supervisor.</div>
    <table class="wz-table u-my10"><tr><th>Column</th><th>Field</th><th></th></tr>${LB_EXPORT_FIELDS.map(f => `<tr><td>${escHtml(f[0])}</td><td><code>${escHtml(f[1])}</code></td><td>${f[2] ? '✓ From the manual' : '⚠ Placeholder'}</td></tr>`).join('')}</table>
    <div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="saveLbossExport()">Save both files</button></div>`);
};
window.saveLbossExport = function() {
  const x = lbossExportFiles();
  saveTextFile(LB_EXPORT_NAME + '.csv', x.csv);
  setTimeout(() => saveTextFile(LB_EXPORT_NAME + '.hdr', x.hdr), 300);
  closeModal(); showToast(`Saved ${LB_EXPORT_NAME}.csv (${x.count.toLocaleString()} items) and ${LB_EXPORT_NAME}.hdr. Draft: placeholder field names.`);
};

// ---------- Settings block + switching + removing (UX2) ----------
function catalogSettingsHtml() {
  // Students see plain text, not a field (design review F21); loading a catalog is a trainer task.
  if (!CAT) return `<p class="u-muted-sm u-mt0">Practice items: the demo store (${state.posDb.plus.filter(p => p.cat !== 1).length} items). Your trainer can load a real store's items for free practice.</p>`;
  const on = state.catalogOn !== false;
  return `<fieldset class="wz-mode compact"><legend>Practice catalog <span class="trainer-tag">Trainer</span></legend>
    <label><input type="radio" name="set-cat" ${on ? '' : 'checked'} onchange="setCatalogOn(false)"/> Demo store</label>
    <label><input type="radio" name="set-cat" ${on ? 'checked' : ''} onchange="setCatalogOn(true)"/> ${escHtml(CAT.meta.name)}: ${CAT.rows.length.toLocaleString()} items, loaded ${escHtml(CAT.meta.loadedAt)}</label>
    <div class="u-muted-sm">Lessons always use the demo store.</div>
    <div style="display:flex; gap:6px; flex-wrap:wrap;"><button class="lv-btn lv-btn-sm" onclick="openLbossExport()">Make L-BOSS import file…</button><button class="lv-btn lv-btn-sm lv-btn-danger" onclick="confirmRemoveCatalog()">Remove store catalog from this PC</button></div></fieldset>`;
}
window.setCatalogOn = function(on) { state.catalogOn = on; emit('catalog_switched', { active: on ? 'store' : 'demo' }); saveState(); refreshCatalogUi(); showToast(on ? `Free practice now uses "${CAT.meta.name}".` : 'Free practice now uses the demo store.'); };
window.confirmRemoveCatalog = function() {
  openModal('Remove the store catalog?', `<p class="u-mt0">Remove the store catalog from this PC? This cannot be undone. Your progress is kept.</p><div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-danger" onclick="removeCatalog()">Remove</button></div>`);
};
window.removeCatalog = async function() {
  await deleteCatalog(); CAT = null; state.catalogRef = null;
  state.lbossDb.plus = state.lbossDb.plus.filter(p => p.cat !== 1); state.posDb.plus = state.posDb.plus.filter(p => p.cat !== 1);
  emit('catalog_removed', {}); closeModal(); saveState(); refreshCatalogUi(); showToast('Store catalog removed from this PC.');
};

// ---------- Catalog chip (UX3): store bar + Trainer button ----------
// The "not on this lane yet" warning is for trainers (and a PC nobody signed in on); trainees just see the catalog,
// since loading and deploying it is the trainer's job (design fix, 17 Dec).
function catalogWarnShown() { return catalogWaitingDeploy() && !(typeof signedRole === 'function' && signedRole() === 'student'); }
function catalogChipText(short) {
  if (catalogSuspended && L) return 'Catalog: Demo (lesson)';
  if (!CAT || state.catalogOn === false) return 'Catalog: Demo store';
  const wait = catalogWarnShown();   // IM8: in L-BOSS, not yet on the lane you are at (trainers only)
  return short ? `Catalog (${CAT.rows.length.toLocaleString()})${wait ? ' ⚠ not on lane yet' : ''}` : `Catalog: ${CAT.meta.name}, ${CAT.rows.length.toLocaleString()} items${wait ? ' (in L-BOSS; not on this lane until Deploy all changes)' : ''}`;
}

// ---------- L-BOSS PLU list: Find + 200-row pages (IM9) ----------
const pluFind = { q: '', page: 0 };
const PLU_PAGE = 200;
function pluListHtml() {
  const q = pluFind.q.trim().toLowerCase();
  const demo = state.lbossDb.plus.filter(p => (p.cat !== 1 || catalogActive())).filter(p => !q || p.plu.startsWith(q) || String(p.upc || '').startsWith(q) || String(p.desc).toLowerCase().includes(q));
  const have = new Set(state.lbossDb.plus.map(p => p.plu));
  const catTotal = catalogActive() ? catalogCount(q) : 0;
  const total = demo.length + catTotal, pages = Math.max(1, Math.ceil(total / PLU_PAGE));
  pluFind.page = Math.min(pluFind.page, pages - 1);
  const start = pluFind.page * PLU_PAGE;
  let list = demo.slice(start, start + PLU_PAGE);
  if (list.length < PLU_PAGE && catTotal) list = list.concat(catalogSearch(q, start + PLU_PAGE - demo.length + have.size).filter(p => !have.has(p.plu)).slice(Math.max(0, start - demo.length), Math.max(0, start - demo.length) + PLU_PAGE - list.length));
  const row = p => `<div style="padding:6px 8px; border-bottom:1px solid #cbd5e1; cursor:pointer; font-size:12px;" onclick="loadPluEdit('${p.plu}')"><div><strong>${p.plu}</strong> - ${escHtml(p.desc)} <span style="float:right; font-weight:700; color:#0a246a;">${fmtMoney(p.price)}</span></div><div style="font-size:10.5px; color:#475569;">UPC: ${escHtml(p.upc)} | Sold: <strong>${p.soldQty || 0}</strong> | Stk: ${p.stock ?? 50}${p.cat ? ' | Sdp ' + (p.sdp || '—') : ''}</div></div>`;
  const pager = total > PLU_PAGE ? `<div class="plu-pager">Rows ${start + 1}–${Math.min(total, start + PLU_PAGE)} of ${total.toLocaleString()} <button class="win-btn" ${pluFind.page ? '' : 'disabled'} onclick="pluPage(-1)">◄ Prev</button> Page ${pluFind.page + 1} of ${pages} <button class="win-btn" ${pluFind.page < pages - 1 ? '' : 'disabled'} onclick="pluPage(1)">Next ►</button></div>` : '';
  const note = catalogActive() ? `<div class="plu-pager trainer-aid" title="Trainer aid">Trainer: the list and Find are a shortcut for big catalogs. Real L-BOSS Maintenance opens one record at a time.</div>` : '';
  return `<div class="plu-find"><input id="plu-find-q" class="win-input" placeholder="Find: PLU, UPC or description" value="${escHtml(pluFind.q)}" onkeydown="if(event.key==='Enter') pluFindGo()"/><button class="win-btn" onclick="pluFindGo()">Find</button></div>
    <div class="win-inset" style="max-height:330px; overflow:auto;">${list.length ? list.map(row).join('') : `<div style="padding:8px; font-size:12px;">No items match '${escHtml(pluFind.q)}'. Try fewer letters, or search by PLU.</div>`}</div>${pager}${note}`;
}
window.pluFindGo = function() { pluFind.q = document.getElementById('plu-find-q').value; pluFind.page = 0; renderLbossSub(); setTimeout(() => { const el = document.getElementById('plu-find-q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 0); };
window.pluPage = function(d) { pluFind.page += d; renderLbossSub(); };

// Item picker for Entry and Price Batches (IM9): with a big store catalog a drop-down cannot list every item,
// so these screens get Find…, which searches the demo items and the catalog (first 50 matches).
// Only shown while a catalog is in use; with the demo store the screens are unchanged.
let pickerTarget = null;
window.openItemPicker = function(inputId) {
  pickerTarget = inputId;
  openModal('Find item', `<div class="plu-find"><input id="pick-q" class="win-input" placeholder="PLU, UPC or description" onkeydown="if(event.key==='Enter') renderItemPicker()" oninput="renderItemPicker()"/></div>
    <div id="pick-list" class="win-inset" style="max-height:330px; overflow:auto;"></div>`);
  renderItemPicker(); setTimeout(() => { const q = document.getElementById('pick-q'); if (q) q.focus(); }, 30);
};
window.renderItemPicker = function() {
  const box = document.getElementById('pick-list'); if (!box) return;
  const q = (document.getElementById('pick-q') || {}).value || '', ql = q.trim().toLowerCase();
  const demo = state.lbossDb.plus.filter(p => (p.cat !== 1 || catalogActive()) && (!ql || p.plu.startsWith(ql) || String(p.upc || '').startsWith(ql) || String(p.desc).toLowerCase().includes(ql)));
  const have = new Set(demo.map(p => p.plu));
  const list = demo.slice(0, 50).concat(catalogSearch(ql, 60).filter(p => !have.has(p.plu))).slice(0, 50);
  box.innerHTML = list.length ? list.map(p => `<div style="padding:6px 8px; border-bottom:1px solid #cbd5e1; cursor:pointer; font-size:12px;" onclick="pickItem('${escHtml(p.plu)}')"><strong>${escHtml(p.plu)}</strong> - ${escHtml(p.desc)} <span style="float:right; font-weight:700; color:#0a246a;">${fmtMoney(p.price)}</span></div>`).join('')
    : `<div style="padding:8px; font-size:12px;">No items match '${escHtml(q)}'. Try fewer letters, or search by PLU.</div>`;
};
window.pickItem = function(plu) {
  adoptCatalogItem(String(plu));   // a catalog item becomes an L-BOSS record (a delta), so Entry and Batches can use it
  closeModal();
  const f = document.getElementById(pickerTarget); if (f) { f.value = plu; f.focus(); }
};

// Shelf of store items (UX3): with a catalog in use, a "Shelf: store items" chip at the end of the quick-scan chips
// opens 8 random store items (Shuffle for more), or the ones matching a search and sub-department. Click or scan = ring up.
const storeShelf = { q: '', sdp: '', seed: [] };
function renderStoreShelfChip() {
  const box = document.querySelector('#view-lpos .scan-chips'); if (!box) return;
  let chip = document.getElementById('chip-store-shelf');
  const on = typeof laneCatalogActive === 'function' && laneCatalogActive();
  if (!on) { if (chip) chip.remove(); return; }
  if (!chip) { chip = document.createElement('button'); chip.id = 'chip-store-shelf'; chip.className = 'scan-chip trainer-aid'; chip.onclick = () => openStoreShelf(); box.appendChild(chip); }
  chip.innerHTML = '<span class="trainer-tag">Training aid</span> Shelf: store items ▸';
}
function storeShelfItems() {
  const q = storeShelf.q.trim().toLowerCase(), sdp = storeShelf.sdp;
  const inSdp = p => !sdp || String(p.sdp) === sdp;
  if (q) return catalogSearch(q, 400).filter(inSdp).slice(0, 12);
  if (!storeShelf.seed.length) {
    const idx = []; for (let i = 0; i < CAT.rows.length; i++) if (!sdp || String(CAT.rows[i][3]) === sdp) idx.push(i);
    for (let n = 0; n < 8 && idx.length; n++) storeShelf.seed.push(idx.splice(Math.floor(Math.random() * idx.length), 1)[0]);
  }
  return storeShelf.seed.map(i => catalogItemAt(i));
}
window.openStoreShelf = function() {
  if (!laneCatalogActive()) return;
  const sdps = [...CAT.subDepts.values()].sort((a, b) => (+a.no) - (+b.no));
  openModal(`Shelf: ${CAT.meta.name}`, `<div id="barcode-shelf" class="lv-toolbar" style="margin-bottom:10px; gap:8px; flex-wrap:wrap;">
      <span class="trainer-tag">Training aid</span>
      <input id="ss-q" class="lv-input" style="flex:1; min-width:180px;" placeholder="Search: PLU or description" value="${escHtml(storeShelf.q)}" oninput="storeShelf.q = this.value; renderStoreShelf()"/>
      <select id="ss-sdp" class="lv-select" style="width:auto;" onchange="storeShelf.sdp = this.value; storeShelf.seed = []; renderStoreShelf()"><option value="">All sub-departments</option>${sdps.map(s => `<option value="${escHtml(String(s.no))}" ${String(s.no) === storeShelf.sdp ? 'selected' : ''}>${escHtml(String(s.no))} — ${escHtml(s.name || s.dept || '')}</option>`).join('')}</select>
      <button class="lv-btn lv-btn-sm" onclick="storeShelf.seed = []; renderStoreShelf()">Shuffle</button>
    </div><div id="ss-grid" class="barcode-grid"></div>`);
  renderStoreShelf();
};
window.renderStoreShelf = function() {
  const grid = document.getElementById('ss-grid'); if (!grid) return;
  const items = storeShelfItems();
  grid.innerHTML = items.length ? items.map(p => { const bc = p.upc || p.plu;
    return `<div class="barcode-card"><div style="display:flex; justify-content:space-between; align-items:center; gap:6px;"><strong style="font-size:12px;">${escHtml(p.desc)}</strong><span class="badge badge-blue">${fmtMoney(p.price)}</span></div>
      ${renderBarcodeSvg(bc)}<div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--muted);"><span>PLU ${escHtml(p.plu)}</span><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="closeModal(); processBarcodeScan('${escHtml(bc)}')">Scan</button></div></div>`; }).join('')
    : `<p class="u-muted">No store items match. Try fewer letters, or another sub-department.</p>`;
};

// Editing a catalog item copies it into L-BOSS first (a delta).
(function () { const orig = window.loadPluEdit; window.loadPluEdit = function(id) { adoptCatalogItem(String(id)); return orig(id); }; })();

// Start-up: bring back a stored catalog.
loadStoredCatalog();
