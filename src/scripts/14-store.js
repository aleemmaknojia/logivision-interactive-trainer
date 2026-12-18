// ================== ONE STORE: L-BOSS ⇄ LANE 001 (plan §5.2) ==================
// Changes posted in L-BOSS travel to the lane as "packages":
//   lane unreachable          → wait in the L-BOSS Local Outbox, delivered when polling reaches the lane again (PG §13.1.1)
//   lane up, L-POS not running → wait in the register Inbox, absorbed when L-POS starts (PG §13.1.1, "How Polling Works")
//   lane up, L-POS running     → applied at once
const clone = o => JSON.parse(JSON.stringify(o));
function laneReachable() { return !state.networkDown; }

// ---------- Lanes 001 and 002 (plan P4.2) ----------
// The lane on screen keeps its data in the usual fields; the other lane's copy is parked. withLane() swaps a lane in,
// runs the existing single-lane code for it, and swaps back, so sending and polling work the same for every lane.
const LANE_IDS = ['001', '002'];
const LANE_KEYS = ['posDb', 'lane', 'posOutbox', 'laneJournal', 'networkDown', 'localOutbox', 'drawerTotals'];
function laneName(id) { return 'Lane ' + (id || state.activeLane); }
function laneHost(id) { return 'Pos' + (id || state.activeLane).slice(1); }   // '001' -> Pos01
function laneData(id) { return id === state.activeLane ? state : state.parkedLanes[id]; }   // read-only look at any lane
function swapLane(id) {
  if (id === state.activeLane || !state.parkedLanes[id]) return;
  const park = {}; LANE_KEYS.forEach(k => { park[k] = state[k]; });
  const next = state.parkedLanes[id];
  state.parkedLanes[state.activeLane] = park; delete state.parkedLanes[id];
  LANE_KEYS.forEach(k => { state[k] = next[k]; }); state.activeLane = id;
}
function withLane(id, fn) { const prev = state.activeLane; swapLane(id); try { return fn(); } finally { swapLane(prev); } }
// Lessons start at Lane 001 with Lane 002 a clean copy of it (online, running, nothing waiting).
function resetOtherLanes() {
  swapLane('001');
  Object.keys(state.parkedLanes).forEach(id => { state.parkedLanes[id] = makeParkedLane(state.posDb); });
}
// The technician walks to the other register: a different PC, so nobody is signed on there yet.
window.walkToLane = function(id) {
  if (id === state.activeLane || !LANE_IDS.includes(id)) return;
  if (pos.receipt.some(r => !r.voided)) { posAlert('Sale open', `Finish or void the sale on ${laneName()} before you go to ${laneName(id)}.`); return; }
  Object.assign(pos, { screen: 'main', buffer: '', cashier: null, lockedBy: null, managerOverride: null, receipt: [], selectedLineId: null, pendingQty: null, pendingFor: null,
    shifts: { tax1: false, tax2: false, fs: false }, taxExempt: false, customer: null, drawerMode: null, mode: null, modeData: {} });
  swapLane(id);
  emit('lane_switch', { lane: id });
  saveState(); renderPosButtons(); renderLposAll(); updateItemDetailCard(null); refreshStoreViews();
  showToast(state.networkDown ? `You are at ${laneName()}. It cannot reach the back office.` : `You are at ${laneName()}. Sign on to ring sales here.`);
};
function renderLaneSwitch() {
  const el = document.getElementById('lane-switch'); if (!el) return;
  el.innerHTML = `<span class="ls-label">Register</span>` + LANE_IDS.map(id => { const on = id === state.activeLane, d = laneData(id);
    const warn = d && (d.networkDown || !d.lane.posRunning);
    return `<button class="ls-btn${on ? ' on' : ''}" aria-pressed="${on}" id="lane-btn-${id}" onclick="walkToLane('${id}')" title="${on ? 'You are at this register' : 'Walk to this register'}">${laneName(id)}${warn && !document.body.classList.contains('aids-hidden') ? ' <span class="sb-bad">●</span>' : ''}</button>`; }).join('');
}
function postedCount() { return state.pendingDeployItems.length + state.pendingOps.length + state.pendingClients.length; }
function storeCounts() {
  return {
    posted: postedCount(),                                                   // Send to register would send these
    deployOnly: state.pendingBatchPlus.length + (state.pendingPosSetupDeploy ? 1 : 0), // only Deploy all sends these
    localOutbox: state.localOutbox.length,
    laneInbox: state.lane.inbox.length,
    salesWaiting: state.posOutbox.length
  };
}
function changesWaiting() { const c = storeCounts(); return c.posted + c.deployOnly + c.localOutbox + c.laneInbox; }

function makePackage(kind, parts) {
  const file = kind === 'all' ? 'Deploy_POS_chg.sql' : 'Deploy_One_Item.sql';
  return Object.assign({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), kind, file, time: nowTime(), plus: [], ops: [], clients: [] }, parts);
}
function packageLabel(p) {
  if (p.kind === 'all') return 'all changes';
  const bits = [];
  if (p.plus.length) bits.push(`PLU ${p.plus.map(x => x.plu).join(', ')}`);
  if (p.ops.length) bits.push(`cashier ${p.ops.map(x => x.id).join(', ')}`);
  if (p.clients.length) bits.push(`account ${p.clients.map(x => x.id).join(', ')}`);
  return bits.join(' + ') || 'changes';
}

// L-BOSS sends to every lane; each one queues or applies on its own. Returns { '001': 'applied', '002': 'local_outbox', ... }.
function sendToAllLanes(pkg) {
  const out = {};
  LANE_IDS.forEach(id => { out[id] = withLane(id, () => sendToLane(Object.assign(clone(pkg), { id: pkg.id + '-' + id }))); });
  return out;
}
function sendToLane(pkg) {
  if (!laneReachable()) {
    state.localOutbox.push(pkg);
    addMailslot(`Error: 001 ${state.activeLane} (${laneHost().toUpperCase()}) not reachable. File kept in Local Outbox.`);
    state.loLog.unshift({ file: pkg.file, status: 'WAITING (Local Outbox)', dir: 'BOSS -> POS', time: nowTime(), term: '001 ' + state.activeLane });
    emit('deploy_queued', { where: 'local_outbox', label: packageLabel(pkg), kind: pkg.kind });
    return 'local_outbox';
  }
  return deliverToLane(pkg);
}
function deliverToLane(pkg) {
  const term = '001 ' + state.activeLane;
  // A file the register could not load (ticket 5b.5): it reached the lane but nothing changed there. View Log → Log (Lo), view 2.
  if (state.lane.posRunning && state.lane.failNext) {
    const why = state.lane.failNext; state.lane.failNext = null;
    state.loLog.unshift({ file: pkg.file, status: 'FAILED: ' + why, dir: 'BOSS -> POS', time: nowTime(), term });
    addMailslot(`Error: 001 ${state.activeLane} (${laneHost().toUpperCase()}) could not load ${pkg.file}`);
    emit('deploy_failed', { label: packageLabel(pkg), kind: pkg.kind, why });
    return 'failed';
  }
  state.loLog.unshift({ file: pkg.file, status: state.lane.posRunning ? 'OK' : 'SENT (no status yet)', dir: 'BOSS -> POS', time: nowTime(), term });
  if (!state.lane.posRunning) {
    state.lane.inbox.push(pkg);
    addMailslot(`Deploy_POS_chg: ${pkg.file} copied to \\\\${laneHost().toUpperCase()}\\C\\Inbox\\`);
    emit('deploy_queued', { where: 'register_inbox', label: packageLabel(pkg), kind: pkg.kind });
    return 'register_inbox';
  }
  applyPackage(pkg);
  return 'applied';
}
function applyPackage(pkg) {
  const db = state.posDb;
  if (pkg.kind === 'all') {
    db.plus = clone(pkg.allPlus); db.ops = clone(pkg.allOps); db.clients = clone(pkg.allClients);
    if ('cashCompulsory' in pkg) db.cashCompulsoryTender = pkg.cashCompulsory;
    if (pkg.catalogHash) db.catalogHash = pkg.catalogHash;   // IM8: the lane now has this store catalog
  } else {
    const merge = (arr, recs, key) => recs.forEach(r => { const i = arr.findIndex(x => x[key] === r[key]); if (i >= 0) arr[i] = clone(r); else arr.push(clone(r)); });
    merge(db.plus, pkg.plus, 'plu'); merge(db.ops, pkg.ops, 'id'); merge(db.clients, pkg.clients, 'id');
  }
  (pkg.flags || []).forEach(f => { if (f === 'batchBestPriceApplied') state.batchBestPriceApplied = true; else markFlag(f); });
  addMailslot(`${laneName()} applied ${pkg.file} (${packageLabel(pkg)})`);
  emit('deploy_applied', { label: packageLabel(pkg), kind: pkg.kind, plus: pkg.kind === 'all' ? pkg.allPlus.map(p => p.plu) : pkg.plus.map(p => p.plu), ops: pkg.kind === 'all' ? pkg.allOps.map(o => o.id) : pkg.ops.map(o => o.id), compulsory: !!db.cashCompulsoryTender });
}
// Polling reaches the lane again: the Local Outbox goes first (runPollingCycle calls this).
function flushLocalOutbox() {
  if (!laneReachable() || !state.localOutbox.length) return 0;
  const n = state.localOutbox.length;
  while (state.localOutbox.length) deliverToLane(state.localOutbox.shift());
  emit('local_outbox_delivered', { count: n });
  return n;
}
function absorbRegisterInbox() {
  const n = state.lane.inbox.length;
  while (state.lane.inbox.length) applyPackage(state.lane.inbox.shift());
  if (n) emit('register_inbox_absorbed', { count: n });
  return n;
}
window.setPosRunning = function(on) {
  state.lane.posRunning = !!on;
  addMailslot(on ? `L-POS started on ${laneName()}` : `L-POS program closed on ${laneName()}`);
  emit('pos_running', { on: !!on });
  let n = 0; if (on) n = absorbRegisterInbox();
  saveState(); renderLposAll(); refreshStoreViews();
  showToast(on ? (n ? `L-POS started and absorbed ${n} file(s) from its Inbox` : 'L-POS started') : 'Trainer: L-POS program is not running');
  if (typeof trainerOpen === 'function' && trainerOpen()) openTrainerTools();
};
function refreshStoreViews() {
  if (!document.getElementById('view-lboss').classList.contains('hidden')) renderLbossSub();
  renderStoreBar();
}

// ---------- L-BOSS actions that send ----------
// Send to register (Satellite icon): the posted PLU, client and operator records (DG §5.1).
window.deploySingleSatellite = function() {
  if (!postedCount()) {
    posAlert('Send to register', state.pendingBatchPlus.length || state.pendingPosSetupDeploy ? 'No posted PLU, client or operator records. Batches and PosSetup changes go out with <strong>Events/Tasks → Deploy all changes</strong>.' : 'No posted changes waiting.');
    return;
  }
  const pkg = makePackage('one', {
    plus: state.pendingDeployItems.map(id => state.lbossDb.plus.find(p => p.plu === id)).filter(Boolean).map(clone),
    ops: state.pendingOps.map(id => state.lbossDb.ops.find(o => o.id === id)).filter(Boolean).map(clone),
    clients: state.pendingClients.map(id => state.lbossDb.clients.find(c => c.id === id)).filter(Boolean).map(clone)
  });
  state.pendingDeployItems = []; state.pendingOps = []; state.pendingClients = [];
  const where = sendToAllLanes(pkg); saveState(); refreshStoreViews();
  posAlert('Send to register', deployMessage(where, packageLabel(pkg)));
};
// Events/Tasks → Deploy all changes (Deploy_POS_chg): everything, including batches and PosSetup changes (DG §4.1.1, §5.4).
window.deployAllChanges = function() {
  const flags = [];
  if (state.flags.reportBlankAfterLimit && state.demoSalesTotal === 0) flags.push('demoResetDeployed');
  if (state.pendingBatchPlus.length) flags.push('batchBestPriceApplied');
  const pkg = makePackage('all', { allPlus: clone(state.lbossDb.plus), allOps: clone(state.lbossDb.ops), allClients: clone(state.lbossDb.clients), cashCompulsory: state.cashCompulsoryTender, flags, catalogHash: typeof catalogHash === 'function' ? catalogHash() : null });
  state.pendingDeployItems = []; state.pendingOps = []; state.pendingClients = []; state.pendingBatchPlus = []; state.pendingPosSetupDeploy = false;
  addMailslot('@EXEC(SQL=Deploy_POS_chg) started');
  const where = sendToAllLanes(pkg); saveState(); refreshStoreViews();
  emit('deploy_all', { count: pkg.allPlus.length + pkg.allOps.length + pkg.allClients.length, queued: (typeof where === 'string' ? [where] : Object.values(where)).filter(w => w !== 'applied').length });
  posAlert('Deploy all changes', deployMessage(where, 'All changes'));
};
function deployMessage(where, label) {
  const one = (w, id) => w === 'applied' ? `${escHtml(label)} sent to ${laneName(id)} and applied.`
    : w === 'failed' ? `${escHtml(label)} reached ${laneName(id)}, but the register could not load it. Nothing changed there.`
    : w === 'register_inbox' ? `${escHtml(label)} copied to the ${laneName(id)} <strong>Inbox</strong>. The L-POS program is not running there, so the files wait until it starts.`
    : `${laneName(id)} cannot be reached. ${escHtml(label)} will wait in the L-BOSS <strong>Local Outbox</strong> and go out when polling reaches the lane again.`;
  if (typeof where === 'string') return one(where, state.activeLane);
  const ids = Object.keys(where), all = ids.every(id => where[id] === 'applied');
  if (all) return `${escHtml(label)} sent to ${ids.map(laneName).join(' and ')} and applied.`;
  return ids.map(id => `<div style="margin-bottom:4px;">${one(where[id], id)}</div>`).join('') + (ids.some(id => where[id] === 'local_outbox') ? '<span class="u-text-sm">Real: View Log → Status shows files in the Local Outbox.</span>' : '');
}

// ---------- Store bar (TRAINER AID, plan §5.3) ----------
const STORE_BAR_VIEWS = ['lpos', 'lboss', 'tools'];
function renderStoreBar() {
  const bar = document.getElementById('store-bar'); if (!bar) return;
  if (typeof renderStoreShelfChip === 'function') renderStoreShelfChip();   // the store-items shelf follows the lane (IM8)
  const show = STORE_BAR_VIEWS.includes(currentView) && state.storeBarOn !== false;
  bar.classList.toggle('hidden', !show); renderStoreTabs(); renderLaneSwitch();
  // Outside lessons the page header is shown, so the mode, Timeline and ⚙ buttons sit there: the bar stays one row and
  // the register or L-BOSS starts higher up (design fix, 17 Dec). In lessons the header hides and they stay in the bar.
  const top = document.getElementById('store-bar-tools'), inTop = !!top && show && !L;
  if (top) { top.classList.toggle('hidden', !inTop); if (!inTop) top.innerHTML = ''; }
  if (!show) return;
  const c = storeCounts(), up = laneReachable(), run = state.lane.posRunning;
  const laneState = !up ? `<span class="sb-bad">⛔ Not reachable</span>` : !run ? `<span class="sb-warn">⚠ L-POS not running</span>` : `<span class="sb-ok" title="Online">✓</span>`;
  const toLane = c.localOutbox + c.laneInbox;
  const posted = c.posted + c.deployOnly;
  const chip = (txt, cls, title, act) => `<button class="sb-chip ${cls}" title="${escHtml(title)}" onclick="${act}">${txt}</button>`;
  // In lessons the bar shares the width with the lesson rail, so Timeline and Trainer shrink to icons to keep one row.
  const tight = !inTop;
  const tools = `${typeof registerModeToggle === 'function' ? registerModeToggle() : ''}
    <button class="sb-chip" onclick="openStoreTimeline()" title="Timeline: what happened in the store, in plain words" aria-label="Timeline">${tight ? '🕒' : 'Timeline'}</button>
    <button class="sb-chip sb-keep" onclick="openTrainerTools()" title="Trainer switches: network, L-POS program, licence" aria-label="Trainer switches">${tight ? '⚙' : '⚙ Trainer'}</button>`;
  bar.innerHTML = `<span class="trainer-tag sb-keep">Training aid</span>
    ${typeof catalogLoaded === 'function' && catalogLoaded() ? chip(escHtml(catalogChipText(true)), catalogWarnShown() ? 'sb-warn' : '', catalogWarnShown() ? 'The store items are in L-BOSS but not on this lane yet. Send them with Events/Tasks → Deploy all changes.' : L ? 'Lessons always use the demo items so the steps work the same for everyone.' : 'Which items free practice uses. Change it in Settings.', 'openSettings()') : ''}
    <span class="sb-node" title="${laneName()} (register you are at)">▣ ${laneName()} ${laneState}${pos.cashier ? ` · ${tight ? 'Cshr' : 'Cashier'} ${escHtml(pos.cashier.id)}` : ''}</span>
    ${chip(`⇠ ${toLane} change${toLane === 1 ? '' : 's'} waiting`, toLane ? 'warn' : '', 'Changes on their way to the lane. Real: View Log → Status shows the L-BOSS Local Outbox and the register Inbox.', "openStoreStatus()")}
    ${chip(`⇢ ${c.salesWaiting} sale${c.salesWaiting === 1 ? '' : 's'} waiting`, c.salesWaiting ? 'warn' : '', 'Sales still in the register Outbox, not yet collected by polling. Real: View Log → Status → Terminal 001 Outbox.', "openStoreStatus()")}
    ${LANE_IDS.filter(id => id !== state.activeLane).map(id => { const d = laneData(id), st = d.networkDown ? '<span class="sb-bad">⛔ Not reachable</span>' : !d.lane.posRunning ? '<span class="sb-warn">⚠ L-POS not running</span>' : '<span class="sb-ok">✓</span>';
      const w = d.localOutbox.length + d.lane.inbox.length + d.posOutbox.length;
      return `<button class="sb-chip" title="The other register. Click to walk to it." onclick="walkToLane('${id}')">▣ ${laneName(id)} ${st}${w ? ` · ${w} waiting` : ''}</button>`; }).join('')}
    <span class="sb-node" title="L-BOSS back office (901)">▤ L-BOSS ${state.lbossOpen ? '' : '<span class="sb-bad">closed</span>'}</span>
    ${chip(tight ? `${posted} not sent` : `${posted} posted, not sent`, posted ? 'warn' : '', 'Changes saved in L-BOSS but not sent yet. Real: the green Send to register icon, and Events/Tasks → Deploy all changes.', "openStorePending()")}
    ${inTop ? '' : '<span class="sb-spacer"></span>' + tools}`;
  if (inTop) top.innerHTML = tools;
}
// ---------- Program tabs (plan §5.4, switcher layout) ----------
// One program at a time at full size, with tabs to switch, in lessons and tickets that use both L-POS and L-BOSS.
// The tabs are the lesson's screens (ids lesson-screen-*, which lesson steps point at).
const STORE_TAB_LABEL = { staging: ['⇄', 'Staging Lab', 'new PCs'], lpos: ['▣', 'L-POS register', ''], lboss: ['▤', 'L-BOSS back office', 'Server 901'], tools: ['⚙', 'PosSetup & Tools', ''] };
function renderStoreTabs() {
  const el = document.getElementById('store-tabs'); if (!el) return;
  // Only in a lesson or ticket that uses two or more programs; elsewhere the sidebar does the switching.
  const views = L ? (L.lesson.views || []).filter(v => STORE_TAB_LABEL[v]) : [];
  const show = views.length >= 2 && views.includes(currentView);
  el.classList.toggle('hidden', !show); if (!show) return;
  el.innerHTML = views.map(v => { const [ic, name, sub] = STORE_TAB_LABEL[v], on = v === currentView;
    const sb = v === 'lpos' ? laneName() : sub;
    return `<button class="store-tab${on ? ' on' : ''}" role="tab" aria-selected="${on}" id="lesson-screen-${v}" onclick="lessonScreen('${v}')"><span class="st-ic" aria-hidden="true">${ic}</span>${name}${sb ? `<span class="st-sub">${sb}</span>` : ''}</button>`; }).join('');
}

window.openStoreStatus = function() { switchView('lboss'); lbossSub('viewlog'); setViewLogTab('S'); };
window.openStorePending = function() { switchView('lboss'); lbossSub(state.pendingBatchPlus.length || state.pendingPosSetupDeploy ? 'tasks' : 'maint'); };

// ---------- Store timeline + "What just happened" (TRAINER AID, plan §5.5) ----------
const TIMELINE_TYPES = {
  plu_posted: (e) => ['L-BOSS', `You posted ${e.what} (saved, not sent yet)`, 'Posting saves the change in the back office only. The lane keeps its old copy until you send it.', ['lboss', 'maint']],
  deploy_queued: (e) => e.where === 'local_outbox'
    ? ['LINK', `${laneName(e.lane)} not reachable: ${e.label} waiting in the L-BOSS Local Outbox`, 'L-BOSS keeps files for a lane it cannot reach and sends them when polling reaches it again.', ['lboss', 'viewlog', 'S']]
    : ['LANE', `${e.label} copied to the ${laneName(e.lane)} Inbox; L-POS not running, so not applied yet`, 'The register PC got the files, but only the running L-POS program reads its Inbox.', ['lboss', 'viewlog', 'S']],
  deploy_applied: (e) => ['LANE', `${laneName(e.lane)} applied ${e.label}`, 'The lane now uses the new data for the next item rung.', ['lpos']],
  local_outbox_delivered: (e) => ['LINK', `${laneName(e.lane)} reachable again: ${e.count} file(s) delivered from the Local Outbox`, 'Polling reached the lane, so the waiting files went out.', ['lboss', 'polling']],
  register_inbox_absorbed: (e) => ['LANE', `L-POS started and read ${e.count} file(s) from its Inbox`, 'Starting L-POS makes it absorb everything waiting in its Inbox.', ['lpos']],
  sale_complete: (e) => e.training ? null : ['LANE', `Sale #${e.inv} ${fmtMoney(e.total)} → lane journal + register Outbox`, 'Every sale is written on the lane first, then collected by polling.', ['lpos']],
  poll_collected: (e) => ['L-BOSS', `Polling collected ${e.count} sale(s) → Journal and reports updated`, 'The back office only sees a sale after polling copies it from the register Outbox.', ['lboss', 'ej']],
  network: (e) => ['LINK', e.up ? `Network to ${laneName(e.lane)} restored` : `Network to ${laneName(e.lane)} lost`, e.up ? 'Waiting files move at the next polling cycle (or Communicate Now).' : 'The lane keeps selling from its own database. Sales and changes wait on each side.', ['lboss', 'viewlog', 'S']],
  pos_running: (e) => ['LANE', e.on ? `L-POS program started on ${laneName(e.lane)}` : `L-POS program closed on ${laneName(e.lane)}`, e.on ? 'It reads its Inbox when it starts.' : 'Files sent now wait in the register Inbox.', ['lpos']],
  price_modify: (e) => ['LANE', e.master ? `[Price modify] PLU ${e.plu} → ${fmtMoney(e.price)}, also sent to the back office` : `[Price modify] PLU ${e.plu} → ${fmtMoney(e.price)} for this entry only`, e.master ? 'This button is set to update the back office; L-BOSS then deploys the price to all lanes.' : 'A local override: the back office price does not change.', ['lpos']]
};
function timelineRows() {
  return eventLog.map(e => { const f = TIMELINE_TYPES[e.type]; const r = f && f(e); return r ? { t: e.t, src: r[0], text: r[1], why: r[2], show: r[3] } : null; }).filter(Boolean).slice(-40).reverse();
}
window.openStoreTimeline = function() {
  const rows = timelineRows();
  const body = rows.length ? rows.map((r, i) => `<div class="tl-row"><span class="tl-time">${new Date(r.t).toLocaleTimeString()}</span><span class="tl-src tl-${r.src.toLowerCase().replace('-', '')}">${r.src}</span><span class="tl-text">${escHtml(r.text)}
      <details class="tl-why"><summary>Why?</summary>${escHtml(r.why)}</details></span><button class="lv-btn lv-btn-sm" onclick="timelineShow(${i})">Show</button></div>`).join('')
    : '<p style="color:var(--muted);">Nothing has happened in the store yet. Ring a sale or post a change in L-BOSS.</p>';
  openModal('Store timeline', `<div class="trainer-note u-mb10"><span class="trainer-tag">Training aid</span><span>A real store has no single timeline. Technicians piece this together from <strong>View Log</strong> (U/S/N/Ck/Lo), the <strong>Polling</strong> viewer and <strong>View Internal Process</strong>. [Show] opens the real screen.</span></div><div class="tl-list">${body}</div>`);
  window._tlRows = rows;
};
window.timelineShow = function(i) {
  const r = (window._tlRows || [])[i]; if (!r) return; closeModal();
  const [v, sub, tab] = r.show; switchView(v); if (v === 'lboss' && sub) { lbossSub(sub); if (tab) setViewLogTab(tab); }
};

// Periodic polling while the store is idle (plan §5.1: "needs to be visible"). Sales are also polled ~0.35 s after each sale.
setInterval(() => { if (state.autoPoll && !state.pollingStopped && LANE_IDS.some(id => { const d = laneData(id); return d && !d.networkDown && (d.posOutbox.length || d.localOutbox.length); })) runPollingCycle(false); }, 15000);

// ---------- Ticket scenarios: put the store into a known broken state ----------
// The lane journal keeps only sales L-BOSS has posted or that still wait in the register Outbox.
function alignLaneJournal(lane) {
  const keep = new Set(state.ejLog.map(r => r.inv).concat(lane.posOutbox.map(r => r.inv)));
  lane.laneJournal = lane.laneJournal.filter(r => keep.has(r.inv));
}
function resetStoreQueues() {
  resetOtherLanes();
  state.posOutbox = []; state.localOutbox = []; state.lane.inbox = []; state.lane.posRunning = true; state.lane.failNext = null;
  alignLaneJournal(state);   // sales thrown away with the Outbox leave the journal too, so Ck starts at $0.00
  state.pendingDeployItems = []; state.pendingOps = []; state.pendingClients = []; state.pendingBatchPlus = []; state.pendingPosSetupDeploy = false;
  state.urgentMsgs = []; state.demoMode = false; state.demoSalesTotal = 0;
}
// Module 3 lessons edit the item file, so each attempt starts from known demo data: office and lane agree,
// lesson-made records are gone, and only the starting flyer batch is left on PLU 1.
function lessonResetItems(opts) {
  opts = opts || {};
  const base = createInitialState().lbossDb;
  const both = [state.lbossDb, state.posDb, ...Object.values(state.parkedLanes).map(l => l.posDb)];
  (opts.plus || []).forEach(id => {
    const orig = base.plus.find(p => p.plu === id); if (!orig) return;
    both.forEach(db => { const i = db.plus.findIndex(p => p.plu === id); if (i >= 0) db.plus[i] = clone(orig); else db.plus.push(clone(orig)); });
  });
  (opts.removePlus || []).forEach(id => both.forEach(db => { db.plus = db.plus.filter(p => p.plu !== id); }));
  (opts.removeOps || []).forEach(id => both.forEach(db => { db.ops = db.ops.filter(o => o.id !== id); }));
  if (opts.batches) state.lbossDb.batches = clone(base.batches);
  currentLbossSub = 'maint'; currentMaintTab = opts.tab || 'plu';
}
// Sales the lane wrote to its Outbox before the learner arrived (made-up demo items only).
function seedLaneSales(n, offline) {
  const picks = [['1', 2], ['10', 1], ['4', 1], ['5', 3]];
  for (let k = 0; k < n; k++) {
    const [plu, qty] = picks[k % picks.length], it = findPlu(plu); if (!it) continue;
    const inv = state.invoiceNum++, total = +(it.price * qty).toFixed(2);
    const text = `===== LOGIVISION L-POS RECEIPT =====\nStore: 001  Term: ${state.activeLane}  Inv#: ${inv}\n${it.desc.padEnd(28, ' ').slice(0, 28)} ${fmtMoney(total).padStart(8, ' ')}\nTOTAL ${fmtMoney(total)}`;
    const rec = { offline: !!offline, inv, date: new Date().toISOString().slice(0, 10), cashier: 'Owner', total, tax: 0, items: [{ type: 'item', plu, desc: it.desc, qty, total }], receiptText: text, reversed: false };
    state.posOutbox.push(rec); state.laneJournal.unshift(clone(rec));
  }
}

// ---------- Packet animation (TRAINER AID, plan §5.3 / §5.5, P2.7) ----------
// A small dot on the Store bar travels between L-BOSS and the lane when a file moves: changes going out
// (Deploy, Send to register, Local Outbox delivered) and sales coming in (polling). A file that has to wait in the
// Local Outbox leaves L-BOSS and stops. Real equivalent: the Polling viewer and View Log → Log (Lo).
// Off with prefers-reduced-motion and whenever the Store bar is hidden (it fades out in checks and tickets).
function storeBarNodeFor(lane) {
  const bar = document.getElementById('store-bar'); if (!bar || bar.classList.contains('hidden') || !bar.offsetParent) return null;
  const nodes = bar.querySelectorAll('.sb-node'); if (nodes.length < 2) return null;
  const laneEl = lane && lane !== state.activeLane ? bar.querySelector(`.sb-chip[onclick="walkToLane('${lane}')"]`) : nodes[0];
  return { bar, lane: laneEl || nodes[0], boss: nodes[nodes.length - 1] };
}
function animatePacket(dir, lane, stopHalfway) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setTimeout(() => {
    const n = storeBarNodeFor(lane); if (!n) return;
    const a = (dir === 'out' ? n.boss : n.lane).getBoundingClientRect(), b = (dir === 'out' ? n.lane : n.boss).getBoundingClientRect();
    const y = a.top + a.height / 2 - 5, x0 = a.left + a.width / 2 - 5, x1 = b.left + b.width / 2 - 5, xEnd = stopHalfway ? x0 + (x1 - x0) * 0.35 : x1;
    const dot = document.createElement('span');
    dot.className = 'sb-packet' + (dir === 'in' ? ' sb-packet-in' : '') + (stopHalfway ? ' sb-packet-wait' : '');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.left = x0 + 'px'; dot.style.top = y + 'px';
    document.body.appendChild(dot);
    const anim = dot.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${xEnd - x0}px)`, opacity: 1, offset: 0.85 }, { transform: `translateX(${xEnd - x0}px)`, opacity: 0 }],
      { duration: stopHalfway ? 1100 : 900, easing: 'ease-in-out' });
    anim.onfinish = () => dot.remove();
  }, 30);
}
onEvent(e => {
  if (e.type === 'deploy_applied' || e.type === 'local_outbox_delivered') animatePacket('out', e.lane);
  else if (e.type === 'deploy_queued') animatePacket('out', e.lane, e.where === 'local_outbox');
  else if (e.type === 'poll_collected') animatePacket('in', e.lane);
});
