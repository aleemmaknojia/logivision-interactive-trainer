// ================== L-POS REGISTER ENGINE ==================
const LPOS_TOP_MAIN = [
  { l: 'WIC', c: 'c-green', act: () => tenderPayment('WIC') },
  { l: 'FS Shift', c: 'c-blue', act: () => { pos.shifts.fs = !pos.shifts.fs; renderLposAll(); } },
  { l: 'Tax 1 Shift', c: 'c-blue', act: () => { pos.shifts.tax1 = !pos.shifts.tax1; renderLposAll(); } },
  { l: 'Tax 2 Shift', c: 'c-blue', act: () => { pos.shifts.tax2 = !pos.shifts.tax2; renderLposAll(); } },
  { l: 'Scale', c: 'c-blue', act: () => { pos.mode = 'scale'; posAlert('Scale Mode', 'Enter price per lb/kg, then press a sub-department (e.g. Produce) to weigh 1.50 lb.'); } },
  { l: 'Tender Menu', c: 'c-silver', act: () => { pos.screen = 'tender'; renderPosButtons(); } },
  { l: 'Lotto Ticket', c: 'c-orange span-2', act: () => ringSubDept('Lotto Ticket', false, false) },
  { l: 'Bottle Return', c: 'c-red', act: bottleReturnAction },
  { l: 'Lottery P/O', c: 'c-red', act: () => ringCredit('Lottery P/O') },
  { l: 'Refund', c: 'c-red', act: () => { pos.mode = 'refund'; renderLposAll(); } },
  { l: 'Lock Keybd', c: 'c-red', act: lockKeyboard },
  { l: 'Fresh Baked', c: 'c-orange span-2', act: () => ringSubDept('Fresh Baked', false, false) },
  { l: 'R/A', c: 'c-green', act: receiveOnAccount },
  { l: 'No Sale', c: 'c-green', act: () => { if (requireCashier()) posAlert('No Sale', 'Cash drawer popped open.'); } },
  { l: 'Rcpt Copy', c: 'c-blue', act: reprintReceipt },
  { l: 'Passw Chng', c: 'c-red', act: startPasswordChange },
  { l: 'Meat', c: 'c-brown span-2', act: () => ringSubDept('Meat', false, true) },
  { l: 'Confectionary', c: 'c-yellow span-2', act: () => ringSubDept('Confectionary', true, false, false) },
  { l: 'Item Dsc%', c: 'c-red', act: applyItemDiscount },
  { l: 'Error Correc', c: 'c-red', act: errorCorrect },
  { l: 'Produce', c: 'c-green span-2', act: () => ringSubDept('Produce', false, true) },
  { l: 'Cigarette Tobacco', c: 'c-brown span-2', act: () => ringSubDept('Cigarette Tobacco', true, false, true) },
  { l: 'Store Cpn', c: 'c-red', act: () => applyCoupon('Store Coupon', true) },
  { l: 'Vendor Cpn', c: 'c-red', act: () => applyCoupon('Vendor Coupon', false) },
  { l: 'Grocery', c: 'c-yellow span-2', act: () => ringSubDept('Grocery', false, true) },
  { l: 'Grocery Taxable', c: 'c-orange span-2', act: () => ringSubDept('Grocery Taxable', true, false, true) },
  { l: 'Price Modify', c: 'c-blue', act: () => { pos.mode = 'price_modify_scan'; pos.modeData = null; renderLposAll(); } },
  { l: 'Option Menu', c: 'c-blue', act: () => openOptionMenu() }
];
const LPOS_BOT_MAIN = [
  { l: 'Clear', c: 'c-red', act: pressClear }, { l: '@/for', c: 'c-silver', act: pressAtFor }, { l: 'Cshr ID #', c: 'c-silver', act: pressCashierId },
  { l: 'Find Accnt', c: 'c-brown', act: openFindAccount }, { l: 'Flip Chart', c: 'c-yellow', act: openFlipChart }, { l: 'Managr ID#', c: 'c-blue', act: pressManagerId },
  { l: '7', c: 'c-silver', act: () => pressDigit('7') }, { l: '8', c: 'c-silver', act: () => pressDigit('8') }, { l: '9', c: 'c-silver', act: () => pressDigit('9') },
  { l: 'Accnt #', c: 'c-green', act: pressAccountNum }, { l: 'Up', c: 'c-blue', act: () => moveSelectedLine(-1) }, { l: 'Page Up', c: 'c-blue', act: () => moveSelectedLine(-4) },
  { l: '4', c: 'c-silver', act: () => pressDigit('4') }, { l: '5', c: 'c-silver', act: () => pressDigit('5') }, { l: '6', c: 'c-silver', act: () => pressDigit('6') },
  { l: 'Item List', c: 'c-brown', act: openItemList }, { l: 'Down', c: 'c-blue', act: () => moveSelectedLine(1) }, { l: 'Page Down', c: 'c-blue', act: () => moveSelectedLine(4) },
  { l: '1', c: 'c-silver', act: () => pressDigit('1') }, { l: '2', c: 'c-silver', act: () => pressDigit('2') }, { l: '3', c: 'c-silver', act: () => pressDigit('3') },
  { l: 'Sub Total', c: 'c-yellow', act: pressSubtotal }, { l: 'Hold & Recall', c: 'c-yellow', act: pressHoldRecall }, { l: 'S-Dpt List', c: 'c-blue', act: openSubDeptList },
  { l: '0', c: 'c-silver', act: () => pressDigit('0') }, { l: '.', c: 'c-silver', act: () => pressDigit('.') }, { l: '00', c: 'c-silver', act: () => pressDigit('00') },
  { l: 'PLU', c: 'c-green span-2', act: pressPLU }, { l: 'Price Check', c: 'c-blue', act: pressPriceCheck }
];
const LPOS_TENDER = [
  { l: 'Pickup', c: 'c-red', act: () => toggleDrawerOp('pickup') }, { l: 'Loan', c: 'c-red', act: () => toggleDrawerOp('loan') },
  { l: 'Rcpt On-Off', c: 'c-blue', act: () => { state.receiptOn = !state.receiptOn; saveState(); renderLposAll(); } },
  { l: 'Print Invoice', c: 'c-blue', act: printInvoice }, { l: 'Rcpt Copy', c: 'c-blue', act: reprintReceipt }, { l: 'Dept Menu', c: 'c-silver', act: () => { pos.screen = 'main'; renderPosButtons(); } },
  { l: 'Disc Senior', c: 'c-red', act: applySeniorDiscount }, { l: 'Refund', c: 'c-red', act: () => { pos.mode = 'refund'; pos.screen = 'main'; renderPosButtons(); renderLposAll(); } },
  { l: 'P/O', c: 'c-red', act: () => ringCredit('Paid Out (P/O)') }, { l: 'Cancel Sale', c: 'c-red', act: cancelEntireSale },
  { l: 'Training', c: 'c-red', act: toggleTrainingMode }, { l: 'Media Swap', c: 'c-red', act: startMediaSwap },
  { l: 'WIC', c: 'c-green', act: () => tenderPayment('WIC') }, { l: 'Food Stamp', c: 'c-green', act: () => tenderPayment('Food Stamp') },
  { l: 'Tax Exmpt', c: 'c-blue', act: exemptTaxSoFar }, { l: 'Prev Trans', c: 'c-green', act: () => browseEJ(1) },
  { l: 'Next Trans', c: 'c-green', act: () => browseEJ(-1) }, { l: 'Trans Revers', c: 'c-green', act: startTransReversal },
  { l: 'Debit', c: 'c-green span-2', act: () => tenderPayment('Debit') }, { l: 'Check Cash', c: 'c-green', act: doCheckCash },
  { l: 'Gift Certif', c: 'c-green', act: () => tenderPayment('Gift Cert') }, { l: 'R/A', c: 'c-green', act: receiveOnAccount }, { l: 'Error Correc', c: 'c-red', act: errorCorrect },
  { l: 'Check', c: 'c-green span-2', act: () => tenderPayment('Check') }, { l: 'MC Visa', c: 'c-green', act: () => tenderPayment('MC/Visa') },
  { l: 'House Charge', c: 'c-green', act: () => tenderPayment('House Charge') }, { l: 'Sbtl Foreign', c: 'c-green', act: () => posAlert('Foreign Subtotal', `Total in Foreign (1.35x): ${fmtMoney(calcTotals().balanceDue * 1.35)}`) }, { l: '$ Foreign', c: 'c-green', act: () => tenderPayment('Foreign $') },
  { l: 'Cash', c: 'c-green span-2', act: () => tenderPayment('Cash') }, { l: '$5', c: 'c-green', act: () => quickCash(5) }, { l: '$10', c: 'c-green', act: () => quickCash(10) }, { l: '$20', c: 'c-green', act: () => quickCash(20) }, { l: '$50', c: 'c-green', act: () => quickCash(50) }
];

// US-only keys (WIC, food stamps) are not used in Canadian stores, so the Canada profile hides them.
const US_ONLY_KEYS = new Set(['WIC', 'FS Shift', 'Food Stamp']);
function visibleKeys(list) { return list.filter(b => !US_ONLY_KEYS.has(b.l)); }
function renderPosButtons() {
  const top = document.getElementById('pos-top-grid'), bot = document.getElementById('pos-bot-grid');
  top.innerHTML = ''; bot.innerHTML = '';
  if (pos.screen === 'main') { bot.classList.remove('hidden'); visibleKeys(LPOS_TOP_MAIN).forEach(b => top.appendChild(createPosBtn(b))); visibleKeys(LPOS_BOT_MAIN).forEach(b => bot.appendChild(createPosBtn(b))); }
  else { bot.classList.add('hidden'); visibleKeys(LPOS_TENDER).forEach(b => top.appendChild(createPosBtn(b))); }
}
function createPosBtn(b) {
  const el = document.createElement('button'); el.type = 'button'; el.className = `pos-btn ${b.c}`; el.dataset.key = b.l; el.textContent = b.l;
  el.addEventListener('mousedown', e => e.preventDefault()); // mouse clicks keep focus on the page so typing + Enter still rings
  el.addEventListener('click', () => { if (keyBlockedByFocus(b.l)) return; emit('key', { label: b.l }); b.act(); });
  decorateKeyForLesson(el, b.l); return el;
}
function requireCashier() {
  if (pos.lockedBy) { posAlert('Keyboard Locked', `Locked by Operator ${pos.lockedBy}. Enter ${pos.lockedBy} and press [Cshr ID #].`); return false; }
  if (!pos.cashier) { posAlert('Sign In Required', 'Sign in first! Type <strong>6</strong> and press <strong>[Cshr ID #]</strong>.'); return false; }
  return true;
}
function pressDigit(d) { if (pos.buffer.length <= 16 && !(d === '.' && pos.buffer.includes('.'))) { pos.buffer += d; renderLposAll(); } }
function pressClear() { if (pos.buffer !== '') { pos.buffer = ''; if (pos.mode !== 'price_modify_new' && pos.mode !== 'refund_confirm') pos.mode = null; } else { pos.mode = null; pos.pendingQty = null; pos.pendingFor = null; pos.drawerMode = null; } renderLposAll(); }
function pressCashierId() {
  const val = pos.buffer.trim();
  if (pos.lockedBy) {
    if (val === pos.lockedBy) { pos.lockedBy = null; pos.buffer = ''; posAlert('Unlocked', `Unlocked by ${pos.cashier.name}.`); }
    else { pos.buffer = ''; posAlert('Wrong Operator', `Only Operator ${pos.lockedBy} can unlock.`); }
    renderLposAll(); return;
  }
  if (!val && pos.cashier && pos.mode !== 'cshr_pw') {
    if (pos.receipt.length > 0 && calcTotals().balanceDue > 0) { posAlert('Sale Open', 'Finish or cancel the open sale first.'); return; }
    pos.cashier = null; pos.receipt = []; renderLposAll(); return;
  }
  if (pos.mode === 'cshr_pw') {
    const op = pos.modeData.op;
    if (val === op.pass) { pos.cashier = op; pos.mode = null; pos.buffer = ''; addMailslot(`Mailslot received: 00100111ACT,POS01 (Cashier ${op.id} logon)`); saveState(); renderLposAll(); }
    else { pos.buffer = ''; posAlert('Invalid Password', `Incorrect password for ${op.name}.`); }
    return;
  }
  const op = state.posDb.ops.find(o => o.id === val);
  if (!op) { pos.buffer = ''; posAlert('Unknown Operator', `Operator "${val}" not found. Try <strong>6</strong>.`); return; }
  if (op.pass) { pos.mode = 'cshr_pw'; pos.modeData = { op }; pos.buffer = ''; renderLposAll(); }
  else { pos.cashier = op; pos.buffer = ''; addMailslot(`Mailslot received: 00100111ACT,POS01 (Cashier ${op.id} logon)`); saveState(); renderLposAll(); }
}
function lockKeyboard() { if (!requireCashier()) return; pos.lockedBy = pos.cashier.id; pos.buffer = ''; renderLposAll(); }
function pressManagerId() {
  if (!requireCashier()) return;
  const val = pos.buffer.trim(), mgr = state.posDb.ops.find(o => o.id === val && o.level >= 5);
  if (!mgr) { pos.buffer = ''; posAlert('Manager ID#', 'Enter a Manager # (e.g. <strong>5</strong>) then press [Managr ID#].'); return; }
  pos.buffer = '';
  openModal('Manager Override (Shift-F2)', `<div style="margin-bottom:8px;">Operator: <strong>${mgr.name} (Level ${mgr.level})</strong></div><label class="field-label">Password (default for 5 is 5)<input id="mgr-pw-in" type="password" class="lv-input"/></label><div id="mgr-pw-err" role="alert" style="color:var(--err); font-size:12px; min-height:16px;"></div><div style="display:flex; gap:8px; margin-top:8px;"><button class="lv-btn lv-btn-primary" onclick="confirmMgrOverride('${mgr.pass}', 1)">1 - Next function</button><button class="lv-btn" onclick="confirmMgrOverride('${mgr.pass}', 2)">2 - Rest of sale</button></div>`);
}
window.confirmMgrOverride = function(pw, scope) { if (document.getElementById('mgr-pw-in').value !== pw) { const err = document.getElementById('mgr-pw-err'); if (err) err.textContent = 'Incorrect password.'; return; } pos.managerOverride = { scope }; closeModal(); renderLposAll(); };
function pressAtFor() { if (!requireCashier()) return; const num = parseFloat(pos.buffer); if (isNaN(num) || num <= 0) { posAlert('@/for Help', 'Enter a quantity first, then press [@/for].'); return; } if (pos.pendingQty === null) pos.pendingQty = num; else pos.pendingFor = num; pos.buffer = ''; renderLposAll(); }
function pressPriceCheck() {
  if (!requireCashier()) return;
  if (pos.buffer.trim() !== '') { const code = pos.buffer.trim(); pos.buffer = ''; const item = findPlu(code); if (item) showPriceCheckItem(item); else posAlert('Price Check', `PLU "${code}" not found.`); return; }
  pos.mode = pos.mode === 'price_check_once' ? 'price_check_lock' : (pos.mode === 'price_check_lock' ? null : 'price_check_once'); renderLposAll();
}
function showPriceCheckItem(item) { emit('price_check', { plu: item.plu }); const p = item.salePrice !== null ? item.salePrice : item.price; document.getElementById('lpos-detail-box').innerHTML = `<div><strong>${item.desc}</strong> <span style="float:right; font-weight:700;">${fmtMoney(p)}</span></div><div style="font-size:11px;">${item.upc} • ${taxCaption(item.tax1, item.tax2)}</div><div style="font-size:11px;">PRICE CHECK ONLY</div><div class="info-badge">i</div>`; }
let audioCtx = null;
function playScanBeep(ok) {
  if (!state.scannerBeep) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    if (ok) {
      osc.type = 'sine'; osc.frequency.setValueAtTime(1950, now);
      gain.gain.setValueAtTime(0.08, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.start(now); osc.stop(now + 0.09);
    } else {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(240, now);
      gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now); osc.stop(now + 0.23);
    }
  } catch (e) {}
}
function triggerScannerLaser(ok) {
  const dot = document.getElementById('scanner-laser-dot');
  if (!dot) return;
  dot.classList.toggle('scan-ok', !!ok);
  setTimeout(() => dot.classList.remove('scan-ok'), 350);
}
window.toggleScanBeep = function() { state.scannerBeep = !state.scannerBeep; saveState(); showToast(state.scannerBeep ? 'Scanner Beep ON' : 'Scanner Beep OFF'); };
window.scanFromInput = function() {
  const inp = document.getElementById('pos-scanner-input');
  const code = (inp ? inp.value : '').trim();
  if (!code) return;
  if (inp) inp.value = '';
  processBarcodeScan(code);
};
function expandUpcE(code) {
  const d = code.replace(/\D/g, '');
  if (d.length !== 8 && d.length !== 6) return code;
  const core = d.length === 8 ? d.slice(1, 7) : d;
  const last = core[5];
  if (last === '0' || last === '1' || last === '2') return '0' + core.slice(0, 2) + last + '0000' + core.slice(2, 5);
  if (last === '3') return '0' + core.slice(0, 3) + '00000' + core.slice(3, 5);
  if (last === '4') return '0' + core.slice(0, 4) + '00000' + core[4];
  return '0' + core.slice(0, 5) + '0000' + last;
}
function findPlu(code) {
  const raw = String(code || '').trim();
  const clean = raw.replace(/^0+/, '') || raw;
  const noCheck = raw.length >= 11 ? raw.slice(0, -1) : '';
  const noCheckClean = noCheck ? (noCheck.replace(/^0+/, '') || noCheck) : '';
  const items = state.posDb.plus.filter(p => p.cat !== 1 || laneCatalogActive());   // changed catalog items are hidden while the demo store is used
  // Exact PLU / UPC / alias matches always win. Only then try the code without its check digit: otherwise
  // 000000000010 (film) became 00000000001 -> PLU 1 and rang Oreo.
  const exact = items.find(p => p.plu === raw || p.plu === clean || p.upc === raw || p.upc === clean
    || (Array.isArray(p.aliases) && p.aliases.some(a => a === raw || a === clean || (a.replace(/^0+/, '') === clean))));
  if (exact) return exact;
  const cat = typeof catalogFind === 'function' && laneCatalogActive() ? catalogFind(raw) : null;   // IM8: only once deployed to this lane
  if (cat) return cat;
  return (noCheck && items.find(p => p.plu === noCheck || p.plu === noCheckClean || p.upc === noCheck)) || undefined;
}
function simScan(pluCode) { if (!requireCashier()) return; pos.buffer = pluCode; pressPLU(true); }
window.simScan = simScan;
window.processBarcodeScan = function(rawBarcode) {
  if (!requireCashier()) { playScanBeep(false); return; }
  let raw = String(rawBarcode || '').trim();
  if (!raw) return;
  // DG §3.7: the hold receipt prints a bar code that can be scanned back to recall the sale.
  if (/^HOLD-\d+$/i.test(raw)) {
    const i = pos.heldSales.findIndex(h => h.holdId === raw.toUpperCase());
    if (i === -1) { playScanBeep(false); posAlert('Hold & Recall', `${raw.toUpperCase()} is not on hold.`); return; }
    if (pos.receipt.some(r => !r.voided)) { playScanBeep(false); posAlert('Hold & Recall', 'Finish or hold the open sale before recalling another.'); return; }
    triggerScannerLaser(true); playScanBeep(true); recallHoldIdx(i); return;
  }

  // 1) Check UPC-2 embedded-price labels (e.g. Meat 20549000399 -> PLU 54900 @ $3.99)
  const upc2Rule = state.scannerRules.find(r => r.type === 'UPC2');
  if (upc2Rule && /^2\d{10,11}$/.test(raw) && upc2Rule.pluLen > 0) {
    const plu = raw.substr(upc2Rule.pluStart, upc2Rule.pluLen);
    const priceVal = parseInt(raw.substr(upc2Rule.pluStart + upc2Rule.pluLen, upc2Rule.priceLen), 10) / 100;
    const item = findPlu(plu);
    if (item) {
      triggerScannerLaser(true); playScanBeep(true);
      addItemToReceipt(item, 1, priceVal, false); renderLposAll();
      addMailslot(`Scanner UPC2: ${raw} -> PLU ${plu} @ ${fmtMoney(priceVal)}`);
      return;
    }
  }

  // 2) Apply UPCA Scanner Definition Table prefix stripping if configured (e.g. 1-Key A0 -> 2-PLU 10 chars)
  const upcaRule = state.scannerRules.find(r => r.type === 'UPCA');
  if (upcaRule && upcaRule.keyLen > 0 && upcaRule.pluLen > 0 && (raw === upcaRule.raw || /^A0\d{8,}$/i.test(raw))) {
    raw = raw.substr(upcaRule.pluStart, upcaRule.pluLen);
    addMailslot(`Scanner Table stripped prefix -> PLU ${raw}`);
  }

  // 3) Apply 4-EXTEND if enabled for UPC-E (8-digit)
  if (state.scannerExtend && /^\d{8}$/.test(raw)) {
    raw = expandUpcE(raw);
  }

  pos.buffer = raw;
  pressPLU(true);
};
window.simScanRaw = function(rawBarcode) { processBarcodeScan(rawBarcode); };

// Real Code 128 bar codes, so a USB scanner pointed at the screen reads exactly the code shown
// (UPC-A would not do: demo codes like 000000000001 have no valid check digit, and A06489057600 has a letter).
// Each pattern is bar, space, bar, space, bar, space widths in modules; 103-105 start A/B/C, 106 stop.
const CODE128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 ' +
  '123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 ' +
  '131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 ' +
  '213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
  '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 ' +
  '421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
// Symbol values for a code: set B for text, switching to set C (digit pairs) for a trailing even run of 4+ digits.
function code128Values(s) {
  const m = /^(.*?)((?:\d\d){2,})$/.exec(s);
  const head = m ? m[1] : s, digits = m ? m[2] : '';
  const vals = [];
  if (!head) vals.push(105);                                   // Start C
  else { vals.push(104); for (const ch of head) vals.push(Math.min(Math.max(ch.charCodeAt(0) - 32, 0), 95)); if (digits) vals.push(99); }  // Start B, Code C
  for (let i = 0; i < digits.length; i += 2) vals.push(parseInt(digits.substr(i, 2), 10));
  let sum = vals[0];
  for (let i = 1; i < vals.length; i++) sum += vals[i] * i;
  vals.push(sum % 103, 106);                                   // check symbol, stop
  return vals;
}
function renderBarcodeSvg(code, mod) {
  const s = String(code || '000000000000');
  const MOD = mod || 2, QUIET = 10, H = 28 * MOD;              // 2 px per module on screen, 10-module white margins
  let x = QUIET * MOD, bars = '';
  for (const v of code128Values(s)) {
    const w = CODE128[v];
    for (let i = 0; i < w.length; i++) {
      const width = +w[i] * MOD;
      if (i % 2 === 0) bars += `<rect x="${x}" y="0" width="${width}" height="${H}"/>`;
      x += width;
    }
  }
  const totalW = x + QUIET * MOD;
  return `<svg class="barcode-svg" width="${totalW}" height="${H + 14}" viewBox="0 0 ${totalW} ${H + 14}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${totalW}" height="${H + 14}" fill="#fff"/><g fill="#000">${bars}</g><text x="${totalW / 2}" y="${H + 11}" font-family="Consolas,monospace" font-size="11" text-anchor="middle" fill="#111">${escHtml(s)}</text></svg>`;
}
// The code the shelf shows for an item: the meat item as its UPC-2 price label, the prefixed item as its raw scanner code.
function shelfBarcode(p) { return p.plu === '54900' ? '20549000399' : (p.plu === '6489057600' ? 'A06489057600' : (p.upc || p.plu)); }

// Printed shelf: many USB scanners (laser ones) cannot read a screen, but read paper well.
// Prints from a hidden frame, so no pop-up is needed; bars are 3 px wide per module (about 0.8 mm on paper).
window.printBarcodeSheet = function() {
  const cat = bshelf.tab === 'catalog' && shelfHasCatalog();
  let list;
  if (cat) {
    const idx = shelfCatalogIndex();
    if (!idx.length) return showToast('No store items match, so there is nothing to print.');
    if (idx.length > SHELF_PRINT_MAX) return showToast(`${idx.length.toLocaleString()} items match. Search or pick a sub-department to print ${SHELF_PRINT_MAX} or fewer at a time.`);
    list = idx.map(i => shelfCatalogItem(i)).map(p => ({ desc: p.desc, plu: p.plu, code: shelfCatalogCode(p) }));
  } else list = shelfDemoItems().map(p => ({ desc: p.desc, plu: p.plu, code: shelfBarcode(p) }));
  const intro = cat ? `Store items from the catalog "${escHtml(CAT.meta.name)}". Sign on, then scan a bar code to ring the item up. Prices come from L-BOSS, so they are not printed here.`
    : 'Practice items for the L-POS register (made-up demo items). Sign on, then scan a bar code to ring the item up. Prices come from L-BOSS, so they are not printed here.';
  const cards = list.map(p => `<div class="c"><div class="n">${escHtml(p.desc)}</div>${renderBarcodeSvg(p.code, 3)}<div class="p">PLU ${escHtml(p.plu)}</div></div>`).join('');
  const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>LogiVision barcode sheet</title><style>
    @page { margin: 12mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; margin: 0; }
    h1 { font-size: 16pt; margin: 0 0 2mm; } .i { font-size: 10pt; margin: 0 0 6mm; }
    .g { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
    .c { border: 1px solid #999; padding: 3mm; text-align: center; break-inside: avoid; page-break-inside: avoid; }
    .n { font-weight: bold; font-size: 10pt; margin-bottom: 2mm; } .p { font-size: 9pt; margin-top: 1mm; }
    svg { max-width: 100%; height: auto; }
  </style></head><body><h1>LogiVision Training Studio: barcode sheet</h1>
  <div class="i">${intro}</div>
  <div class="g">${cards}</div></body></html>`;
  let f = document.getElementById('barcode-print-frame');
  if (f) f.remove();
  f = document.createElement('iframe');
  f.id = 'barcode-print-frame';
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed; right:0; bottom:0; width:0; height:0; border:0; visibility:hidden;';
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { showToast('Could not open printing: ' + e.message); } };
  f.srcdoc = doc;
  document.body.appendChild(f);
};

// Two shelves: the demo items, and (once a catalog is loaded from any dump) every store item, a page at a time.
// Catalog items get their real 12-digit UPC-A (with check digit) when the PLU is a 10/11-digit UPC, else the PLU.
const bshelf = { tab: 'demo', q: '', sdp: '', page: 0 };
const SHELF_PAGE = 60, SHELF_PRINT_MAX = 500;
function shelfHasCatalog() { return typeof catalogActive === 'function' && catalogActive(); }
function shelfDemoItems() { return state.posDb.plus.filter(p => p.cat !== 1); }   // cat 1 = edited catalog items, shown on the catalog shelf
// The UPC-A, unless the dump also has that number as a separate PLU (the same item listed twice): then the plain PLU, so it rings this one.
function shelfCatalogCode(p) {
  const a = Array.isArray(p.aliases) && p.aliases[0];
  if (a) { const hit = CAT.byPlu.get(a.replace(/^0+/, '')); if (hit === undefined || catalogItemAt(hit).plu === p.plu) return a; return p.plu; }
  return p.upc || p.plu;
}
function shelfCatalogIndex() {
  const q = bshelf.q.trim().toLowerCase(), qd = q.replace(/^0+/, ''), sdp = bshelf.sdp, out = [];
  for (let i = 0; i < CAT.rows.length; i++) {
    const r = CAT.rows[i];
    if (sdp && String(r[3]) !== sdp) continue;
    if (q) { const plu = String(r[0]).replace(/^0+/, ''); if (!(qd && plu.startsWith(qd)) && !String(r[1]).toLowerCase().includes(q)) continue; }
    out.push(i);
  }
  return out;
}
function shelfCatalogItem(i) {   // an item edited in L-BOSS shows its edited price and description
  const it = catalogItemAt(i), own = state.posDb.plus.find(p => p.cat === 1 && p.plu === it.plu);
  return own ? Object.assign({}, it, { desc: own.desc, price: own.price, salePrice: own.salePrice, stock: own.stock }) : it;
}
function shelfCard(p, bc) {
  const price = p.salePrice != null ? p.salePrice : p.price, code = escHtml(String(bc).replace(/'/g, ''));
  return `<div class="barcode-card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
        <strong style="font-size:12px;">${escHtml(p.desc)}</strong>
        <span class="badge badge-blue">${fmtMoney(price)}</span>
      </div>
      ${renderBarcodeSvg(bc)}
      <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; color:var(--muted);">
        <span>PLU ${escHtml(p.plu)} • Stock ${p.stock ?? 50}</span>
        <button class="lv-btn lv-btn-sm lv-btn-primary" onclick="closeModal(); processBarcodeScan('${code}')">Scan</button>
      </div>
    </div>`;
}
window.openBarcodeCatalogModal = function(tab) {
  const hasCat = shelfHasCatalog();
  if (tab) { bshelf.tab = tab; bshelf.page = 0; }
  if (!hasCat) bshelf.tab = 'demo';
  const onCat = bshelf.tab === 'catalog';
  const tabBtn = (t, label) => `<button type="button" role="tab" aria-selected="${bshelf.tab === t}" class="lv-btn lv-btn-sm${bshelf.tab === t ? ' lv-btn-primary' : ''}" onclick="openBarcodeCatalogModal('${t}')">${label}</button>`;
  const tabs = hasCat ? `<div role="tablist" aria-label="Which items" style="display:flex; gap:6px; margin-bottom:10px;">${tabBtn('demo', `Practice items (${shelfDemoItems().length})`)}${tabBtn('catalog', `Store catalog (${CAT.rows.length.toLocaleString()})`)}</div>` : '';
  let tools = '';
  if (onCat) {
    const sdps = [...CAT.subDepts.values()].sort((a, b) => (+a.no) - (+b.no));
    const trainer = typeof signedRole === 'function' && signedRole() !== 'student';
    const lane = typeof laneCatalogActive === 'function' && laneCatalogActive() ? ''
      : `<p class="trainer-note" style="margin:0 0 8px;">${trainer ? '⚠ This catalog is not on this lane yet. Choose <strong>Deploy all changes</strong> in L-BOSS before these items ring up.' : 'These items ring up once your trainer sends the catalog to this register.'}</p>`;
    tools = `${lane}<div class="lv-toolbar" style="margin-bottom:10px; gap:8px; flex-wrap:wrap;">
      <input id="bs-q" class="lv-input" type="search" style="flex:1; min-width:180px;" placeholder="Search: PLU, UPC or description" aria-label="Search store items" value="${escHtml(bshelf.q)}" oninput="bshelf.q = this.value; bshelf.page = 0; renderBarcodeShelfGrid()"/>
      <select id="bs-sdp" class="lv-select" style="width:auto;" aria-label="Sub-department" onchange="bshelf.sdp = this.value; bshelf.page = 0; renderBarcodeShelfGrid()"><option value="">All sub-departments</option>${sdps.map(s => `<option value="${escHtml(String(s.no))}" ${String(s.no) === bshelf.sdp ? 'selected' : ''}>${escHtml(String(s.no))} — ${escHtml(s.name || s.dept || '')}</option>`).join('')}</select>
    </div>`;
  }
  openModal('Visual Product Barcode Shelf (Synced from L-BOSS)', `
    <div id="barcode-shelf" class="lv-spread" style="font-size:12.5px; color:var(--muted); margin-bottom:12px; gap:12px; align-items:flex-start;">
      <div>${onCat ? 'Every item in the store catalog has a bar code here, whatever dump it came from. Search, or pick a sub-department.' : 'Every item synced from <strong>L-BOSS</strong> appears here with its live barcode and price.'} Click <strong>Scan</strong>, or point a USB scanner at a bar code to ring it up on L-POS. If your scanner can't read the screen, print the bar codes and scan the paper.</div>
      <button class="lv-btn lv-btn-sm" style="flex-shrink:0;" onclick="printBarcodeSheet()">${onCat ? 'Print these' : 'Print barcodes'}</button>
    </div>
    ${tabs}${tools}
    <div id="bs-grid" class="barcode-grid"></div>
    <div id="bs-pager" class="lv-spread" style="margin-top:10px; font-size:12px; color:var(--muted);"></div>
  `);
  renderBarcodeShelfGrid();
};
window.renderBarcodeShelfGrid = function() {
  const grid = document.getElementById('bs-grid'), pager = document.getElementById('bs-pager'); if (!grid) return;
  if (bshelf.tab !== 'catalog' || !shelfHasCatalog()) { grid.innerHTML = shelfDemoItems().map(p => shelfCard(p, shelfBarcode(p))).join(''); pager.innerHTML = ''; return; }
  const idx = shelfCatalogIndex(), pages = Math.max(1, Math.ceil(idx.length / SHELF_PAGE));
  bshelf.page = Math.min(Math.max(bshelf.page, 0), pages - 1);
  const slice = idx.slice(bshelf.page * SHELF_PAGE, (bshelf.page + 1) * SHELF_PAGE);
  grid.innerHTML = slice.length ? slice.map(i => { const p = shelfCatalogItem(i); return shelfCard(p, shelfCatalogCode(p)); }).join('')
    : '<p class="u-muted">No store items match. Try fewer letters, or another sub-department.</p>';
  pager.innerHTML = idx.length ? `<span>Items ${(bshelf.page * SHELF_PAGE + 1).toLocaleString()}–${(bshelf.page * SHELF_PAGE + slice.length).toLocaleString()} of ${idx.length.toLocaleString()}</span>
    <span style="display:flex; gap:6px;"><button class="lv-btn lv-btn-sm" ${bshelf.page === 0 ? 'disabled' : ''} onclick="bshelf.page--; renderBarcodeShelfGrid(); document.getElementById('bs-grid').scrollIntoView({block:'nearest'})">‹ Previous</button><span style="align-self:center;">Page ${bshelf.page + 1} of ${pages}</span><button class="lv-btn lv-btn-sm" ${bshelf.page >= pages - 1 ? 'disabled' : ''} onclick="bshelf.page++; renderBarcodeShelfGrid(); document.getElementById('bs-grid').scrollIntoView({block:'nearest'})">Next ›</button></span>` : '';
};

window.openCreatePluFromScan = function(barcode) {
  closeModal();
  switchView('lboss');
  currentLbossSub = 'maint';
  currentMaintTab = 'plu';
  renderLbossSub();
  openNewPluForm(barcode);
};
function bottleReturnAction() {
  if (!requireCashier()) return;
  const amt = parseFloat(pos.buffer);
  if (!isNaN(amt) && amt > 0) { ringCredit('Bottle Return'); return; }
  pos.mode = 'bottle_scan'; posAlert('Bottle Return', 'Auto-deposit mode active: scan a bottle item (e.g., [11] Water) or enter a dollar amount.'); renderLposAll();
}
function pressPLU(fromScanner) {
  if (!requireCashier()) { if (fromScanner) playScanBeep(false); return; }
  const code = pos.buffer.trim(); if (!code) return;
  if (pos.mode === 'refund_confirm') {
    const amt = parseFloat(code), item = pos.modeData.item;
    if (isNaN(amt) || amt <= 0) { posAlert('Refund', 'Enter the refund amount, then press [PLU].'); return; }
    addItemToReceipt(item, 1, amt, true); emit('refund_confirmed', { plu: item.plu, amount: amt, changed: Math.abs(amt - (item.salePrice !== null ? item.salePrice : item.price)) > 0.001 });
    pos.mode = null; pos.buffer = ''; renderLposAll(); return;
  }
  if (pos.mode === 'price_modify_new') {
    const newP = parseFloat(code), item = pos.modeData.item;
    if (!isNaN(newP) && newP >= 0) {
      addItemToReceipt(item, 1, newP, false);
      // DG §2.2: the button is programmed either for this entry only (default, a local override) or to update the
      // back-office master, which L-BOSS then deploys to all lanes; that needs the server online (assumption: offline = this entry only).
      const wantBack = state.priceModifyUpdatesBackOffice || !!pos.modeData.toBack, toMaster = wantBack && laneReachable();
      if (toMaster) {
        const master = state.lbossDb.plus.find(p => p.plu === item.plu);
        if (master) { master.price = +newP.toFixed(2); sendToAllLanes(makePackage('one', { plus: [clone(master)] })); }
        addMailslot(`Price Modify -> PLU ${item.plu} (${fmtMoney(newP)}) updated in L-BOSS and deployed`);
      } else if (wantBack) showToast('Server not available: price changed for this entry only.');
      emit('price_modify', { plu: item.plu, price: newP, master: toMaster, toBack: !!pos.modeData.toBack });
      pos.mode = null; pos.buffer = ''; saveState(); renderLposAll();
    }
    return;
  }
  const item = findPlu(code); pos.buffer = '';
  if (!item) {
    emit('plu_not_found', { code, scanned: !!fromScanner });
    if (fromScanner) { triggerScannerLaser(false); playScanBeep(false); }
    const prefixHint = /^A0/i.test(code) ? `<div class="badge badge-warn" style="margin-top:8px;">Scanner Tip: Strip prefix "A0" in PosSetup &amp; Tools → Scanner Definition Table (Mission 5)!</div>` : '';
    openModal('PLU / Barcode Not Found', `
      <div style="margin-bottom:12px;">Barcode / PLU <strong>"${code}"</strong> is not in Register 001's local database.${prefixHint}<br/><br/>How would you like to handle it?</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:flex-end;">
        <button class="lv-btn" onclick="closeModal()">0 - Abort</button>
        <button class="lv-btn lv-btn-primary" onclick="sellOpenFromNotFound('${escHtml(code.replace(/'/g, ''))}')">1 - Sell Open Sub-Dept</button>
      </div>
      <div class="trainer-note" style="margin-top:12px;"><span class="trainer-tag">Training aid</span> <span>Shortcut, not on a real lane: on a real system you add the item in L-BOSS Maintenance, then send it to the lanes.</span> <button class="lv-btn lv-btn-sm" onclick="openCreatePluFromScan('${escHtml(code.replace(/'/g, ''))}')">Create item in L-BOSS →</button></div>`);
    return;
  }
  if (item.notForSale) { playScanBeep(false); posAlert('Not For Sale', `PLU ${item.plu} (${item.desc}) is flagged <strong>Not For Sale</strong>.`); return; }
  if (fromScanner) { triggerScannerLaser(true); playScanBeep(true); }
  if (pos.mode === 'bottle_scan') { pos.mode = null; const dep = item.bottle > 0 ? item.bottle : 0.10; pos.receipt.push({ lineId: pos.nextLineId++, type: 'dept', desc: `BOTTLE RETURN (${item.desc.slice(0,10)})`, qty: 1, unitPrice: -dep, total: -dep, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false }); renderLposAll(); return; }
  if (pos.mode === 'price_check_once' || pos.mode === 'price_check_lock') { showPriceCheckItem(item); if (pos.mode === 'price_check_once') pos.mode = null; renderLposAll(); return; }
  if (pos.mode === 'price_modify_scan') { pos.mode = 'price_modify_new'; pos.modeData = { item, toBack: !!(pos.modeData && pos.modeData.toBack) }; pos.buffer = String(item.price.toFixed(2)); renderLposAll(); return; }
  if (pos.mode === 'refund') {
    // DG §3.4: with Force price confirmation on, the lane shows the current price; [PLU] confirms it, or type another amount first.
    if (state.refundPriceConfirm) { pos.mode = 'refund_confirm'; pos.modeData = { item }; pos.buffer = String((item.salePrice !== null ? item.salePrice : item.price).toFixed(2)); showPriceCheckItem(item); renderLposAll(); return; }
    addItemToReceipt(item, 1, null, true); pos.mode = null; renderLposAll(); return;
  }
  const qty = pos.pendingQty !== null ? pos.pendingQty : 1; pos.pendingQty = null; pos.pendingFor = null;
  addItemToReceipt(item, qty, null, false); renderLposAll();
}
// DG 3.1: option 1 sells the item to an open sub-department; the cashier types the price, then presses a department key.
window.sellOpenFromNotFound = function(code) { closeModal(); pos.mode = 'open_dept'; pos.buffer = ''; renderLposAll(); showToast(`Item ${code} not on file: type the price, then press a department key.`); };
function addItemToReceipt(item, qty, overridePrice, isRefund) {
  let unit = overridePrice !== null ? overridePrice : (item.salePrice !== null ? item.salePrice : item.price);
  const lvl = pos.priceLevel || 1, lvlPrice = lvl > 1 && overridePrice === null && item.levels ? item.levels[lvl] : undefined;
  if (typeof lvlPrice === 'number') unit = lvlPrice;
  if (overridePrice === null && item.lqdQty > 0 && qty >= item.lqdQty && item.lqdPrice !== null) unit = item.lqdPrice;
  const lineTotal = +(unit * qty * (isRefund ? -1 : 1)).toFixed(2);
  const t1 = pos.shifts.tax1 ? !item.tax1 : item.tax1, t2 = pos.shifts.tax2 ? !item.tax2 : item.tax2, fs = pos.shifts.fs ? !item.fs : item.fs;
  pos.shifts = { tax1: false, tax2: false, fs: false };
  if (pos.managerOverride && pos.managerOverride.scope === 1) pos.managerOverride = null;
  const line = { lineId: pos.nextLineId++, type: 'item', plu: item.plu, upc: item.upc, desc: (isRefund ? 'REFUND: ' : '') + item.desc + (typeof lvlPrice === 'number' ? ' L' + lvl : ''), qty, unitPrice: unit, total: lineTotal, tax1: t1, tax2: t2, fs, wic: item.wic, disc: item.disc, promo: item.promo, voided: false };
  pos.receipt.push(line); pos.selectedLineId = line.lineId;
  if (item.bottle > 0 && !isRefund) pos.receipt.push({ lineId: pos.nextLineId++, type: 'dept', desc: 'BOTTLE DEPOSIT', qty, unitPrice: item.bottle, total: +(item.bottle * qty).toFixed(2), tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false });
  updateItemDetailCard(line); evaluateMissions();
}
function ringSubDept(deptName, tax1Def, fsDef, tax2Def) {
  if (!requireCashier()) return;
  const raw = parseFloat(pos.buffer); if (isNaN(raw) || raw <= 0) { posAlert(deptName, `Enter a dollar amount first, then press [${deptName}].`); return; }
  pos.buffer = ''; let qty = pos.pendingQty !== null ? pos.pendingQty : 1, total = raw * qty, desc = deptName.toUpperCase();
  if (pos.pendingFor !== null) { total = +((qty / pos.pendingFor) * raw).toFixed(2); desc = `${deptName.toUpperCase()} (${qty} @ ${pos.pendingFor}/${fmtMoney(raw)})`; qty = 1; }
  else if (pos.mode === 'scale') { qty = 1.50; total = +(raw * qty).toFixed(2); desc = `${deptName.toUpperCase()} (1.50lb @ ${fmtMoney(raw)})`; pos.mode = null; }
  if (pos.mode === 'refund') { total = -Math.abs(total); pos.mode = null; desc = 'REFUND: ' + desc; }
  if (pos.mode === 'open_dept') pos.mode = null;
  pos.pendingQty = null; pos.pendingFor = null;
  tax1Def = true; const t2Def = true;   // every department is taxable in training (supervisor, 18 Dec 2026)
  const t1 = pos.shifts.tax1 ? !tax1Def : tax1Def, t2 = pos.shifts.tax2 ? !t2Def : t2Def, fs = pos.shifts.fs ? !fsDef : fsDef; pos.shifts = { tax1: false, tax2: false, fs: false, cpn: pos.shifts.cpn };
  const line = { lineId: pos.nextLineId++, type: 'dept', desc, qty, unitPrice: total, total: +total.toFixed(2), tax1: t1, tax2: t2, fs, wic: false, disc: true, voided: false };
  pos.receipt.push(line); pos.selectedLineId = line.lineId; updateItemDetailCard(line); renderLposAll();
}
function ringCredit(label) {
  if (!requireCashier()) return;
  const amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert(label, `Enter amount first.`); return; }
  pos.buffer = ''; if (label === 'Paid Out (P/O)') state.drawerTotals.Cash = +(state.drawerTotals.Cash - amt).toFixed(2);
  const line = { lineId: pos.nextLineId++, type: 'dept', desc: label.toUpperCase(), qty: 1, unitPrice: -amt, total: -amt, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false };
  pos.receipt.push(line); pos.selectedLineId = line.lineId; saveState(); renderLposAll();
}
function applyItemDiscount() {
  if (!requireCashier()) return;
  const target = pos.receipt.find(r => r.lineId === pos.selectedLineId && !r.voided && (r.type === 'item' || r.type === 'dept')) || [...pos.receipt].reverse().find(r => !r.voided && (r.type === 'item' || r.type === 'dept'));
  if (!target) { posAlert('Item Discount', 'Ring an item first.'); return; }
  if (!target.disc) { posAlert('Non-Discountable', `${target.desc} is NON-DISCOUNTABLE.`); return; }
  const pct = parseFloat(pos.buffer) || 10; pos.buffer = ''; const red = +((target.total * pct) / 100).toFixed(2);
  pos.receipt.push({ lineId: pos.nextLineId++, type: 'disc', desc: `ITEM DSC ${pct}% (${target.desc.slice(0,12)})`, qty: 1, unitPrice: -red, total: -red, tax1: target.tax1, tax2: target.tax2, fs: target.fs, wic: false, disc: false, voided: false });
  renderLposAll();
}
function applySeniorDiscount() {
  if (!requireCashier()) return;
  const discBase = pos.receipt.filter(r => !r.voided && r.disc && r.total > 0).reduce((s, r) => s + r.total, 0);
  if (discBase <= 0) { posAlert('Disc Senior', 'No discountable items.'); return; }
  const red = +(discBase * 0.05).toFixed(2);
  pos.receipt.push({ lineId: pos.nextLineId++, type: 'disc', desc: 'SENIOR DISCOUNT 5%', qty: 1, unitPrice: -red, total: -red, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false });
  renderLposAll();
}
function applyCoupon(name, taxable, tax2, deptLabel) {
  if (!requireCashier()) return;
  let amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert(name, `Enter coupon amount first.`); return; }
  pos.buffer = '';
  // DG §3.6 / PG §16.1 Alt-2: the Double cpn shift multiplies the next coupon by the factor set in PosSetup.
  let desc = name.toUpperCase() + (deptLabel ? ` (${deptLabel})` : '');
  if (pos.shifts.cpn) { const f = state.couponMultiplier || 2; desc += ` x${f}`; amt = +(amt * f).toFixed(2); pos.shifts.cpn = false; }
  pos.receipt.push({ lineId: pos.nextLineId++, type: 'cpn', desc, qty: 1, unitPrice: -amt, total: -amt, tax1: !!taxable, tax2: !!tax2, fs: false, wic: false, disc: false, voided: false });
  emit('coupon', { name, amount: amt, dept: deptLabel || null });
  renderLposAll();
}
// DG §3.6 [Department coupon]: type the amount, press the key, then pick the department the reduction comes off.
// It is not on the default touch screen; the trainer puts it on Shift-F12, which PG §16.1 leaves free.
function startDeptCoupon() {
  if (!requireCashier()) return;
  const amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert('Department Coupon', 'Enter the coupon amount first, then press [Department Coupon] (Shift-F12).'); return; }
  const depts = ['Grocery', 'Grocery Taxable', 'Produce', 'Meat', 'Confectionary', 'Fresh Baked', 'Cigarette Tobacco'];
  openModal('Department Coupon: pick the department', `<div style="margin-bottom:8px;">Coupon ${fmtMoney(amt)}. Which department does it come off?</div><div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">${depts.map((d, i) => `<button class="lv-btn" style="justify-content:flex-start;" onclick="pickDeptCoupon('${d}')">${i + 1} — ${d}</button>`).join('')}</div>`);
}
window.pickDeptCoupon = function(d) { closeModal(); const t = DEPT_TAX[d] || [false, false]; applyCoupon('Dept Coupon', t[0], t[1], d); };
function toggleDoubleCoupon() { if (!requireCashier()) return; pos.shifts.cpn = !pos.shifts.cpn; renderLposAll(); }
// DG §3.5 [Subtotal discount] (Ctrl-F6): takes the discount off every discountable item in the sale.
// Type a percentage first; with none, the trainer uses 10% (the manuals give no preset figure).
// One line per tax group, so the tax is worked out on the discounted price.
function applySubtotalDiscount() {
  if (!requireCashier()) return;
  const pct = parseFloat(pos.buffer) || 10; pos.buffer = '';
  if (pct <= 0 || pct > 100) { posAlert('Subtotal Discount', 'Enter a percentage from 1 to 100.'); return; }
  const groups = {};
  pos.receipt.filter(r => !r.voided && r.disc && r.total > 0 && (r.type === 'item' || r.type === 'dept')).forEach(r => {
    const k = [!!r.tax1, !!r.tax2, !!r.fs, !!r.exempt].join(); (groups[k] = groups[k] || { base: 0, r }).base += r.total;
  });
  const keys = Object.keys(groups); if (!keys.length) { posAlert('Subtotal Discount', 'No discountable items in this sale.'); return; }
  let total = 0;
  keys.forEach(k => { const g = groups[k], red = +(g.base * pct / 100).toFixed(2); if (red <= 0) return; total += red;
    pos.receipt.push({ lineId: pos.nextLineId++, type: 'disc', desc: `SUBTL DSC ${pct}%`, qty: 1, unitPrice: -red, total: -red, tax1: g.r.tax1, tax2: g.r.tax2, fs: g.r.fs, exempt: g.r.exempt, wic: false, disc: false, voided: false }); });
  emit('subtotal_discount', { pct, amount: +total.toFixed(2) }); renderLposAll();
}
function errorCorrect() { if (!requireCashier()) return; const target = pos.receipt.find(r => r.lineId === pos.selectedLineId && !r.voided) || [...pos.receipt].reverse().find(r => !r.voided); if (!target) { posAlert('Error Correc', 'No active line.'); return; } target.voided = true; renderLposAll(); }
function cancelEntireSale() { if (!requireCashier()) return; if (pos.receipt.length) emit('sale_cancelled'); pos.receipt = []; pos.customer = null; pos.taxExempt = false; pos.priceLevel = 1; pos.screen = 'main'; renderPosButtons(); renderLposAll(); }
function moveSelectedLine(delta) { if (!pos.receipt.length) return; let idx = pos.receipt.findIndex(r => r.lineId === pos.selectedLineId); if (idx === -1) idx = pos.receipt.length - 1; idx = Math.max(0, Math.min(pos.receipt.length - 1, idx + delta)); pos.selectedLineId = pos.receipt[idx].lineId; renderLposAll(); }
function pressSubtotal() { if (!requireCashier() || !pos.receipt.some(r => !r.voided)) return; pos.screen = 'tender'; renderPosButtons(); renderLposAll(); }
// L-POS Training mode (Ctrl-T, PG §16.1): sales ring and print but are not written to the sales files.
function toggleTrainingMode() { if (!requireCashier()) return; pos.trainingMode = !pos.trainingMode; emit('training_mode', { on: pos.trainingMode }); showToast(pos.trainingMode ? 'Training mode ON: sales are not recorded' : 'Training mode OFF'); renderLposAll(); }
// DG §2.2: [Tax Exmpt] suppresses the tax collected so far; items entered after it are taxed normally.
function exemptTaxSoFar() {
  if (!requireCashier()) return;
  const lines = pos.receipt.filter(r => !r.voided && r.type !== 'tender');
  if (!lines.length) { posAlert('Tax Exmpt', 'Ring the items first. Tax Exmpt removes the tax from the items already entered.'); return; }
  lines.forEach(r => { r.exempt = true; }); pos.taxExempt = true; emit('tax_exempt', { lines: lines.length }); renderLposAll();
}
function pressHoldRecall() {
  if (!requireCashier()) return;
  if (pos.receipt.some(r => !r.voided)) {
    const holdId = 'HOLD-' + String(pos.holdSeq++).padStart(3, '0'), tot = calcTotals().total;
    pos.heldSales.push({ holdId, items: JSON.parse(JSON.stringify(pos.receipt)), customer: pos.customer, total: tot });
    pos.lastReceiptText = `*** HOLD RECEIPT ***\nHold ID: ${holdId}\nTotal: ${fmtMoney(tot)}\n[ |||| ||| ||||| |||| ]`;
    document.getElementById('pos-last-receipt').textContent = pos.lastReceiptText;
    pos.receipt = []; pos.customer = null; pos.priceLevel = 1; pos.screen = 'main'; saveState(); renderPosButtons(); renderLposAll(); emit('sale_held', { holdId, total: tot }); showToast(`Sale placed on hold (${holdId})`); return;
  }
  if (!pos.heldSales.length) { posAlert('Hold & Recall', 'No transactions on hold.'); return; }
  if (pos.heldSales.length === 1) { const h = pos.heldSales.pop(); pos.receipt = h.items; pos.customer = h.customer; pos.nextLineId = Math.max(pos.nextLineId, ...h.items.map(r => r.lineId + 1)); posSnap = snapPos(); saveState(); renderLposAll(); emit('sale_recalled', { holdId: h.holdId }); }
  else openModal('Recall Held Transaction', pos.heldSales.map((h, i) => `<div style="display:flex; justify-content:space-between; align-items:center; padding:8px; border-bottom:1px solid var(--border);"><span><strong>${h.holdId}</strong> — ${fmtMoney(h.total)}</span><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="recallHoldIdx(${i})">Recall</button></div>`).join(''));
}
window.recallHoldIdx = function(i) { const [h] = pos.heldSales.splice(i, 1); pos.receipt = h.items; pos.customer = h.customer; pos.nextLineId = Math.max(pos.nextLineId, ...h.items.map(r => r.lineId + 1)); posSnap = snapPos(); closeModal(); saveState(); renderLposAll(); emit('sale_recalled', { holdId: h.holdId }); };

function toggleDrawerOp(kind) {
  if (!requireCashier()) return;
  if (pos.drawerMode === kind) {
    pos.drawerMode = null;
    if (!pos.drawerOpPosted) { posAlert(`${kind.toUpperCase()} Cancelled`, `No amount was posted. Enter an amount, press a tender key ([Cash]/[Check]), then press [${kind === 'pickup' ? 'Pickup' : 'Loan'}] again.`); renderLposAll(); return; }
    pos.drawerOpPosted = false; state.drawerOpsDone = true; markFlag('drawerOpWithAmount'); emit('drawer_op', { kind }); saveState(); posAlert(`${kind.toUpperCase()} Complete`, `${kind.toUpperCase()} posted to drawer.`); renderLposAll(); return;
  }
  pos.drawerMode = kind; pos.drawerOpPosted = false; posAlert(`${kind.toUpperCase()} Mode`, `Enter amount, press tender key ([Cash]/[Check]), then press [${kind === 'pickup' ? 'Pickup' : 'Loan'}] again.`); renderLposAll();
}
function startMediaSwap() {
  if (!requireCashier()) return;
  const amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert('Media Swap', 'Enter dollar amount to swap first.'); return; }
  pos.drawerSwapAmt = amt; pos.buffer = ''; pos.drawerMode = 'swap_from'; renderLposAll();
}
function doCheckCash() {
  if (!requireCashier()) return;
  const amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert('Check Cash', 'Enter check amount first.'); return; }
  const fee = 1.50, payout = Math.max(0, +(amt - fee).toFixed(2)); pos.buffer = '';
  state.drawerTotals.Check = +(state.drawerTotals.Check + amt).toFixed(2); state.drawerTotals.Cash = +(state.drawerTotals.Cash - payout).toFixed(2);
  state.drawerOpsDone = true; markFlag('drawerOpWithAmount'); saveState(); posAlert('Check Cashed', `Check: ${fmtMoney(amt)} | Fee: ${fmtMoney(fee)}<br/><strong>Cash Given: ${fmtMoney(payout)}</strong>`); renderLposAll();
}
function startTransReversal() {
  if (!requireCashier()) return;
  if (!state.laneJournal.length) { posAlert('Trans Revers', 'No completed transactions in this lane\'s journal.'); return; }
  const targetInv = parseInt(pos.buffer.trim(), 10); pos.buffer = '';
  const rec = !isNaN(targetInv) ? state.laneJournal.find(r => r.inv === targetInv && !r.reversed) : state.laneJournal.find(r => !r.reversed);
  if (!rec) { posAlert('Trans Revers', 'Transaction not found.'); return; }
  // DG §3.4: a reversal cancels a transaction from the last 30 days.
  if (rec.date && (Date.now() - new Date(rec.date + 'T00:00:00').getTime()) > 30 * 86400000) { posAlert('Trans Revers', `Invoice #${rec.inv} (${rec.date}) is older than 30 days and cannot be reversed.`); return; }
  openModal('Confirm Transaction Reversal (Can_tab)', `<div style="margin-bottom:12px;">Reverse Invoice #<strong>${rec.inv}</strong> (${fmtMoney(rec.total)})?</div><div style="display:flex; gap:8px; justify-content:flex-end;"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-danger" onclick="confirmTransReversal(${rec.inv})">Confirm Reversal</button></div>`);
}
window.confirmTransReversal = function(inv) {
  const rec = state.laneJournal.find(r => r.inv === inv);
  const bossCopy = state.ejLog.find(r => r.inv === inv); if (bossCopy && !bossCopy.reversed) { bossCopy.reversed = true; bossCopy.receiptText += '\n*** REVERSED (Can_tab) ***'; }
  emit('trans_reversed', { inv });
  if (rec && !rec.reversed) { rec.reversed = true; rec.receiptText += '\n*** REVERSED (Can_tab) ***'; state.demoSalesTotal = Math.max(0, +(state.demoSalesTotal - rec.total).toFixed(2)); addMailslot(`Transaction Reversal Inv#${inv}`); }
  closeModal(); saveState(); renderLposAll();
};
// [Prev/Next trans] read the lane's own journal (DG §2.2). Browsing while offline is an assumption (review S4).
function browseEJ(step) {
  const j = state.laneJournal; if (!j.length) { posAlert('Journal Empty', 'Complete a sale first.'); return; }
  // DG §2.2: type a transaction number, then [Prev trans], to go straight to that transaction.
  const want = parseInt(pos.buffer.trim(), 10); pos.buffer = '';
  if (!isNaN(want)) { const at = j.findIndex(r => r.inv === want); if (at === -1) { posAlert('Prev Trans', `Transaction #${want} is not in this lane's journal.`); renderLposAll(); return; } pos.ejCursor = at; }
  else pos.ejCursor = Math.max(0, Math.min(j.length - 1, pos.ejCursor + step));
  emit('journal_browse', { inv: j[pos.ejCursor].inv });
  posAlert(`Lane journal (${pos.ejCursor + 1}/${j.length})`, `<pre style="margin:0; font-size:12px; font-family:Consolas,monospace;">${j[pos.ejCursor].receiptText}</pre>${state.networkDown ? '<div class="trainer-note" style="margin-top:8px;"><span class="trainer-tag">Training aid</span><span>Assumed behaviour: browsing the lane journal while the network is down is not confirmed in the manuals.</span></div>' : ''}`);
}

function pressAccountNum() {
  if (!requireCashier()) return;
  const num = pos.buffer.trim(); if (!num) { posAlert('Accnt #', 'Enter Customer Account # (try <strong>1</strong>), then press [Accnt #].'); return; }
  if (pos.mode === 'price_check_once' || pos.mode === 'price_check_lock') { const c = state.posDb.clients.find(x => x.id === num); pos.buffer = ''; emit('account_balance_check', { id: num, found: !!c }); if (pos.mode === 'price_check_once') pos.mode = null; renderLposAll(); posAlert('Account Balance Check', c ? `Customer: <strong>${c.name}</strong><br/>Balance: <strong>${fmtMoney(c.balance)}</strong>` : 'Account not found.'); return; }
  if (state.networkDown) { openModal('Network Down', `<div style="margin-bottom:12px;"><strong>"Server not available - continue anyway?"</strong></div><div style="display:flex; gap:8px; justify-content:flex-end;"><button class="lv-btn" onclick="closeModal()">No</button><button class="lv-btn lv-btn-primary" onclick="attachAccount('${num}')">Yes (Manager Allow)</button></div>`); pos.buffer = ''; return; }
  pos.buffer = ''; attachAccount(num);
}
window.attachAccount = function(num) {
  closeModal(); const c = state.posDb.clients.find(x => x.id === num); if (!c) { posAlert('Account Not Found', `Account # "${num}" not found.`); return; }
  if (c.contactReq && c.contacts.length > 0) openModal(`Select Contact — ${c.name}`, `<div style="display:flex; flex-direction:column; gap:6px;">${c.contacts.map(ct => `<button class="lv-btn" style="justify-content:flex-start;" onclick="selectAcctContact('${c.id}', '${ct.replace(/'/g,"\\'")}')">${ct}</button>`).join('')}</div>`);
  else { pos.customer = { ...c, selectedContact: c.contacts[0] || c.name }; renderLposAll(); }
};
window.selectAcctContact = function(cid, contactName) { const c = state.posDb.clients.find(x => x.id === cid); pos.customer = { ...c, selectedContact: contactName }; closeModal(); renderLposAll(); };
function receiveOnAccount() {
  if (!requireCashier()) return;
  if (!pos.customer) { posAlert('R/A', 'Open a customer account first.'); return; }
  const amt = parseFloat(pos.buffer); if (isNaN(amt) || amt <= 0) { posAlert('R/A', 'Enter payment amount first.'); return; }
  pos.buffer = ''; pos.receipt.push({ lineId: pos.nextLineId++, type: 'ra', desc: `R/A PAYMENT (${pos.customer.name})`, qty: 1, unitPrice: amt, total: amt, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false });
  pos.customer.balance = Math.max(0, +(pos.customer.balance - amt).toFixed(2)); pos.screen = 'tender'; renderPosButtons(); renderLposAll();
}
function quickCash(bill) { if (!requireCashier()) return; const qty = parseFloat(pos.buffer) || 1; pos.buffer = String((bill * qty).toFixed(2)); tenderPayment('Cash'); }
// DG 2.2: most stores do not allow change on a credit card payment; debit over-tender is off by default.
const NO_CHANGE_TENDERS = new Set(['MC/Visa', 'Debit', 'House Charge']);
function tenderPayment(method) {
  if (!requireCashier()) return;
  if (pos.drawerMode === 'pickup' || pos.drawerMode === 'loan') {
    const amt = parseFloat(pos.buffer) || 0; pos.buffer = ''; if (amt <= 0) { posAlert(pos.drawerMode.toUpperCase(), `Enter amount first.`); return; }
    const key = method === 'Cash' ? 'Cash' : (method === 'Check' ? 'Check' : 'MC/Visa');
    if (pos.drawerMode === 'pickup') { state.drawerTotals[key] = +((state.drawerTotals[key] || 0) - amt).toFixed(2); state.drawerTotals.Pickups = +(state.drawerTotals.Pickups + amt).toFixed(2); }
    else { state.drawerTotals[key] = +((state.drawerTotals[key] || 0) + amt).toFixed(2); state.drawerTotals.Loans = +(state.drawerTotals.Loans + amt).toFixed(2); }
    pos.drawerOpPosted = true;
    pos.lastReceiptText = `*** ${pos.drawerMode.toUpperCase()} SLIP ***\nMedia: ${method}\nAmount: ${fmtMoney(amt)}`;
    document.getElementById('pos-last-receipt').textContent = pos.lastReceiptText; saveState(); renderLposAll(); return;
  }
  if (pos.drawerMode === 'swap_from') { pos.drawerSwapFrom = method; pos.drawerMode = 'swap_to'; renderLposAll(); return; }
  if (pos.drawerMode === 'swap_to') {
    const amt = pos.drawerSwapAmt, fromM = pos.drawerSwapFrom;
    if (state.drawerTotals[fromM] !== undefined) state.drawerTotals[fromM] = +(state.drawerTotals[fromM] - amt).toFixed(2);
    if (state.drawerTotals[method] !== undefined) state.drawerTotals[method] = +(state.drawerTotals[method] + amt).toFixed(2);
    pos.drawerMode = null; state.drawerOpsDone = true; markFlag('drawerOpWithAmount'); saveState(); posAlert('Media Swap Complete', `Moved <strong>${fmtMoney(amt)}</strong> from <strong>${fromM}</strong> to <strong>${method}</strong>.`); renderLposAll(); return;
  }
  const tots = calcTotals();
  if (tots.itemCount === 0 && !pos.receipt.some(r => r.type === 'ra' && !r.voided)) { posAlert(method, 'No open sale to tender.'); return; }
  if (method === 'House Charge' && !pos.customer) { posAlert('House Charge', 'Open a customer account first!'); return; }
  if (method === 'WIC' && pos.receipt.some(r => r.type === 'tender' && !r.voided)) { posAlert('WIC Rule', 'WIC payment MUST be the <strong>first payment</strong> in a mixed WIC/non-WIC transaction!'); return; }
  let amt = parseFloat(pos.buffer);
  if (isNaN(amt) || amt <= 0) {
    if (method === 'Cash' && state.posDb.cashCompulsoryTender) { emit('compulsory_blocked', {}); posAlert('Compulsory Tender Active!', 'Pos-Setup has <strong>Compulsory tender = Yes</strong> on Cash (101). Enter exact cash amount!'); return; }
    amt = tots.balanceDue;
  }
  if (method === 'WIC' && amt > tots.wicSub + 0.001) { posAlert('WIC Limit', `WIC payment (${fmtMoney(amt)}) cannot exceed WIC Subtotal (${fmtMoney(tots.wicSub)}).`); return; }
  if (NO_CHANGE_TENDERS.has(method) && amt > tots.balanceDue + 0.005) { posAlert(`${method}: No Change`, `${method} cannot be more than the balance due (${fmtMoney(tots.balanceDue)}). Stores do not give cash change on card or account payments. Enter the balance or less, or press the key with no amount to pay the exact balance.`); pos.buffer = ''; renderLposAll(); return; }
  if (method === 'House Charge' && pos.customer && (pos.customer.balance + amt > pos.customer.limit)) { posAlert('Credit Limit Exceeded', `Exceeds credit limit (${fmtMoney(pos.customer.limit)}).`); return; }
  pos.buffer = '';
  if (state.drawerTotals[method] !== undefined) state.drawerTotals[method] = +(state.drawerTotals[method] + Math.min(amt, tots.balanceDue)).toFixed(2);
  pos.receipt.push({ lineId: pos.nextLineId++, type: 'tender', desc: `TENDER: ${method.toUpperCase()}`, qty: 1, unitPrice: amt, total: amt, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false });
  emit('tender', { method, amount: amt });
  const after = calcTotals(); if (after.balanceDue <= 0.005) finalizeSale(after, method); else renderLposAll();
}
// Polling visits every lane (plan P4.2): each one gets its Local Outbox files and gives up its Outbox sales.
function runPollingCycle(isManual) {
  if (!state.lbossOpen) return;   // polling runs inside L-BOSS
  if (state.pollingStopped) { if (isManual) posAlert('Polling Stopped', 'Polling was stopped (Quit polling). Press <strong>Start All</strong>, or close and launch L-BOSS again.'); return; }
  if (!isManual && Date.now() < autoPollHoldUntil) return;
  const res = LANE_IDS.map(id => withLane(id, () => Object.assign({ id, host: laneHost() }, pollLane())));
  const down = res.filter(r => r.down), delivered = res.reduce((t, r) => t + (r.delivered || 0), 0), count = res.reduce((t, r) => t + (r.count || 0), 0);
  if (delivered) showToast(`Local Outbox: ${delivered} file(s) delivered (${res.filter(r => r.delivered).map(r => laneName(r.id)).join(', ')})`);
  if (count > 0 || delivered || isManual) {
    saveState(); refreshStoreViews();
    if (count > 0) showToast(`L-BOSS Polled ${count} SIL sale(s) from ${res.filter(r => r.count).map(r => laneName(r.id)).join(' and ')}`);
  }
  if (isManual && down.length) posAlert('Polling Error', down.map(r => `Cannot reach \\\\${r.host}\\C\\Outbox\\ while the network to ${laneName(r.id)} is DOWN.`).join('<br>'));
  else if (isManual && res.some(r => r.demoBlocked)) posAlert('Demo Limit', 'Run Report_Blank.sql first!');
}
// One lane, swapped in by withLane: no screen updates here.
function pollLane() {
  if (state.networkDown) return { down: true };
  collectDrawerTotals();
  const delivered = flushLocalOutbox();
  if (state.demoMode && state.demoSalesTotal >= 100) return { delivered, demoBlocked: true };
  let count = 0;
  while (state.posOutbox.length) { postSale(state.posOutbox.shift(), 'absorbed'); count++; }
  if (count > 0) emit('poll_collected', { count });
  return { delivered, count };
}
// L-BOSS posts one sale from the lane swapped in (polling, or Ck → Reprocess day).
function postSale(rec, how) {
  if (rec.offline) markFlag('offlineSaleRecovered');
  state.ejLog.unshift(rec);
  state.demoSalesTotal = +(state.demoSalesTotal + rec.total).toFixed(2);
  (rec.items || []).forEach(it => {
    if (it.type === 'item' && it.plu) {
      [state.lbossDb.plus, state.posDb.plus].forEach(arr => {
        const p = arr.find(x => x.plu === it.plu);
        if (p) {
          p.soldQty = +((p.soldQty || 0) + (it.qty || 1)).toFixed(2);
          p.soldAmt = +((p.soldAmt || 0) + (it.total || 0)).toFixed(2);
          p.stock = +((p.stock ?? 50) - (it.qty || 1)).toFixed(2);
        }
      });
    }
  });
  state.pollingLog.unshift(`${nowTime()} Polling 001 ${state.activeLane} ${how} Inv#${rec.inv} (${fmtMoney(rec.total)})`);
  addMailslot(`Mailslot received: 00100111ACT,${laneHost().toUpperCase()} (EJ Inv#${rec.inv} -> L-BOSS)`);
  state.loLog.unshift({ file: `EJ000${rec.inv}.sil`, status: 'OK', dir: 'POS -> BOSS', time: nowTime(), term: '001 ' + state.activeLane });
}

function finalizeSale(tots, lastMethod) {
  const change = Math.max(0, +(tots.paid - tots.total).toFixed(2)), inv = state.invoiceNum++;
  let changeNote = '';
  if (lastMethod === 'Food Stamp' && change > 0) { const paper = Math.floor(change), coins = +(change - paper).toFixed(2); changeNote = `FS CHANGE: Paper Stamps ${fmtMoney(paper)} + Cash Coins ${fmtMoney(coins)}`; }
  const linesText = pos.receipt.filter(r => !r.voided).map(r => `${r.desc.padEnd(28,' ').slice(0,28)} ${fmtMoney(r.total).padStart(8,' ')}`).join('\n');
  const rcptStr = [`===== LOGIVISION L-POS RECEIPT =====`, `Store: 001  Term: ${state.activeLane}  Inv#: ${inv}`, `Cashier: ${pos.cashier.printName}  ${new Date().toLocaleString()}`, pos.customer ? `Account: ${pos.customer.id} (${pos.customer.selectedContact})` : '', `------------------------------------`, linesText, `------------------------------------`, `SUBTOTAL: ${fmtMoney(tots.sub)}`, `${taxProfile().t1.name}: ${fmtMoney(tots.tax1)}` + (taxProfile().t2.rate ? `  ${taxProfile().t2.name}: ${fmtMoney(tots.tax2)}` : ''), `TOTAL:    ${fmtMoney(tots.total)}`, `PAID:     ${fmtMoney(tots.paid)}  CHANGE: ${fmtMoney(change)}`, changeNote, pos.trainingMode ? `*** TRAINING MODE (NOT POSTED) ***` : `Thank you for shopping!`].filter(Boolean).join('\n');
  pos.lastReceiptText = rcptStr; document.getElementById('pos-last-receipt').textContent = rcptStr;
  // Kept for [Print Invoice] (DG §3.9), training-mode sales included.
  pos.lastSale = { inv, date: new Date().toISOString().slice(0, 10), time: new Date().toLocaleTimeString(), lane: state.activeLane, cashier: pos.cashier.printName, customer: pos.customer ? { id: pos.customer.id, name: pos.customer.name, contact: pos.customer.selectedContact } : null, lines: clone(pos.receipt.filter(r => !r.voided)), sub: tots.sub, tax1: tots.tax1, tax2: tots.tax2, total: tots.total, paid: tots.paid, change, training: pos.trainingMode };
  if (!pos.trainingMode) {
    const silRec = { offline: !!state.networkDown, inv, date: new Date().toISOString().slice(0, 10), cashier: pos.cashier.name, total: tots.total, tax: +(tots.tax1 + tots.tax2).toFixed(2), items: JSON.parse(JSON.stringify(pos.receipt.filter(r => !r.voided))), receiptText: rcptStr, reversed: false };
    const demoBlocked = state.demoMode && (state.demoSalesTotal >= 100.00);
    state.posOutbox.push(silRec);
    state.laneJournal.unshift(clone(silRec)); if (state.laneJournal.length > 200) state.laneJournal.length = 200;
    addMailslot(`${laneName()} wrote EJ000${inv}.sil -> Outbox`);
    if (demoBlocked) markFlag('demoLimitHit');
    if (demoBlocked) state.urgentMsgs.push(`DEMO LIMIT ($100.00) exceeded! Run Report_Blank.sql + Deploy all changes.`);
    else if (!state.networkDown && !state.pollingStopped && state.autoPoll) {
      setTimeout(() => runPollingCycle(false), 350);
    }
  }
  const live = pos.receipt.filter(r => !r.voided);
  emit('sale_complete', { inv, total: tots.total, paid: tots.paid, change, training: pos.trainingMode, methods: live.filter(r => r.type === 'tender').map(r => r.desc.replace('TENDER: ', '')), plus: live.filter(r => r.type === 'item').map(r => r.plu), lines: live.filter(r => r.type === 'item' || r.type === 'dept').length });
  posAlert(change > 0 ? `Sale Complete — Change: ${fmtMoney(change)}` : 'Sale Complete', `<pre style="margin:0; font-size:12px; font-family:Consolas,monospace;">${rcptStr}</pre>`);
  pos.receipt = []; pos.customer = null; pos.taxExempt = false; pos.managerOverride = null; pos.priceLevel = 1; pos.screen = 'main';
  renderPosButtons(); saveState(); renderLposAll();
}
function calcTotals() {
  let itemCount = 0, sub = 0, fsSub = 0, wicSub = 0, tax1 = 0, tax2 = 0, paid = 0;
  const tp = taxProfile(); // Tax 2 is charged on the price before Tax 1 (not compounded), as in Manitoba.
  pos.receipt.filter(r => !r.voided).forEach(r => {
    if (r.type === 'tender') paid += r.total;
    else { if (r.type === 'item' || r.type === 'dept') itemCount += (r.qty >= 1 ? Math.round(r.qty) : 1); sub += r.total; if (r.fs) fsSub += r.total; if (r.wic) wicSub += r.total; if (!r.exempt) { if (r.tax1) tax1 += r.total * tp.t1.rate; if (r.tax2) tax2 += r.total * tp.t2.rate; } }
  });
  sub = +sub.toFixed(2); tax1 = +Math.max(0, tax1).toFixed(2); tax2 = +Math.max(0, tax2).toFixed(2);
  const total = +(sub + tax1 + tax2).toFixed(2);
  return { itemCount, sub, fsSub: +fsSub.toFixed(2), wicSub: +wicSub.toFixed(2), tax1, tax2, total, paid: +paid.toFixed(2), balanceDue: +(total - paid).toFixed(2) };
}
function taxCaption(t1, t2) { const tp = taxProfile(); const parts = []; if (t1) parts.push(`T1 ${tp.t1.name}`); if (t2 && tp.t2.rate) parts.push(`T2 ${tp.t2.name}`); return parts.join(' + ') || 'No tax'; }
function updateItemDetailCard(line) {
  const img = document.getElementById('lpos-img-box'), det = document.getElementById('lpos-detail-box');
  if (!line) { img.innerHTML = `<span style="color:#475569;">No Item</span>`; det.innerHTML = `<div><strong>Ready</strong></div><div style="font-size:11px; color:#334155;">${pos.cashier ? 'Scan item, enter PLU, or use sub-dept.' : 'Enter 6 -> [Cshr ID #].'}</div>`; return; }
  img.innerHTML = `<div style="background:#b45309; color:#fef3c7; width:100%; height:100%; display:flex; align-items:center; justify-content:center; padding:4px; border-radius:3px;">${line.desc.slice(0,18)}</div>`;
  det.innerHTML = `<div><strong>${line.desc}</strong> <span style="float:right; font-weight:700;">${fmtMoney(line.total)}</span></div><div style="font-size:11px;">${line.upc || 'OPEN DEPT'} • ${taxCaption(line.tax1, line.tax2)}</div><div style="font-size:11px;">Qty: ${line.qty} ${line.promo || ''}</div>`;
}
function renderLposAll() {
  const rcptEl = document.getElementById('lpos-receipt');
  if (!pos.receipt.length) rcptEl.innerHTML = `<div style="color:#93c5fd; text-align:center; margin-top:78px;">${pos.cashier ? 'Ready — Scan or enter PLU' : 'Press 6 then [Cshr ID #] to Sign In'}</div>`;
  else { rcptEl.innerHTML = pos.receipt.map(r => `<div class="rcpt-line ${r.lineId === pos.selectedLineId ? 'selected' : ''} ${r.voided ? 'voided' : ''}" onclick="selectReceiptLine(${r.lineId})"><span>${r.qty !== 1 ? r.qty + 'x ' : ''}${r.desc}</span><span>${r.type === 'info' ? '' : fmtMoney(r.total)}</span></div>`).join(''); rcptEl.scrollTop = rcptEl.scrollHeight; }
  const t = calcTotals();
  document.getElementById('t-count').textContent = t.itemCount;
  const tp = taxProfile(); document.getElementById('t-tax1-lbl').textContent = `Tax 1 (${tp.t1.name})`; document.getElementById('t-tax2-lbl').textContent = `Tax 2 (${tp.t2.name})`;
  document.getElementById('t-sub').textContent = fmtMoney(t.sub); document.getElementById('t-tax1').textContent = fmtMoney(t.tax1); document.getElementById('t-tax2').textContent = fmtMoney(t.tax2);
  document.getElementById('t-total').textContent = fmtMoney(t.paid > 0 && t.balanceDue > 0 ? t.balanceDue : t.total);
  document.getElementById('c-id').textContent = pos.customer ? pos.customer.id : '—'; document.getElementById('c-name').textContent = pos.customer ? pos.customer.name : '—';
  document.getElementById('c-contact').textContent = pos.customer ? pos.customer.selectedContact : '—'; document.getElementById('c-pts').textContent = pos.customer ? pos.customer.points : '0';
  document.getElementById('c-bal').textContent = pos.customer ? fmtMoney(pos.customer.balance) : '$0.00'; document.getElementById('c-lim').textContent = pos.customer ? fmtMoney(pos.customer.limit) : '—';
  let promptTxt = '';
  if (pos.lockedBy) promptTxt = `LOCKED (${pos.lockedBy})`;
  else if (pos.drawerMode === 'pickup') promptTxt = 'PICKUP: Enter amt -> Tender -> Pickup';
  else if (pos.drawerMode === 'loan') promptTxt = 'LOAN: Enter amt -> Tender -> Loan';
  else if (pos.drawerMode === 'swap_from') promptTxt = `SWAP ${fmtMoney(pos.drawerSwapAmt)}: Press OLD Tender`;
  else if (pos.drawerMode === 'swap_to') promptTxt = `SWAP ${fmtMoney(pos.drawerSwapAmt)} from ${pos.drawerSwapFrom}: Press NEW Tender`;
  else if (pos.mode === 'cshr_pw') promptTxt = `Password for ${pos.modeData.op.name}:`;
  else if (pos.mode === 'price_check_once') promptTxt = 'PRICE CHECK (1x): Enter PLU';
  else if (pos.mode === 'price_check_lock') promptTxt = 'PRICE CHECK LOCKED ON';
  else if (pos.mode === 'price_modify_scan') promptTxt = pos.modeData && pos.modeData.toBack ? 'PRICE CHANGE TO BACK: Scan/Enter PLU' : 'PRICE MODIFY: Scan/Enter PLU';
  else if (pos.mode === 'price_modify_new') promptTxt = `NEW PRICE for ${pos.modeData.item.desc}:`;
  else if (pos.mode === 'refund') promptTxt = 'REFUND MODE: Scan PLU or Dept';
  else if (pos.mode === 'refund_confirm') promptTxt = `REFUND ${pos.modeData.item.desc}: confirm price, press PLU`;
  else if (pos.mode === 'bottle_scan') promptTxt = 'BOTTLE RETURN: Scan bottle';
  else if (pos.mode === 'open_dept') promptTxt = 'OPEN DEPT: Enter price, press dept key';
  else if (pos.pendingQty !== null && pos.pendingFor !== null) promptTxt = `${pos.pendingQty} @ ${pos.pendingFor} for:`;
  else if (pos.pendingQty !== null) promptTxt = `QTY ${pos.pendingQty} x`;
  else if (t.paid > 0 && t.balanceDue > 0) promptTxt = `DUE ${fmtMoney(t.balanceDue)}`;
  document.getElementById('lpos-prompt-label').textContent = promptTxt;
  document.getElementById('lpos-buffer').textContent = pos.mode === 'cshr_pw' ? '*'.repeat(pos.buffer.length) : (pos.buffer || '0');
  const icons = [];
  if (state.receiptOn) icons.push('Receipt ON'); if (pos.heldSales.length) icons.push(`Hold (${pos.heldSales.length})`); if (pos.trainingMode) icons.push('TRAINING');
  if (pos.taxExempt) icons.push('TAX-EXEMPT'); if ((pos.priceLevel || 1) > 1) icons.push('PRICE LVL ' + pos.priceLevel); if (pos.shifts.tax1) icons.push('T1-SHIFT'); if (pos.shifts.tax2) icons.push('T2-SHIFT'); if (pos.managerOverride) icons.push('MGR-OVR'); if (pos.shifts.cpn) icons.push('CPN x' + (state.couponMultiplier || 2));
  document.getElementById('lpos-icons-left').textContent = icons.join(' • ') || 'L-POS Ready';
  document.getElementById('lpos-icons-right').textContent = state.networkDown ? 'OFFLINE (Local DB)' : 'Online';
  document.getElementById('lpos-notrunning').classList.toggle('hidden', state.lane.posRunning);
  refreshGlobalChrome(); evaluateMissions();
  observePos();
}
window.selectReceiptLine = function(id) { pos.selectedLineId = id; const line = pos.receipt.find(r => r.lineId === id); if (line) updateItemDetailCard(line); renderLposAll(); };

function openItemList() {
  if (!requireCashier()) return;
  const base = state.posDb.plus.filter(p => p.cat !== 1 || laneCatalogActive()), have = new Set(base.map(p => p.plu));
  const extra = laneCatalogActive() ? catalogSearch('', Infinity).filter(p => !have.has(p.plu)) : [];
  openAlphaSearch('Item List', base.concat(extra).map(p => ({ id: p.plu, label: `${p.desc} — ${fmtMoney(p.price)}`, val: p.plu })), (val) => { closeModal(); simScan(val); });
}
function openFindAccount() { if (!requireCashier()) return; openAlphaSearch('Find Account', state.posDb.clients.map(c => ({ id: c.id, label: `#${c.id} — ${c.name} (Bal: ${fmtMoney(c.balance)})`, val: c.id })), (val) => { attachAccount(val); }); }
function openAlphaSearch(title, items, onPick) {
  let query = '', selIdx = 0;
  const draw = () => {
    const all = items.filter(x => x.label.toLowerCase().includes(query.toLowerCase())), matches = all.slice(0, 50); if (selIdx >= matches.length) selIdx = Math.max(0, matches.length - 1);
    document.getElementById('modal-body').innerHTML = `<div style="font-size:12px; color:var(--muted); margin-bottom:8px;">Use <strong>PgDn / PgUp / Down / Up</strong> then press <strong>Enter</strong>.</div><div style="background:var(--surface-2); border:1px solid var(--border); border-radius:8px; padding:6px 10px; margin-bottom:8px; font-weight:700;">Search: ${query || '<span style="color:var(--muted);font-weight:400;">(type below)</span>'}</div><div style="background:var(--surface-2); border:1px solid var(--border); border-radius:8px; height:135px; overflow:auto; margin-bottom:10px;">${matches.map((m, i) => `<div style="padding:5px 10px; ${i === selIdx ? 'background:var(--accent); color:#fff; font-weight:600;' : ''}">${escHtml(m.label)}</div>`).join('') || '<div style="padding:8px;">No match</div>'}${all.length > 50 ? `<div style="padding:5px 10px; color:var(--muted); font-size:12px;">50 of ${all.length.toLocaleString()} shown. Type more letters.</div>` : ''}</div><div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;"><button class="lv-btn lv-btn-sm" id="vk-pgdn">PgDn</button><button class="lv-btn lv-btn-sm" id="vk-pgup">PgUp</button><button class="lv-btn lv-btn-sm" id="vk-dn">Down</button><button class="lv-btn lv-btn-sm" id="vk-up">Up</button><button class="lv-btn lv-btn-sm" id="vk-bk">Backspace</button><button class="lv-btn lv-btn-sm lv-btn-ok" id="vk-ent" style="margin-left:auto;">Enter (Select)</button></div><div class="alpha-keys">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '.split('').map(ch => `<button class="lv-btn lv-btn-sm vk-ch" data-ch="${ch}" style="padding:5px 2px;">${ch === ' ' ? 'SPC' : ch}</button>`).join('')}</div>`;
    document.querySelectorAll('.vk-ch').forEach(b => b.onclick = () => { query += b.dataset.ch; selIdx = 0; draw(); });
    document.getElementById('vk-bk').onclick = () => { query = query.slice(0,-1); selIdx = 0; draw(); };
    document.getElementById('vk-dn').onclick = () => { if (selIdx < matches.length - 1) selIdx++; draw(); };
    document.getElementById('vk-up').onclick = () => { if (selIdx > 0) selIdx--; draw(); };
    document.getElementById('vk-pgdn').onclick = () => { selIdx = Math.min(matches.length - 1, selIdx + 4); draw(); };
    document.getElementById('vk-pgup').onclick = () => { selIdx = Math.max(0, selIdx - 4); draw(); };
    document.getElementById('vk-ent').onclick = () => { if (matches[selIdx]) onPick(matches[selIdx].val); };
  };
  openModal(title, ''); draw();
}
function openFlipChart() { if (!requireCashier()) return; openModal('Flip Chart (Non-Barcoded Produce & Staples)', `<div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:8px;"><button class="pos-btn c-green" onclick="closeModal(); simScan('12')">Bananas $0.69/lb</button><button class="pos-btn c-yellow" onclick="closeModal(); simScan('3')">Soda Biscuits $2.19</button><button class="pos-btn c-orange" onclick="closeModal(); simScan('20')">2% Milk 4L $5.49</button><button class="pos-btn c-green" onclick="closeModal(); simScan('5')">Cream Corn $1.29</button><button class="pos-btn c-yellow" onclick="closeModal(); simScan('1')">Oreo Cookies $2.99</button><button class="pos-btn c-brown" onclick="closeModal(); simScan('11')">Water 24pk $4.99</button></div>`); }
// [S-Dpt List] (IM6): the demo store's sub-departments, or, with a store catalog in use, that store's own table
// (number, name and Tax 1 / Tax 2 from the catalog wizard), as the real list comes from L-BOSS.
const DEMO_SUBDEPTS = ['Grocery', 'Grocery Taxable', 'Produce', 'Meat', 'Confectionary', 'Fresh Baked', 'Cigarette Tobacco', 'Lotto Ticket'];
// Supervisor, 18 Dec 2026: every item and department pays GST + PST in training (the Tax shift and Tax Exmpt keys still work).
const DEPT_TAX = Object.fromEntries(DEMO_SUBDEPTS.map(d => [d, [true, true]]));
let subDeptChoices = [];
function currentSubDepts() {
  if (typeof laneCatalogActive === 'function' && laneCatalogActive() && CAT.subDepts && CAT.subDepts.size)
    return [...CAT.subDepts.values()].sort((a, b) => (+a.no) - (+b.no)).map(s => ({ no: s.no, name: String(s.name || s.dept || 'Sub-dept ' + s.no), t1: !!s.tax1, t2: !!s.tax2 }));
  return DEMO_SUBDEPTS.map((d, i) => ({ no: i + 1, name: d, t1: (DEPT_TAX[d] || [false, false])[0], t2: (DEPT_TAX[d] || [false, false])[1] }));
}
function openSubDeptList() {
  if (!requireCashier()) return;
  subDeptChoices = currentSubDepts();
  openModal('Sub-Department List', `<div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">${subDeptChoices.map((d, i) => `<button class="lv-btn" style="justify-content:flex-start;" onclick="pickSubDept(${i})">${escHtml(String(d.no))} — ${escHtml(d.name)}</button>`).join('')}</div>`);
}
window.pickSubDept = function(i) {
  const d = subDeptChoices[i]; closeModal(); if (!d) return;
  const ring = (amt) => { if (amt && !isNaN(parseFloat(amt))) { pos.buffer = String(amt); ringSubDept(d.name, d.t1, !d.t1, d.t2); } };
  if (parseFloat(pos.buffer) > 0) ring(pos.buffer); else uiPrompt(`Sub-Dept: ${d.name}`, 'Dollar amount', '2.50', ring);
};
// DG §2.2 / §3.9 [Print Invoice] (Alt-I): a formatted, full-page invoice of the last transaction, printed on the
// Windows default printer. The trainer shows the page on screen; the layout is the trainer's own (the format is customisable).
function printInvoice() {
  if (!requireCashier()) return;
  const s = pos.lastSale; if (!s) { posAlert('Print Invoice', 'No previous transaction. Finish a sale first, then press [Print Invoice].'); return; }
  const tp = taxProfile(), row = (a, b, strong) => `<tr${strong ? ' style="font-weight:700;"' : ''}><td colspan="3" style="text-align:right; padding:3px 8px;">${a}</td><td style="text-align:right; padding:3px 8px;">${b}</td></tr>`;
  const sold = s.lines.filter(r => r.type !== 'tender' && r.type !== 'info'), paid = s.lines.filter(r => r.type === 'tender');
  emit('print_invoice', { inv: s.inv });
  openModal('Print Invoice (Alt-I)', `<div class="lv-invoice" style="background:#fff; color:#111; border:1px solid #bbb; padding:22px 26px; font-family:Arial,Helvetica,sans-serif; font-size:12.5px; max-height:60vh; overflow:auto;">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #111; padding-bottom:8px; margin-bottom:10px;">
      <div><div style="font-size:18px; font-weight:700;">Store 001</div><div>Register ${escHtml(s.lane)} · Cashier ${escHtml(s.cashier)}</div></div>
      <div style="text-align:right;"><div style="font-size:18px; font-weight:700;">INVOICE${s.training ? ' (TRAINING)' : ''}</div><div>No. ${s.inv}</div><div>${s.date} ${escHtml(s.time)}</div></div>
    </div>
    ${s.customer ? `<div style="margin-bottom:10px;"><strong>Bill to:</strong> Account ${escHtml(s.customer.id)} — ${escHtml(s.customer.name || '')}${s.customer.contact && s.customer.contact !== s.customer.name ? ` (${escHtml(s.customer.contact)})` : ''}</div>` : ''}
    ${s.lines.filter(r => r.type === 'info' && !r.voided).map(r => `<div style="margin-bottom:6px;"><strong>Reference:</strong> ${escHtml(r.desc.replace(/^NUMBER ENTRY /, ''))}</div>`).join('')}
    <table style="width:100%; border-collapse:collapse;"><thead><tr style="border-bottom:1px solid #111; text-align:left;"><th style="padding:3px 8px;">Description</th><th style="padding:3px 8px; text-align:right;">Qty</th><th style="padding:3px 8px; text-align:right;">Unit</th><th style="padding:3px 8px; text-align:right;">Amount</th></tr></thead><tbody>
    ${sold.map(r => `<tr style="border-bottom:1px solid #e3e3e3;"><td style="padding:3px 8px;">${escHtml(r.desc)}${r.tax1 || r.tax2 ? ` <span style="color:#666; font-size:11px;">${[r.tax1 ? 'T1' : '', r.tax2 ? 'T2' : ''].filter(Boolean).join(' ')}${r.exempt ? ' exempt' : ''}</span>` : ''}</td><td style="padding:3px 8px; text-align:right;">${r.qty}</td><td style="padding:3px 8px; text-align:right;">${fmtMoney(r.unitPrice)}</td><td style="padding:3px 8px; text-align:right;">${fmtMoney(r.total)}</td></tr>`).join('')}
    ${row('Subtotal', fmtMoney(s.sub))}${s.tax1 ? row(escHtml(tp.t1.name), fmtMoney(s.tax1)) : ''}${s.tax2 ? row(escHtml(tp.t2.name), fmtMoney(s.tax2)) : ''}${row('Total', fmtMoney(s.total), true)}
    ${paid.map(r => row(escHtml(r.desc.replace('TENDER: ', 'Paid: ')), fmtMoney(r.total))).join('')}${s.change > 0 ? row('Change', fmtMoney(s.change)) : ''}
    </tbody></table></div>
    <div class="trainer-note" style="margin-top:10px;"><span class="trainer-tag">Training aid</span><span>On a lane this prints on the Windows default printer set in the printer set-up (DG §3.9). The layout here is an example; stores can customise it.</span></div>
    <div style="text-align:right; margin-top:8px;"><button class="lv-btn lv-btn-primary" onclick="closeModal()">Close</button></div>`);
}
// PG §16.1 F9 "Function Menu list" / DG §1 [FUNCTION MENUS]: the functions used rarely or only by management.
// Each one runs as if its key were pressed, so a typed amount is used as usual.
const LPOS_FUNCTION_MENU = [
  ['Reports', 'Ctrl-F5', () => openLaneReports('menu')], ['Cashier report (today)', 'Alt-F2', () => laneReport('cashier', 'menu')],
  ['Set-up menu (PosSetup)', 'Shift-F5', () => openPosMenuModal()], ['Training mode on / off', 'Ctrl-T', () => toggleTrainingMode()],
  ['Price verify', 'Ctrl-F12', () => pressPriceCheck()], ['Lock keyboard', '', () => lockKeyboard()], ['Password change', '', () => startPasswordChange()],
  ['Subtotal discount', 'Ctrl-F6', () => applySubtotalDiscount()], ['Department coupon', 'Shift-F12', () => startDeptCoupon()],
  ['Double coupon shift', 'Alt-2', () => toggleDoubleCoupon()], ['Print invoice', 'Alt-I', () => printInvoice()],
  ['Price change to back', 'Shift-F6', () => startPriceChangeToBack()], ['Number entry', 'Ctrl-F4', () => numberEntry()], ['Price level', 'Alt-F5', () => setPriceLevel()],
  ['Transaction reversal', 'Shift-F11', () => startTransReversal()],
  ['Cleanup (disk space)', '', () => posAlert('Cleanup', 'Cleanup is a store-manager task on the real lane; it is not part of this trainer.')]
];
function openFunctionMenu() {
  if (!requireCashier()) return;
  openModal('Function Menu (F9)', `<div style="margin-bottom:8px; font-size:12.5px;">Functions used rarely or by management. Pick one${pos.buffer ? ` (amount entered: <strong>${escHtml(pos.buffer)}</strong>)` : ''}.</div><div style="display:flex; flex-direction:column; gap:6px; max-height:55vh; overflow:auto;">${LPOS_FUNCTION_MENU.map(([name, key], i) => `<button class="lv-btn" id="fn-menu-${i}" onclick="runFunctionMenu(${i})" style="justify-content:flex-start;">${i + 1} — ${name}${key ? ` <span class="tv-user" style="margin-left:auto;">${key}</span>` : ''}</button>`).join('')}</div><div style="text-align:right; margin-top:8px;"><button class="lv-btn" onclick="closeModal()">Close</button></div>`);
}
window.runFunctionMenu = function(i) { const f = LPOS_FUNCTION_MENU[i]; if (!f) return; closeModal(); emit('key', { label: f[0], via: 'function_menu' }); f[2](); };
function reprintReceipt() { if (!pos.lastReceiptText) { posAlert('Rcpt Copy', 'No previous receipt.'); return; } posAlert('Receipt Copy (F11)', `<pre style="margin:0; font-size:12px; font-family:Consolas,monospace;">${pos.lastReceiptText}</pre>`); }
function startPasswordChange() { if (!requireCashier()) return; uiPrompt('Password Change', `New password for ${escHtml(pos.cashier.name)}`, '', (np) => { pos.cashier.pass = np; const op = state.posDb.ops.find(o => o.id === pos.cashier.id); if (op) op.pass = np; saveState(); posAlert('Password Changed', 'Updated on L-POS.'); }, 'password'); }
document.getElementById('lpos-top-menu-btn').addEventListener('click', openPosMenuModal);
function openPosMenuModal() { openModal('L-POS Top Bar Menu', `<div style="margin-bottom:12px; font-size:13px;">Launching <strong>PosSetup</strong> from the live L-POS top bar applies changes on the <strong>very next transaction</strong>!</div><div style="display:flex; flex-direction:column; gap:8px;"><button class="lv-btn lv-btn-primary" onclick="closeModal(); switchView('tools'); toolTab('possetup');">Open PosSetup -> Buttons &amp; Forms</button><button class="lv-btn" onclick="closeModal(); switchView('lboss');">Switch to L-BOSS Back Office</button></div>`); }

// PC keyboard shortcuts from PG §16.1, each mapped to the touch-screen key that does the same job.
// Left out on purpose: Alt-F4 (Windows closes the browser), Ctrl-PgUp/PgDn (the browser switches tabs),
// and functions the trainer has no key for (Sh-F6, Ctrl-F4, Alt-F5). Keys with no touch-screen button (Ctrl-F6, Alt-2, Shift-F12, F9, Shift-F5, Ctrl-F12) are in LPOS_KEY_ONLY below..
const LPOS_SHORTCUTS = {
  'Shift-F1': '$ Foreign', 'Alt-F1': 'No Sale', 'Shift-F2': 'Managr ID#', 'F3': 'Check', 'Alt-F3': 'Sbtl Foreign',
  'Shift-F3': 'Tax 1 Shift', 'Ctrl-F3': 'Rcpt On-Off', 'F4': 'House Charge', 'Shift-F4': 'Price Modify', 'F5': 'MC Visa',
  'F6': 'Item Dsc%', 'F7': 'MC Visa', 'Shift-F8': 'Refund', 'Alt-F8': 'Error Correc', 'Shift-F9': 'Item List',
  'Ctrl-F9': 'Find Accnt', 'Shift-F10': 'S-Dpt List', 'Alt-F11': 'Lottery P/O', 'Shift-F11': 'Trans Revers', 'Ctrl-F11': 'P/O',
  'F12': 'Store Cpn', 'Alt-F12': 'Vendor Cpn', 'Alt-1': 'Grocery', 'Alt-B': 'Bottle Return', 'Alt-F': 'Flip Chart',
  'Alt-I': 'Print Invoice', 'Alt-R': 'R/A', 'Alt-S': 'Scale', 'Ctrl-F': 'Food Stamp'
};
// PG §16.1 lists three more keyboard functions without describing them. What each does here is the trainer's reading of
// its name, built on what the manuals do describe:
// Sh-F6 Price change to back: [Price Modify] that always updates the L-BOSS master and deploys it (DG §2.2, the 'update back office' setting).
function startPriceChangeToBack() { if (!requireCashier()) return; pos.mode = 'price_modify_scan'; pos.modeData = { toBack: true }; renderLposAll(); }
// Ctrl-F4 Number entry: records a typed reference number (a cheque, order or customer number) on the sale. It changes no total.
function numberEntry() {
  if (!requireCashier()) return;
  const n = pos.buffer.trim(); if (!n) { posAlert('Number Entry', 'Type the number first, then press Number entry (Ctrl-F4).'); return; }
  pos.buffer = ''; pos.receipt.push({ lineId: pos.nextLineId++, type: 'info', desc: 'NUMBER ENTRY #' + n, qty: 1, unitPrice: 0, total: 0, tax1: false, tax2: false, fs: false, wic: false, disc: false, voided: false });
  emit('number_entry', { number: n }); renderLposAll();
}
// Alt-F5 Price level: items rung after it use that price level (PG §3: the price level table, F126; every PLU has a level 1 price).
// An item with no price on the chosen level rings at level 1. Back to level 1 when the sale ends.
function setPriceLevel() {
  if (!requireCashier()) return;
  const n = parseInt(pos.buffer.trim() || '1', 10); pos.buffer = '';
  if (!(n >= 1 && n <= 9)) { posAlert('Price Level', 'Type a price level from 1 to 9, then press Price level (Alt-F5).'); renderLposAll(); return; }
  pos.priceLevel = n; emit('price_level', { level: n });
  showToast(n === 1 ? 'Price level 1 (normal prices).' : 'Price level ' + n + ' for this sale. Items with no level ' + n + ' price ring at level 1.');
  renderLposAll();
}
// Keys the default touch screen does not have (PG §16.1 and DG §3.5–3.6). Shift-F12 is the trainer's choice: PG leaves it free.
const LPOS_KEY_ONLY = { 'Ctrl-F6': ['Subtl Discount', applySubtotalDiscount], 'Alt-2': ['Double Cpn', toggleDoubleCoupon], 'Shift-F12': ['Dept Coupon', startDeptCoupon],
  'F9': ['Function Menu', openFunctionMenu], 'Shift-F5': ['Set-up Menu', openPosMenuModal], 'Ctrl-F12': ['Price Verify', pressPriceCheck],
  'Shift-F6': ['Price Chg Back', startPriceChangeToBack], 'Ctrl-F4': ['Number Entry', numberEntry], 'Alt-F5': ['Price Level', setPriceLevel] };
// Runs a register key by its label, as a click would, and logs it as a keyboard press. False if the key is not on this lane.
function pressKeyByLabel(label) {
  const def = visibleKeys([...LPOS_TOP_MAIN, ...LPOS_BOT_MAIN, ...LPOS_TENDER]).find(b => b.l === label);
  if (!def || keyBlockedByFocus(label)) return !!def;
  emit('key', { label, via: 'keyboard' }); def.act(); return true;
}
// Global keyboard + USB HID Barcode Scanner Wedge capture on L-POS
// A scanner types each character a few ms apart and ends with Enter; people take 100 ms or more per key.
// Every printable key is timed: a gap over WEDGE_GAP_MS starts a new burst, so wedgeBuf holds the last fast burst.
let wedgeBuf = '', wedgeLastTs = 0;
const WEDGE_GAP_MS = 60;
document.addEventListener('keydown', (e) => {
  if (currentView !== 'lpos' || document.getElementById('view-lpos').classList.contains('hidden')) return;
  const modalOpen = !document.getElementById('sim-modal').classList.contains('hidden');
  const shelfOpen = modalOpen && !!document.getElementById('barcode-shelf');   // scanning a bar code shown on the shelf
  if (modalOpen && !shelfOpen) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (!state.lane.posRunning) return;
  const now = Date.now();
  const fast = now - wedgeLastTs <= WEDGE_GAP_MS;
  if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
    wedgeBuf = fast ? wedgeBuf + e.key : e.key;
    wedgeLastTs = now;
    if (shelfOpen) { e.preventDefault(); return; }             // only collect the scan while the shelf is open
    if (e.key === '`') { e.preventDefault(); wedgeBuf = ''; emit('key', { label: 'Sub Total', via: 'keyboard' }); pressSubtotal(); return; }
    if (/^[0-9.]$/.test(e.key)) { emit('key', { label: e.key, via: 'keyboard' }); pressDigit(e.key); }
    return;
  }
  // The scanner's Enter: ring the burst up, even when a register button still has focus from a mouse click
  // (before, that Enter "clicked" the focused button and the scan was lost).
  if (e.key === 'Enter' && fast && wedgeBuf.length >= 4) {
    e.preventDefault();
    const scanned = wedgeBuf;
    wedgeBuf = ''; wedgeLastTs = 0; pos.buffer = '';
    if (shelfOpen) closeModal();
    processBarcodeScan(scanned);
    return;
  }
  if (shelfOpen) return;
  if (e.key === 'Enter' && document.activeElement && document.activeElement !== document.body) return; // let focused buttons work
  const combo = (e.ctrlKey ? 'Ctrl-' : '') + (e.altKey ? 'Alt-' : '') + (e.shiftKey ? 'Shift-' : '') + (e.key.length === 1 ? e.key.toUpperCase() : e.key);
  if (LPOS_SHORTCUTS[combo] && pressKeyByLabel(LPOS_SHORTCUTS[combo])) { e.preventDefault(); wedgeBuf = ''; return; }
  if (LPOS_KEY_ONLY[combo]) { e.preventDefault(); wedgeBuf = ''; const [label, fn] = LPOS_KEY_ONLY[combo]; if (!keyBlockedByFocus(label)) { emit('key', { label, via: 'keyboard' }); fn(); } return; }
  if (e.key === 'Enter') {
    e.preventDefault();
    wedgeBuf = '';
    if (pos.buffer.length >= 6) processBarcodeScan(pos.buffer);
    else { emit('key', { label: 'PLU', via: 'keyboard' }); pressPLU(false); }
  }
  else if (e.key === 'Escape') { wedgeBuf = ''; emit('key', { label: 'Clear', via: 'keyboard' }); pressClear(); }
  else if (e.key === 'F1' && e.ctrlKey) { e.preventDefault(); emit('key', { label: 'Cshr ID #', via: 'keyboard' }); pressCashierId(); }
  else if (e.key === 'F1') { e.preventDefault(); emit('key', { label: 'Cash', via: 'keyboard' }); tenderPayment('Cash'); }
  else if (e.key === 'F2' && e.altKey) { e.preventDefault(); laneReport('cashier', 'keyboard'); }
  else if (e.key === 'F5' && e.ctrlKey) { e.preventDefault(); openLaneReports('keyboard'); }
  else if (e.key === 'F2') { e.preventDefault(); emit('key', { label: 'Hold & Recall', via: 'keyboard' }); pressHoldRecall(); }
  else if ((e.key === 't' || e.key === 'T') && e.ctrlKey) { e.preventDefault(); emit('key', { label: 'Training', via: 'keyboard' }); toggleTrainingMode(); }
  else if (e.key === 'F8' && e.ctrlKey) { e.preventDefault(); emit('key', { label: 'Cancel Sale', via: 'keyboard' }); cancelEntireSale(); }
  else if (e.key === 'F8') { e.preventDefault(); emit('key', { label: 'Error Correc', via: 'keyboard' }); errorCorrect(); }
  else if (e.key === 'F10') { e.preventDefault(); emit('key', { label: '@/for', via: 'keyboard' }); pressAtFor(); }
  else if (e.key === 'F11') { e.preventDefault(); emit('key', { label: 'Rcpt Copy', via: 'keyboard' }); reprintReceipt(); }
});

// ================== END OF DAY ON THE LANE ==================
// PG §16.1: Ctrl-F5 opens Reports; Alt-F2 prints the current cashier's report for today. The manuals do not use
// "X read / Z read", so neither does the trainer. Lane reports come from the lane's own journal, so they work
// offline; the floating-cashier report needs L-BOSS (PG "How Polling Works").
const DRAWER_FLOAT = 200;
window.openOptionMenu = function() {
  if (!requireCashier()) return;
  openModal('Option Menu', `<div style="display:flex; flex-direction:column; gap:8px;">
    <button class="lv-btn" id="opt-reports" onclick="openLaneReports('menu')" style="justify-content:flex-start;">Reports <span class="tv-user" style="margin-left:auto;">Ctrl-F5</span></button>
    <button class="lv-btn" onclick="closeModal(); toggleTrainingMode()" style="justify-content:flex-start;">Training mode on / off <span class="tv-user" style="margin-left:auto;">Ctrl-T</span></button>
    <button class="lv-btn" onclick="posAlert('Price Verify', 'Use [Price Check]: type the PLU, then press the key.')" style="justify-content:flex-start;">Price Verify</button>
    <button class="lv-btn" onclick="posAlert('Cleanup', 'Cleanup is a store-manager task on the real lane; it is not part of this trainer.')" style="justify-content:flex-start;">Cleanup</button>
    <div style="text-align:right;"><button class="lv-btn lv-btn-primary" onclick="closeModal()">Close</button></div></div>`);
};
window.openLaneReports = function(via) {
  if (!state.lane.posRunning) return;
  if (!requireCashier()) return;
  emit('lane_reports_menu', { via: via || 'menu' });
  openModal('Reports (Ctrl-F5)', `<div style="display:flex; flex-direction:column; gap:8px;">
    <button class="lv-btn" id="rep-cashier" onclick="laneReport('cashier', 'menu')" style="justify-content:flex-start;">Cashier report: current cashier, today <span class="tv-user" style="margin-left:auto;">Alt-F2</span></button>
    <button class="lv-btn" id="rep-terminal" onclick="laneReport('terminal', 'menu')" style="justify-content:flex-start;">Terminal report: ${laneName()}, today</button>
    <button class="lv-btn" id="rep-floating" onclick="laneReport('floating', 'menu')" style="justify-content:flex-start;">Floating cashier report (all lanes)</button>
    <div style="text-align:right;"><button class="lv-btn lv-btn-primary" onclick="closeModal()">Close</button></div></div>`);
};
// Totals of the lane's journal for today: sales, tax and each tender (cash net of change).
function laneDayTotals(cashierName) {
  const today = new Date().toISOString().slice(0, 10), t = { count: 0, sales: 0, tax: 0, media: {} };
  state.laneJournal.filter(r => r.date === today && !r.reversed && (!cashierName || r.cashier === cashierName)).forEach(r => {
    t.count++; t.sales += r.total; t.tax += r.tax || 0;
    const tenders = (r.items || []).filter(i => i.type === 'tender'), paid = tenders.reduce((s, i) => s + i.total, 0), change = Math.max(0, paid - r.total);
    tenders.forEach(i => { const m = i.desc.replace('TENDER: ', ''); t.media[m] = (t.media[m] || 0) + i.total; });
    if (change > 0.005) t.media.CASH = (t.media.CASH || 0) - change;
  });
  t.sales = +t.sales.toFixed(2); t.tax = +t.tax.toFixed(2);
  return t;
}
window.laneReport = function(kind, via) {
  if (!state.lane.posRunning) return;
  if (!requireCashier()) return;
  if (kind === 'floating' && !laneReachable()) {
    emit('lane_report', { kind, via: via || 'menu', ok: false });
    posAlert('Floating cashier report', 'Not available: ' + laneName() + ' cannot reach L-BOSS. The floating-cashier report collects every lane through the back office, so it needs the network. The cashier and terminal reports still work: they use this lane\'s own journal.');
    return;
  }
  const c = pos.cashier, t = laneDayTotals(kind === 'cashier' ? c.name : null), d = state.drawerTotals, line = (a, b) => `${a.padEnd(24, ' ')}${b.padStart(12, ' ')}`;
  const title = kind === 'cashier' ? 'CASHIER REPORT (TODAY)' : kind === 'terminal' ? 'TERMINAL REPORT (TODAY)' : 'FLOATING CASHIER REPORT';
  const media = Object.keys(t.media).sort().map(m => line('  ' + m, fmtMoney(t.media[m])));
  const txt = [`===== ${title} =====`, `Store: 001  Term: ${state.activeLane}`, kind === 'terminal' ? 'All cashiers on this lane' : `Cashier: ${c.printName || c.name} (${c.id})`, new Date().toLocaleString(), '-'.repeat(36),
    line('Transactions', String(t.count)), line('Sales incl. tax', fmtMoney(t.sales)), line('  of which tax', fmtMoney(t.tax)), '-'.repeat(36), 'MEDIA', ...(media.length ? media : ['  (no sales yet)']), '-'.repeat(36),
    `DRAWER (${laneName()})`, line('  Start float', fmtMoney(DRAWER_FLOAT)), line('  Pick-ups', fmtMoney(d.Pickups || 0)), line('  Loans', fmtMoney(d.Loans || 0)), line('  Cash expected in drawer', fmtMoney(d.Cash || 0)),
    pos.trainingMode ? '\n** TRAINING MODE: training sales are not counted **' : ''].join('\n');
  emit('lane_report', { kind, via: via || 'menu', ok: true, cash: d.Cash || 0, count: t.count });
  posAlert(title.charAt(0) + title.slice(1).toLowerCase(), `<pre style="margin:0; font-size:12px; font-family:Consolas,monospace;">${escHtml(txt)}</pre>`);
};
// Polling brings the lane's drawer totals to L-BOSS with the sales, for the pick-up / media declaration in Entry.
function collectDrawerTotals() {
  if (!laneReachable() || state.activeLane !== '001') return;   // Module 4 counts the Lane 001 drawer
  state.bossDrawer = { at: nowTime().slice(0, 8), date: new Date().toISOString().slice(0, 10), totals: clone(state.drawerTotals) };
  emit('drawer_collected', {});
}
