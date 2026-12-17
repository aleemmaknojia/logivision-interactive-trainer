// ================== EVENT LOG ==================
// Everything the learner does in the store becomes an event ({type, t, view, ...}).
// Lessons tick their steps from these events; nothing here changes the simulator.
const eventLog = [];
const eventListeners = [];
function emit(type, data) {
  const e = Object.assign({ type, t: Date.now(), view: typeof currentView === 'string' ? currentView : '', lane: typeof state === 'object' && state.activeLane || '001' }, data || {});
  eventLog.push(e); if (eventLog.length > 300) eventLog.shift();
  eventListeners.forEach(fn => { try { fn(e); } catch (err) { console.error(err); } });
  return e;
}
function onEvent(fn) { eventListeners.push(fn); }
// Event names reserved for the Phase 3 import lessons (docs/item-import-ux-design.md §6). Not emitted yet:
//   folder_opened {path} · import_file_dropped {file, folder} · file_opened {file, folder, ext} · file_saved {file, folder, valid}
//   file_renamed {from, to, folder} · file_props_opened {file} · import_archive_cleared {file} · import_waiting {file, why}
//   import_ok {file, added, updated, skipped} · import_unprocessed {file, reason, line} · import_reprocessed {file, ok}
//   export_run {cmd, style, ok, reason} · lesson_answer {id, ok} · ticket_answer {ticket, choice}
// In use: deploy_all {count, queued}, unprocessed_clicked, urgent_deleted, viewlog_tab {tab}, maint_tab {tab},
//   tests_run {test, hits}, plu_posted, plu_not_found {code}, catalog_loaded, catalog_switched {active}, catalog_removed.

// The register redraws after every change, so comparing before/after snapshots there
// gives one place to notice sign on/off, locks, new or voided lines and pending quantities.
let posSnap = null;
function snapPos() {
  return { cashier: pos.cashier ? pos.cashier.id : null, locked: pos.lockedBy, screen: pos.screen, qty: pos.pendingQty, forQty: pos.pendingFor, mode: pos.mode, buffer: pos.buffer,
    lines: pos.receipt.map(r => ({ id: r.lineId, voided: !!r.voided })) };
}
function observePos() {
  const s = snapPos(), p = posSnap; posSnap = s;
  if (p) {
    if (s.cashier && !p.cashier) emit('signin', { id: s.cashier });
    if (!s.cashier && p.cashier) emit('signout', { id: p.cashier });
    if (s.locked && !p.locked) emit('lock');
    if (!s.locked && p.locked) emit('unlock');
    if (s.screen !== p.screen) emit('screen', { screen: s.screen });
    if (s.qty !== null && s.qty !== p.qty) emit('qty_set', { qty: s.qty });
    if (s.forQty !== null && s.forQty !== p.forQty) emit('for_set', { forQty: s.forQty });
    if (s.mode !== p.mode) emit('mode', { mode: s.mode, prev: p.mode });
    const before = new Map(p.lines.map(l => [l.id, l]));
    pos.receipt.forEach(r => {
      const old = before.get(r.lineId);
      if (!old && r.type !== 'tender') emit('line_added', { line: r, plu: r.plu || null, kind: r.type, source: r.type === 'item' ? (pos.lastSource || 'plu') : r.type });
      if (old && r.voided && !old.voided) emit('line_voided', { line: r, plu: r.plu || null });
    });
  }
  if (typeof lessonCheckState === 'function') lessonCheckState();
}

// ---------- Focus mode hooks used by the register (the lesson engine fills these in) ----------
let focusKeys = null;          // Set of key labels active in the current lesson, or null (everything active)
let focusCaptions = false;     // Guided register: plain captions under the authentic key labels
const KEY_CAPTIONS = {
  'Cshr ID #': 'sign on / off', 'Clear': 'empty the entry', 'PLU': 'ring by number', '@/for': 'quantity', 'Error Correc': 'void a line',
  'Sub Total': 'go to payment', 'Tender Menu': 'payment keys', 'Dept Menu': 'back to items', 'Price Check': 'look up a price', 'Lock Keybd': 'lock the lane',
  'Produce': 'department', 'Grocery': 'department', 'Item List': 'find an item', 'Up': 'select line', 'Down': 'select line',
  'Cash': 'pay cash', '$5': 'cash: $5 bill', '$10': 'cash: $10 bill', '$20': 'cash: $20 bill', '$50': 'cash: $50 bill', 'MC Visa': 'card: no change',
  'Debit': 'debit card', 'Cancel Sale': 'void whole sale',
  'Hold & Recall': 'park / bring back', 'Refund': 'return an item', 'Price Modify': 'this entry only', 'Training': 'practice mode', 'Pickup': 'cash out of drawer', 'Loan': 'cash into drawer'
};
// Which module teaches a key (app-flow plan §4.3). Used for the "covered in Module n" tooltip.
const KEY_MODULE = (() => {
  const m = {};
  const set = (n, keys) => keys.forEach(k => { if (!m[k]) m[k] = n; });
  set(1, ['0','1','2','3','4','5','6','7','8','9','.','00','Clear','Cshr ID #','PLU','@/for','Error Correc','Sub Total','Tender Menu','Up','Down','Item List','Price Check','Lock Keybd','Produce','Grocery','Cash','$5','$10','$20','$50','MC Visa','Debit','Cancel Sale','Dept Menu']);
  set(2, ['Hold & Recall','Refund','Managr ID#','No Sale','Rcpt Copy','Accnt #','Find Accnt','Item Dsc%','Store Cpn','Vendor Cpn','Bottle Return','Meat','Confectionary','Cigarette Tobacco','Grocery Taxable','Fresh Baked','Lotto Ticket','Lottery P/O','Flip Chart','S-Dpt List','Page Up','Page Down','Price Modify','Pickup','Loan','Media Swap','P/O','Disc Senior','Check','House Charge','R/A','Gift Certif','Check Cash','Training','Passw Chng']);
  set(3, ['Tax 1 Shift','Tax 2 Shift','Scale','Tax Exmpt','Rcpt On-Off','Print Invoice']);
  set(4, ['Option Menu','Prev Trans','Next Trans','Trans Revers']);
  return m;
})();
function keyIsDimmed(label) { return !!(focusKeys && !focusKeys.has(label)); }
function keyBlockedByFocus(label) {
  if (!keyIsDimmed(label)) return false;
  const n = KEY_MODULE[label];
  showToast(`Trainer: [${label}] is covered ${n ? 'in Module ' + n : 'later in the course'}. ${L ? 'It is switched off in this lesson.' : 'Switch the register to Full in the Trainer bar to use it now.'}`);
  emit('key_blocked', { label });
  return true;
}
function decorateKeyForLesson(el, label) {
  if (keyIsDimmed(label)) {
    el.classList.add('key-dimmed'); el.setAttribute('aria-disabled', 'true');
    const n = KEY_MODULE[label]; el.title = `Trainer: covered ${n ? 'in Module ' + n : 'later in the course'}`;
  } else if (focusCaptions && KEY_CAPTIONS[label]) {
    const cap = document.createElement('span'); cap.className = 'key-cap'; cap.textContent = KEY_CAPTIONS[label]; el.appendChild(cap); el.classList.add('has-cap');
  }
}

// Scans arrive through processBarcodeScan; remember the source so a lesson can tell a scan from a keyed PLU.
(function wrapScan() {
  const orig = window.processBarcodeScan;
  window.processBarcodeScan = function(code) { pos.lastSource = 'scan'; emit('scan', { code }); try { return orig.apply(this, arguments); } finally { pos.lastSource = null; } };
})();
