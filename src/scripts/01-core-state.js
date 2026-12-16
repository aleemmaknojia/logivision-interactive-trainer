// ================== DESKTOP HOST PERSISTENCE BRIDGE ==================
const HAS_HOST_API = location.protocol === 'http:' && location.hostname === '127.0.0.1';
if (HAS_HOST_API) {
  setInterval(() => { fetch('/api/ping').catch(() => {}); }, 2500);
  window.addEventListener('pagehide', () => {
    try { if (navigator.sendBeacon) navigator.sendBeacon('/api/bye', '1'); } catch (e) {}
  });
}

const DEFAULT_PLUS = [
  { plu: '1', upc: '000000000001', desc: 'OREO COOKIES', price: 2.99, salePrice: null, cost: 1.75, dept: 'Grocery', tax1: true, tax2: false, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '2', upc: '000000000002', desc: "UNCLE BEN'S RICE", price: 2.79, salePrice: null, cost: 1.60, dept: 'Grocery', tax1: true, tax2: false, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '3', upc: '000000000003', desc: 'PREMIUM PLUS SODA BISCUITS', price: 2.19, salePrice: null, cost: 1.30, dept: 'Grocery', tax1: false, tax2: false, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: 'PROMO88 $2.19', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '4', upc: '000000000004', desc: 'IGA SALAD DRESSING', price: 3.49, salePrice: null, cost: 2.10, dept: 'Grocery', tax1: true, tax2: false, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '5', upc: '000000000005', desc: 'IDEAL CREAM CORN', price: 1.29, salePrice: null, cost: 0.75, dept: 'Grocery', tax1: false, tax2: false, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '10', upc: '000000000010', desc: 'KODAK FILM 35MM BW 24 EXP.', price: 7.59, salePrice: null, cost: 4.50, dept: 'Grocery Taxable', tax1: true, tax2: true, fs: false, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '11', upc: '000000000011', desc: 'BOTTLED WATER 24PK', price: 4.99, salePrice: null, cost: 2.80, dept: 'Grocery', tax1: true, tax2: false, fs: true, wic: false, disc: true, notForSale: false, bottle: 1.20, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '12', upc: '000000000012', desc: 'FRESH BANANAS (LB)', price: 0.69, salePrice: null, cost: 0.35, dept: 'Produce', tax1: false, tax2: false, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: true, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '15', upc: '000000000015', desc: 'CHOCOLATE BAR (NO DISC)', price: 1.50, salePrice: null, cost: 0.80, dept: 'Confectionary', tax1: true, tax2: true, fs: false, wic: false, disc: false, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '20', upc: '000000000020', desc: '2% MILK 4L', price: 5.49, salePrice: null, cost: 3.90, dept: 'Grocery', tax1: false, tax2: false, fs: true, wic: true, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] },
  { plu: '6489057600', upc: '6489057600', desc: 'CAMPBELL TOMATO SOUP CAN', price: 1.89, salePrice: null, cost: 1.05, dept: 'Grocery', tax1: false, tax2: false, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: ['064890576007'] },
  { plu: '54900', upc: '054900', desc: 'FRESH SIRLOIN STEAK (MEAT)', price: 3.99, salePrice: null, cost: 2.20, dept: 'Meat', tax1: false, tax2: false, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] }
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

function createInitialState() {
  return {
    demoMode: true, demoSalesTotal: 0, networkDown: false, lbossOpen: true, lbossLevel: 7, lbossUser: 'Programmer',
    pollingStopped: false, autoPoll: true, scannerBeep: true, scannerExtend: false, cashCompulsoryTender: false, cashShortcutKey: 'F1', receiptOn: true, invoiceNum: 70,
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
    scannerRules: [
      { raw: 'A06489057600', keyLen: 0, pluStart: 0, pluLen: 0, priceLen: 0, type: 'UPCA' },
      { raw: '20549000399', keyLen: 1, pluStart: 1, pluLen: 5, priceLen: 5, type: 'UPC2' }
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
  });
  if (s.lbossDb) fixPlus(s.lbossDb.plus);
  if (s.posDb) fixPlus(s.posDb.plus);
  return s;
}

let state = createInitialState();
try {
  const localRaw = localStorage.getItem('lv_winapp_v1');
  if (localRaw) state = migrateState(JSON.parse(localRaw));
} catch (e) {}
if (HAS_HOST_API) {
  fetch('/api/load').then(r => r.ok ? r.json() : null).then(d => {
    if (d && d.lbossDb) { state = migrateState(d); renderPosButtons(); renderLposAll(); evaluateMissions(); }
  }).catch(() => {});
}

function saveState() {
  try { localStorage.setItem('lv_winapp_v1', JSON.stringify(state)); } catch (e) {}
  if (HAS_HOST_API) {
    fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state) }).catch(() => {});
  }
  refreshGlobalChrome();
  evaluateMissions();
}

let pos = {
  screen: 'main', buffer: '', cashier: null, lockedBy: null, managerOverride: null, trainingMode: false,
  receipt: [], selectedLineId: null, nextLineId: 1, pendingQty: null, pendingFor: null,
  shifts: { tax1: false, tax2: false, fs: false }, taxExempt: false, customer: null, heldSales: [], holdSeq: 1,
  drawerMode: null, drawerSwapAmt: 0, drawerSwapFrom: null, ejCursor: -1, mode: null, modeData: {}, lastReceiptText: ''
};

function fmtMoney(n) { return (n < 0 ? '-' : '') + '$' + Math.abs(n).toFixed(2); }
function nowTime() { const d = new Date(); return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0'); }
function addMailslot(msg) { state.mailslotLog.unshift(`${nowTime()} ${msg}`); if (state.mailslotLog.length > 70) state.mailslotLog.pop(); }
function openModal(title, html) { document.getElementById('modal-title').textContent = title; document.getElementById('modal-body').innerHTML = html; document.getElementById('sim-modal').classList.remove('hidden'); }
function closeModal() { document.getElementById('sim-modal').classList.add('hidden'); }
function posAlert(title, msg) { openModal(title, `<div style="font-size:13px; margin-bottom:14px; line-height:1.5;">${msg}</div><div style="text-align:right;"><button class="lv-btn lv-btn-primary" onclick="closeModal()">OK</button></div>`); }

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast-bar');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}
