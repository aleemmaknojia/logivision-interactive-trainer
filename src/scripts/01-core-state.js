// Store tax profiles. Tax 1 / Tax 2 keep their L-POS key names; captions use the province's tax names.
// Manitoba is the default (owner decision, Dec 2026): GST 5% + PST 7%, PST charged on the price before GST.
// The supervisor (18 Dec 2026) calls Tax 2 "PST" and made every item taxable for training: no zero-rated items.
const TAX_PRESETS = {
  MB: { label: 'Manitoba', t1: { name: 'GST', rate: 0.05 }, t2: { name: 'PST', rate: 0.07 } },
  SK: { label: 'Saskatchewan', t1: { name: 'GST', rate: 0.05 }, t2: { name: 'PST', rate: 0.06 } },
  BC: { label: 'British Columbia', t1: { name: 'GST', rate: 0.05 }, t2: { name: 'PST', rate: 0.07 } },
  QC: { label: 'Quebec', t1: { name: 'GST', rate: 0.05 }, t2: { name: 'QST', rate: 0.09975 } },
  AB: { label: 'Alberta', t1: { name: 'GST', rate: 0.05 }, t2: { name: '(none)', rate: 0 } },
  ON: { label: 'Ontario (HST)', t1: { name: 'HST', rate: 0.13 }, t2: { name: '(none)', rate: 0 } }
};
function taxProfile() { return TAX_PRESETS[state.taxProvince] || TAX_PRESETS.MB; }
// Demo item tax flags (tax1 = GST/HST, tax2 = provincial). Schema v2 had zero-rated groceries and a GST-only
// chocolate bar; since v3 (supervisor, 18 Dec 2026) every item pays both taxes.
const CANADA_TAX_FLAGS = { '10': [true, true], '15': [true, false] };   // v2 only, kept for the v1 → v2 step
const SCHEMA_VERSION = 3;

// levels: extra price levels (PG §3, the price level table). Level 1 is price. Rung with Alt-F5 on L-POS.
const DEFAULT_PLUS = [
  { plu: '1', upc: '000000000001', desc: 'OREO COOKIES', price: 2.99, salePrice: null, cost: 1.75, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [], levels: { 2: 2.69 } },
  { plu: '2', upc: '000000000002', desc: "UNCLE BEN'S RICE", price: 2.79, salePrice: null, cost: 1.60, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [], levels: { 2: 2.49 } },
  { plu: '3', upc: '000000000003', desc: 'PREMIUM PLUS SODA BISCUITS', price: 2.19, salePrice: null, cost: 1.30, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: 'PROMO88 $2.19', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '4', upc: '000000000004', desc: 'IGA SALAD DRESSING', price: 3.49, salePrice: null, cost: 2.10, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '5', upc: '000000000005', desc: 'IDEAL CREAM CORN', price: 1.29, salePrice: null, cost: 0.75, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '10', upc: '000000000010', desc: 'KODAK FILM 35MM BW 24 EXP.', price: 7.59, salePrice: null, cost: 4.50, dept: 'Grocery Taxable', tax1: true, tax2: true, fs: false, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '11', upc: '000000000011', desc: 'BOTTLED WATER 24PK', price: 4.99, salePrice: null, cost: 2.80, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 1.20, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '12', upc: '000000000012', desc: 'FRESH BANANAS (LB)', price: 0.69, salePrice: null, cost: 0.35, dept: 'Produce', tax1: true, tax2: true, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: true, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '15', upc: '000000000015', desc: 'CHOCOLATE BAR (NO DISC)', price: 1.50, salePrice: null, cost: 0.80, dept: 'Confectionary', tax1: true, tax2: true, fs: false, wic: false, disc: false, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '20', upc: '000000000020', desc: '2% MILK 4L', price: 5.49, salePrice: null, cost: 3.90, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [], levels: { 2: 4.99 } },
  { plu: '6489057600', upc: '6489057600', desc: 'CAMPBELL TOMATO SOUP CAN', price: 1.89, salePrice: null, cost: 1.05, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: ['064890576007'] },
  { plu: '54900', upc: '054900', desc: 'FRESH SIRLOIN STEAK (MEAT)', price: 3.99, salePrice: null, cost: 2.20, dept: 'Meat', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] }
];
const DEFAULT_OPS = [
  { id: '2', name: 'Cashier', printName: 'Cashier 2', pass: '2', level: 2, target: 'PAL' },
  { id: '3', name: 'Clerk', printName: 'Clerk 3', pass: '3', level: 3, target: 'PAL' },
  { id: '4', name: 'Assistant', printName: 'Asst Mgr', pass: '4', level: 4, target: 'PAL' },
  { id: '5', name: 'Manager', printName: 'Manager 5', pass: '5', level: 5, target: 'PAL' },
  { id: '6', name: 'Owner', printName: 'Owner', pass: '', level: 6, target: 'PAL' },
  { id: '7', name: 'Programmer', printName: 'Programmer', pass: '7', level: 7, target: 'PAL' }
];
const DEFAULT_CLIENTS = [
  { id: '1', name: 'Logivision', address: '210 Laurier, Beloeil', balance: 45.00, limit: 500.00, points: 120, risk: 1, level: 1, contactReq: true, contacts: ['Marc Tremblay', 'Sophie Gagnon', 'Tech Support'] },
  { id: '3344556', name: 'Joe Black', address: '1244 Main Street, Smallville', balance: 120.00, limit: 300.00, points: 40, risk: 1, level: 1, contactReq: false, contacts: ['Joe Black'] }
];
const DEFAULT_SERVDIC = [
  ['F01', 'PLU / Item Number'], ['F02', 'Item Description'], ['F27', 'Vendor Number'],
  ['F30', 'Regular Price'], ['F31', 'Price Method'], ['F64', 'Movement Quantity'],
  ['F65', 'Movement Amount'], ['F67', 'Movement Weight'], ['F113', 'Active Price Desc / {INV} Flag'],
  ['F126', 'Price Level / Inv Ref#'], ['F254', 'Movement Date'], ['F1000', 'Target Group'],
  ['F1031', 'Movement Period Type'], ['F1034', 'Totalizer Number'], ['F1039', 'Totalizer Descriptor'],
  ['F1056', 'Store Number'], ['F1057', 'Terminal Number'], ['F1126', 'Operator Level'],
  ['F1127', 'Operator Name'], ['F1185', 'Operator Number']
];

// Lane 002 (plan P4.2). The lane on screen keeps its data in the usual state fields (posDb, lane, posOutbox...);
// the other lane's copy waits in parkedLanes until the learner walks to it (swapLane, 14-store.js).
function makeParkedLane(posDb) {
  return { posDb: JSON.parse(JSON.stringify(posDb)), lane: { posRunning: true, inbox: [] }, posOutbox: [], laneJournal: [], networkDown: false, localOutbox: [],
    drawerTotals: { Cash: 200.00, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 } };
}
function createInitialState() {
  const s = createInitialStateBase();
  s.activeLane = '001'; s.parkedLanes = { '002': makeParkedLane(s.posDb) }; s.ckAligned = true;
  return s;
}
function createInitialStateBase() {
  return {
    schemaVersion: SCHEMA_VERSION, taxProvince: 'MB', learner: null, learning: { current: null, results: {} }, flags: {}, heldSales: [], holdSeq: 1,
    demoMode: false, demoSalesTotal: 0, networkDown: false, lbossOpen: true, lbossLevel: 7, lbossUser: 'Programmer',
    pollingStopped: false, autoPoll: true, scannerBeep: true, scannerExtend: false, cashCompulsoryTender: false, priceModifyUpdatesBackOffice: false, refundPriceConfirm: false, couponMultiplier: 2, cashShortcutKey: 'F1', receiptOn: true, invoiceNum: 70,
    securityRules: { Maintenance: { access: 2, modify: 0, addDel: 0 }, Items: { access: 3, modify: 5, addDel: 5 }, Department: { access: 2, modify: 4, addDel: 4 }, Client: { access: 2, modify: 5, addDel: 0 } },
    securityTested: false,
    lbossDb: {
      plus: JSON.parse(JSON.stringify(DEFAULT_PLUS)), ops: JSON.parse(JSON.stringify(DEFAULT_OPS)), clients: JSON.parse(JSON.stringify(DEFAULT_CLIENTS)),
      batches: [{ id: 'B01', name: 'Weekend Snack Flyer', plu: '1', promoPrice: 2.49, active: true }],
      functions: [
        { fct: 101, name: 'Cash', dc: 'D', tlzr: 101 }, { fct: 103, name: 'Check', dc: 'D', tlzr: 103 },
        { fct: 650, name: 'Refund', dc: 'C', tlzr: 3011 }, { fct: 8053, name: 'Pickup', dc: 'C', tlzr: 8053 },
        { fct: 8052, name: 'Loan', dc: 'D', tlzr: 8052 }, { fct: 990, name: 'Bottle Return (Demo Unlinked)', dc: 'C', tlzr: null }
      ],
      terminals: [
        { store: '001', term: '001', desc: 'Terminal 1', inbox: '\\\\Pos01\\C\\Inbox\\', outbox: '\\\\Pos01\\C\\Outbox\\', groups: ['PAL', 'RAL', 'XAL', '001'] },
        { store: '001', term: '002', desc: 'Terminal 2', inbox: '\\\\Pos02\\C\\Inbox\\', outbox: '\\\\Pos02\\C\\Outbox\\', groups: ['PAL', 'RAL', 'XAL', '002'] },
        { store: '001', term: '901', desc: 'Store Office', inbox: '', outbox: '', groups: ['RAL', '901'] }
      ],
      posSetupGroups: { PAL: ['Advertisement', 'Drawer', 'Functions', 'General', 'Keyboard', 'Printers', 'Scanner'], '001': ['Printers'], '002': [] },
      adjTypes: ['Damaged', 'Return', 'Gift', 'Broken']
    },
    posDb: { plus: JSON.parse(JSON.stringify(DEFAULT_PLUS)), ops: JSON.parse(JSON.stringify(DEFAULT_OPS)), clients: JSON.parse(JSON.stringify(DEFAULT_CLIENTS)), cashCompulsoryTender: false },
    drawerTotals: { Cash: 200.00, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 },
    pendingDeployItems: [], pendingPosSetupDeploy: false,
    // Phase 2 store model (plan §5.2): records posted in L-BOSS wait here until Send to register / Deploy all.
    pendingOps: [], pendingClients: [], pendingBatchPlus: [],
    localOutbox: [],                            // L-BOSS Local Outbox: packages for a lane it cannot reach (PG §13.1.1)
    lane: { posRunning: true, inbox: [] },      // Lane 001: register Inbox fills while the L-POS program is not running
    laneJournal: [],                            // the lane's own journal; ejLog is the copy L-BOSS collected
    bossDrawer: null, declarations: [],         // end of day: drawer totals L-BOSS collected by polling, and posted media declarations
    scannerRules: [
      { raw: 'A06489057600', keyLen: 0, pluStart: 0, pluLen: 0, priceLen: 0, type: 'UPCA' },
      { raw: '20549000399', keyLen: 1, pluStart: 1, pluLen: 6, priceLen: 4, type: 'UPC2' }
    ],
    importInboxFile: null, importedOk: false, batchBestPriceApplied: false, drawerOpsDone: false,
    posOutbox: [], localInbox: [], unprocessed: [], urgentMsgs: [], normalMsgs: ['System initialized cleanly. Ready for transactions.'],
    mailslotLog: ['10:12:07.680 Mailslot received: 00190111ACT,BackOffice', '10:12:08.110 Send Key MailSlot', '10:12:08.320 Mailslot received: Key info'],
    pollingLog: ['10:12:09.000 Opening files...', '10:12:12.370 Polling 001 001'],
    loLog: [], ejLog: [], invLog: [],
    formObjects: [
      { id: 'lbl1', type: 'Label', color: '#fde047', text: 'Cashier Sales Report', bold: true, cond: 'All pages', formula: '' },
      { id: 'fld1', type: 'Field', color: '#4ade80', text: 'F1185 / F65', bold: false, cond: 'All pages', formula: 'FMT(F65=#.##)' },
      { id: 'prm1', type: 'Prompt', color: '#38bdf8', text: '@DATE1..@DATE2', bold: false, cond: 'First page', formula: '' },
      { id: 'grp1', type: 'Graphic', color: '#0f172a', text: 'Logo Frame (.bmp only)', bold: false, cond: 'All pages', formula: 'FMT(F01=LBL.UPCA)' }
    ],
    stagingChecks: {}, stagingVerified: false, missionsDone: {}
  };
}

function migrateState(s) {
  if (typeof s.autoPoll !== 'boolean') s.autoPoll = true;
  if (typeof s.scannerBeep !== 'boolean') s.scannerBeep = true;
  if (typeof s.scannerExtend !== 'boolean') s.scannerExtend = false;
  const fixPlus = (arr) => (arr || []).forEach(p => {
    if (typeof p.stock !== 'number') p.stock = 50;
    if (typeof p.soldQty !== 'number') p.soldQty = 0;
    if (typeof p.soldAmt !== 'number') p.soldAmt = 0;
    if (!Array.isArray(p.aliases)) p.aliases = p.plu === '6489057600' ? ['064890576007'] : [];
    if (!p.levels && defLevels[p.plu]) p.levels = Object.assign({}, defLevels[p.plu]);   // price levels, added Dec 2026
  });
  const defLevels = Object.fromEntries(DEFAULT_PLUS.filter(p => p.levels).map(p => [p.plu, p.levels]));
  if (s.lbossDb) fixPlus(s.lbossDb.plus);
  if (s.posDb) fixPlus(s.posDb.plus);
  Object.values(s.parkedLanes || {}).forEach(pl => { if (pl && pl.posDb) fixPlus(pl.posDb.plus); });
  if ((s.schemaVersion || 1) < 2) {
    // v2: Canadian tax flags on demo items, fixed UPC-2 rule, event flags, learner profile, saved held sales.
    const defaults = new Set(DEFAULT_PLUS.map(p => p.plu));
    [s.lbossDb && s.lbossDb.plus, s.posDb && s.posDb.plus].forEach(arr => (arr || []).forEach(p => {
      if (!defaults.has(p.plu)) return;
      const f = CANADA_TAX_FLAGS[p.plu] || [false, false]; p.tax1 = f[0]; p.tax2 = f[1];
    }));
    const r = (s.scannerRules || []).find(x => x.type === 'UPC2');
    if (r && r.pluLen === 5 && r.priceLen === 5) { r.pluLen = 6; r.priceLen = 4; }
    s.demoMode = false; // Sentinel key is the default; the demo licence is a trainer switch.
    s.schemaVersion = 2;
  }
  if (s.schemaVersion < 3) {
    // v3 (supervisor, 18 Dec 2026): every item pays GST 5% + PST 7%, for training. Applies to every saved item list.
    const all = [s.lbossDb && s.lbossDb.plus, s.posDb && s.posDb.plus];
    Object.values(s.parkedLanes || {}).forEach(pl => all.push(pl && pl.posDb && pl.posDb.plus));
    all.forEach(arr => (arr || []).forEach(p => { p.tax1 = true; p.tax2 = true; }));
    s.schemaVersion = 3;
  }
  if (!s.taxProvince) s.taxProvince = 'MB';
  if (!s.flags || typeof s.flags !== 'object') s.flags = {};
  if (s.learner === undefined) s.learner = null;
  if (!s.learning || !s.learning.results) s.learning = { current: null, results: {} };
  if (!Array.isArray(s.heldSales)) s.heldSales = [];
  ['pendingOps', 'pendingClients', 'pendingBatchPlus', 'localOutbox'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  if (!s.lane || !Array.isArray(s.lane.inbox)) s.lane = { posRunning: true, inbox: [] };
  if (!Array.isArray(s.laneJournal)) s.laneJournal = JSON.parse(JSON.stringify(s.ejLog || []));
  if (typeof s.holdSeq !== 'number') s.holdSeq = 1;
  if (s.bossDrawer === undefined) s.bossDrawer = null;
  if (!Array.isArray(s.declarations)) s.declarations = [];
  if (!s.activeLane) s.activeLane = '001';
  if (!s.parkedLanes || typeof s.parkedLanes !== 'object') s.parkedLanes = {};
  if (s.activeLane === '001' && !s.parkedLanes['002']) s.parkedLanes['002'] = makeParkedLane(s.posDb);
  if (!s.ckAligned) {   // once: older saves dropped Outbox sales in ticket setups but kept them in the journal
    const keep = new Set((s.ejLog || []).map(r => r.inv).concat((s.posOutbox || []).map(r => r.inv)));
    s.laneJournal = (s.laneJournal || []).filter(r => keep.has(r.inv)); s.ckAligned = true;
  }
  return s;
}

let state = createInitialState();
try {
  const localRaw = localStorage.getItem('lv_winapp_v1');
  if (localRaw) state = migrateState(JSON.parse(localRaw));
} catch (e) {}
// The sign-in screen waits for this before it touches progress (class accounts, 19-class.js).
window.LV_STATE_READY = Promise.resolve();

function saveState() {
  state.heldSales = pos.heldSales; state.holdSeq = pos.holdSeq;
  // Changed store-catalog items are saved without their descriptions (the saved state stays catalog-free).
  const json = JSON.stringify(state, typeof catalogSaveReplacer === 'function' ? catalogSaveReplacer : undefined);
  try { localStorage.setItem('lv_winapp_v1', json); } catch (e) {}
  refreshGlobalChrome();
  evaluateMissions();
}

let pos = {
  screen: 'main', buffer: '', cashier: null, lockedBy: null, managerOverride: null, trainingMode: false,
  receipt: [], selectedLineId: null, nextLineId: 1, pendingQty: null, pendingFor: null,
  shifts: { tax1: false, tax2: false, fs: false }, taxExempt: false, customer: null, heldSales: [], holdSeq: 1,
  drawerMode: null, drawerSwapAmt: 0, drawerSwapFrom: null, ejCursor: -1, mode: null, modeData: {}, lastReceiptText: '', drawerOpPosted: false
};
// Held sales live in state so they survive a reload (pos itself is not saved).
function restorePosFromState() { pos.heldSales = state.heldSales || []; pos.holdSeq = state.holdSeq || 1; }
restorePosFromState();
// Records that something happened in the store; mission checks read these flags.
function markFlag(name) { if (!state.flags[name]) { state.flags[name] = true; } }

function fmtMoney(n) { return (n < 0 ? '-' : '') + '$' + Math.abs(n).toFixed(2); }
function nowTime() { const d = new Date(); return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0'); }
function addMailslot(msg) { state.mailslotLog.unshift(`${nowTime()} ${msg}`); if (state.mailslotLog.length > 70) state.mailslotLog.pop(); }
// Modal: role=dialog, focus moves in and is trapped, Esc closes, focus returns to the opener.
let modalOpener = null;
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function openModal(title, html) {
  const m = document.getElementById('sim-modal');
  if (m.classList.contains('hidden')) modalOpener = document.activeElement;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  // Dialogs opened from the L-POS, L-BOSS or PosSetup screens keep their size when the text size is larger.
  m.classList.toggle('from-sim', typeof currentView !== 'undefined' && ['lpos', 'lboss', 'tools'].includes(currentView));
  m.classList.remove('hidden');
  setTimeout(() => {
    const body = document.getElementById('modal-body');
    const target = body.querySelector('input, select, textarea') || body.querySelector('.lv-btn-primary') || body.querySelector(FOCUSABLE) || m.querySelector(FOCUSABLE);
    if (target) target.focus();
  }, 0);
}
function closeModal() {
  const m = document.getElementById('sim-modal');
  if (m.classList.contains('hidden')) return;
  m.classList.add('hidden');
  if (modalOpener && document.contains(modalOpener) && typeof modalOpener.focus === 'function') modalOpener.focus();
  modalOpener = null;
}
document.addEventListener('keydown', (e) => {
  const m = document.getElementById('sim-modal');
  if (!m || m.classList.contains('hidden')) return;
  if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
  if (e.key === 'Tab') {
    const items = [...m.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
function escHtml(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
// In-app replacement for window.prompt(): calls onOk(value) when the learner presses OK or Enter.
let uiPromptCb = null;
function uiPrompt(title, label, defaultValue, onOk, inputType) {
  uiPromptCb = onOk;
  openModal(title, `<label class="field-label">${label}<input id="ui-prompt-in" class="lv-input" type="${inputType || 'text'}" value="${escHtml(defaultValue)}" onkeydown="if(event.key==='Enter'){event.preventDefault();uiPromptOk();}"/></label><div id="ui-prompt-err" role="alert" style="color:var(--err); font-size:12px; min-height:16px; margin-top:4px;"></div><div style="display:flex; gap:8px; justify-content:flex-end; margin-top:8px;"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="uiPromptOk()">OK</button></div>`);
}
window.uiPromptOk = function() { const v = document.getElementById('ui-prompt-in').value; const cb = uiPromptCb; uiPromptCb = null; closeModal(); if (cb) cb(v); };
function posAlert(title, msg) { openModal(title, `<div style="font-size:13px; margin-bottom:14px; line-height:1.5;">${msg}</div><div style="text-align:right;"><button class="lv-btn lv-btn-primary" onclick="closeModal()">OK</button></div>`); }

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast-bar');
  el.textContent = msg;
  el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}
