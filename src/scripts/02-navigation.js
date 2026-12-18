// ================== NAVIGATION ==================
const VIEW_META = {
  catalog: ['Load a store catalog', 'Trainer aid: the file stays on this PC'],
  results: ['Class results', 'Trainer: open the trainees\' results files'],
  home: ['What will you learn today?', ''],
  lpos: ['L-POS Front-End Register', 'ⓘ Simulated from the 2007 manuals; real screens may differ.'],
  lboss: ['L-BOSS Back Office', 'ⓘ Simulated from the 2007 manuals; real screens may differ.'],
  tools: ['PosSetup & Store Utilities', 'ⓘ Simulated from the 2007 manuals; real screens may differ.'],
  staging: ['Staging Lab', 'Set up a back-office PC and a lane, and check them'],
  guide: ['Guide & Reference', 'Glossary, how-to cards, every key and the manual notes'],
  learn: ['Course', 'Modules, lessons and practice challenges'],
  progress: ['Your progress', 'Module checks, your printed report, and notes from the job'],
  tclass: ['Class', 'Who needs a look right now'],
  tlessons: ['Lessons', 'Where the class struggles: plan what to re-teach'],
  taccounts: ['Accounts', 'Add students and trainers, login slips, passwords'],
  tpreview: ['Preview course', 'See what students see: lessons with the answer key, and the store'],
  admin: ['Trainer accounts', 'Setup admin: create and manage trainer accounts']
};

// ---------- Who may open which page ----------
// Students get the course. Trainers get the class (monitoring) and a preview of the course: the simulators open
// only as a preview, with a bar saying nothing is saved. The setup admin gets trainer accounts only.
const STAFF_VIEWS = ['tclass', 'tlessons', 'taccounts', 'tpreview', 'admin', 'results'];
const PREVIEW_VIEWS = ['lpos', 'lboss', 'tools', 'staging', 'catalog'];
function signedRole() { return typeof CLS !== 'undefined' && CLS && !CLS.mustChange ? CLS.role : ''; }
function allowedView(v) {
  const role = signedRole();
  if (role === 'admin') return 'admin';
  if (role === 'trainer') {
    if (v === 'home') return 'tclass';
    if (v === 'learn') return 'tpreview';
    return v === 'admin' ? 'tclass' : v;
  }
  if (role === 'student' && (STAFF_VIEWS.includes(v) || v === 'catalog')) return 'home';
  if ((role === 'trainer') && v === 'progress') return 'tclass';
  return v;
}
function isPreviewing() { return signedRole() === 'trainer' && PREVIEW_VIEWS.includes(currentView); }

document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
  switchView(btn.dataset.view);
  document.getElementById('sidebar').classList.remove('open');
}));

let currentView = 'home';
function switchView(v) {
  if (v === 'missions') v = 'learn';
  v = allowedView(v);
  currentView = v;
  const navAs = isPreviewing() ? 'tpreview' : v === 'results' && signedRole() === 'trainer' ? 'taccounts' : v;
  document.querySelectorAll('[data-view]').forEach(b => { const on = b.dataset.view === navAs; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('.view-section').forEach(s => s.classList.toggle('hidden', s.id !== 'view-' + v));
  const meta = VIEW_META[v] || ['LogiVision Studio', ''];
  document.getElementById('page-title').textContent = meta[0];
  document.getElementById('page-subtitle').textContent = meta[1];
  if (typeof refreshGreeting === 'function') refreshGreeting();
  if (v === 'lboss') renderLbossSub();
  if (v === 'tools') renderToolTab();
  if (v === 'staging') renderStagingChecklist();
  if (v === 'guide') renderGuide();
  if (v === 'learn') { evaluateMissions(); renderCourseMap(); }
  if (v === 'progress' && typeof renderProgressPage === 'function') renderProgressPage();
  if (typeof renderTrainerView === 'function') renderTrainerView(v);
  if (typeof emit === 'function') emit('view', { name: v });
  if (typeof renderStoreBar === 'function') renderStoreBar();
}
window.switchView = switchView;

// The missions drawer became the Course page (practice challenges are listed there).
function toggleMissionsDrawer(forceOpen) { if (forceOpen !== false) switchView('learn'); }
window.toggleMissionsDrawer = toggleMissionsDrawer;

window.setPosBottomTab = function(tab) {
  document.getElementById('pos-panel-receipt').classList.toggle('hidden', tab !== 'receipt');
  document.getElementById('pos-panel-outbox').classList.toggle('hidden', tab !== 'outbox');
  document.getElementById('pos-tab-btn-receipt').classList.toggle('active', tab === 'receipt');
  document.getElementById('pos-tab-btn-outbox').classList.toggle('active', tab === 'outbox');
};

window.openPosShortcutsModal = function() {
  openModal('L-POS Keyboard Shortcuts', `
    <table class="lv-table">
      <tr><th>Key</th><th>Function</th></tr>
      <tr><td><code>Ctrl + F1</code></td><td>Cashier Sign On / Off</td></tr>
      <tr><td><code>Enter</code></td><td>PLU Lookup / Enter Item</td></tr>
      <tr><td><code>F10</code></td><td>@/for (Quantity / Split Price)</td></tr>
      <tr><td><code>F1</code></td><td>Cash Tender</td></tr>
      <tr><td><code>F2</code></td><td>Hold &amp; Recall Sale</td></tr>
      <tr><td><code>F8</code> / <code>Ctrl + F8</code></td><td>Void Selected Line / Void Entire Sale</td></tr>
      <tr><td><code>\`</code></td><td>Subtotal (Open Tender Menu)</td></tr>
      <tr><td><code>Esc</code></td><td>Clear Entry / Cancel Prompt</td></tr>
    </table>
  `);
};

document.getElementById('btn-mobile-nav').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
// ---------- Trainer tools: fault switches that stand in for real causes ----------
window.toggleDemoKey = function() { state.demoMode = !state.demoMode; addMailslot('Mailslot received: Key info'); addMailslot(state.demoMode ? 'Demo mode: sales totals limited to $100.00' : 'Hardware key found'); saveState(); showToast(state.demoMode ? 'Licence: Demo ($100 limit)' : 'Licence: Sentinel hardware key'); if (trainerOpen()) openTrainerTools(); };
let autoPollHoldUntil = 0;
function trainerOpen() { return !document.getElementById('sim-modal').classList.contains('hidden') && document.getElementById('modal-title').textContent === 'Trainer tools'; }
window.openTrainerTools = function() {
  const row = (label, real, status, btn) => `<div class="trainer-row"><div><div style="font-weight:700;">${label}: <span>${status}</span></div><div class="u-muted-sm">Real cause: ${real}</div></div>${btn}</div>`;
  openModal('Trainer tools', `<div class="trainer-note u-mb10"><span class="trainer-tag">Training aid</span> <span>These switches do not exist in LogiVision. They create the problems you will meet at real stores, so you can practise fixing them.${typeof signedRole === 'function' && signedRole() === 'trainer' ? ' <strong>They change only your own preview store, never the students\'.</strong> Open L-POS or L-BOSS from Preview course to see the effect.' : ''}</span></div>
    ${LANE_IDS.map(id => { const d = laneData(id); return row(`Network: ${laneName(id)} to back office`, 'cable or switch unplugged, back-office PC off', d.networkDown ? '⛔ DOWN' : '✓ Up', `<button class="lv-btn lv-btn-sm" onclick="toggleNetwork('${id}')">${d.networkDown ? 'Restore network' : 'Take network down'}</button>`); }).join('')}
    ${row(`L-POS program on ${laneName()} (the register you are at)`, 'program closed or crashed, PC restarted without starting L-POS', state.lane.posRunning ? '✓ Running' : '⛔ Not running', `<button class="lv-btn lv-btn-sm" onclick="setPosRunning(${!state.lane.posRunning})">${state.lane.posRunning ? 'Close L-POS' : 'Start L-POS'}</button>`)}
    ${row('Licence', 'demo/training install vs. hardware key (KeyRdr)', state.demoMode ? `⚠ Demo (${fmtMoney(state.demoSalesTotal)} / $100)` : '✓ Normal (hardware key)', `<button class="lv-btn lv-btn-sm" onclick="toggleDemoKey()">${state.demoMode ? 'Use Sentinel key' : 'Use demo licence'}</button>`)}
    ${row('L-BOSS program', 'closed for FileMaint, or crashed', state.lbossOpen ? '✓ Running' : '⛔ Closed', `<button class="lv-btn lv-btn-sm" onclick="toggleLbossOpen(); openTrainerTools()">${state.lbossOpen ? 'Close L-BOSS' : 'Re-launch L-BOSS'}</button>`)}
    ${row('Store catalog', 'not a fault: the trainer loads a store\'s item list so practice uses familiar products', typeof catalogLoaded === 'function' && catalogLoaded() ? escHtml(`${CAT.rows.length.toLocaleString()} items, loaded ${CAT.meta.loadedAt || ''}`) + (catalogWarnShown() ? ' <span class="sb-warn">⚠ not on this lane yet</span>' : '') : 'Demo store only', L ? '<span class="u-muted-sm">Finish or leave the lesson first</span>' : '<span class="lv-row"><button class="lv-btn lv-btn-sm" onclick="openCatalogWizard()">Load a store catalog…</button>' + (typeof catalogLoaded === 'function' && catalogLoaded() ? '<button class="lv-btn lv-btn-sm" onclick="openLbossExport()">Make L-BOSS import file…</button>' : '') + '</span>')}
    ${row('Bad import file', 'a file with a broken line was dropped in the Inbox; L-BOSS moved it to Unprocessed', state.unprocessed.length ? `⚠ ${state.unprocessed.length} unprocessed` : '✓ Normal (none)', `<span class="lv-row"><button class="lv-btn lv-btn-sm" onclick="injectFault(); openTrainerTools()">Put one in the Inbox</button>${state.unprocessed.length ? '<button class="lv-btn lv-btn-sm" onclick="state.unprocessed = []; saveState(); renderLbossSub(); openTrainerTools()">Clear</button>' : ''}</span>`)}
    ${row('Polling', 'someone used Quit polling in the Polling viewer', state.pollingStopped ? '⛔ Stopped' : '✓ Running', `<button class="lv-btn lv-btn-sm" onclick="togglePolling(); openTrainerTools()">${state.pollingStopped ? 'Start polling' : 'Quit polling'}</button>`)}`);
};
window.toggleNetwork = function(id) {
  id = id || state.activeLane;
  const down = withLane(id, () => {
    state.networkDown = !state.networkDown;
    if (!state.networkDown && (state.posOutbox.length || state.localOutbox.length)) autoPollHoldUntil = Date.now() + 20000;
    addMailslot(state.networkDown ? `Error: 001 ${state.activeLane} (${laneHost().toUpperCase()}) not responding` : `Mailslot received: ${state.activeLane}00111ACT,${laneHost().toUpperCase()}:`);
    emit('network', { up: !state.networkDown });
    return state.networkDown;
  });
  saveState(); renderLposAll();
  if (!document.getElementById('view-lboss').classList.contains('hidden')) renderLbossSub();
  renderStoreBar();
  const d = laneData(id);
  showToast(down ? `Trainer: network to ${laneName(id)} is down` : (d.posOutbox.length || d.localOutbox.length ? 'Network restored. Files move at the next polling cycle (or Communicate Now).' : 'Network restored'));
  if (trainerOpen()) openTrainerTools();
};

// ---------- Settings: learner, province, theme, resets ----------
function applyTheme() {
  const l = state.learner || {};
  document.body.classList.toggle('light-theme', l.theme === 'light');
  // Text size: zooms the app's own panels only (see 18-layout.css); the simulator screens keep their real size.
  ['large', 'larger'].forEach(t => document.body.classList.toggle('text-' + t, l.textSize === t));
}
function textSizeField(l) {
  const opt = (v, label) => `<option value="${v}" ${(l.textSize || 'normal') === v ? 'selected' : ''}>${label}</option>`;
  return `<label class="field-label">Text size (lessons, menus and dialogs; not the L-POS and L-BOSS screens)<select id="set-text" class="lv-select">${opt('normal', 'Normal')}${opt('large', 'Large')}${opt('larger', 'Larger')}</select></label>`;
}
window.openSettings = function() {
  const l = state.learner || {};
  if (signedRole() === 'trainer' || signedRole() === 'admin') return openStaffSettings();
  const opts = Object.entries(TAX_PRESETS).map(([k, p]) => `<option value="${k}" ${state.taxProvince === k ? 'selected' : ''}>${p.label}: ${p.t1.name} ${(p.t1.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%${p.t2.rate ? ` + ${p.t2.name} ${(p.t2.rate * 100).toFixed(3).replace(/\.?0+$/, '')}%` : ''}</option>`).join('');
  // Design review F21: your settings first, store and help actions in their own groups, Save and Cancel last.
  openModal('Settings', `<div class="lv-stack-lg">
    <label class="field-label">Your name (for your printed report)<input id="set-name" class="lv-input" value="${escHtml(l.name || (typeof CLS !== 'undefined' && CLS && CLS.name) || '')}"/></label>
    ${trackField(l.track)}
    <label class="field-label">Store province (sets Tax 1 / Tax 2)<select id="set-prov" class="lv-select">${opts}</select></label>
    <label class="field-label">Theme<select id="set-theme" class="lv-select"><option value="dark" ${l.theme !== 'light' ? 'selected' : ''}>Dark</option><option value="light" ${l.theme === 'light' ? 'selected' : ''}>Light</option></select></label>
    ${textSizeField(l)}
    ${typeof catalogSettingsHtml === 'function' ? catalogSettingsHtml() : ''}
    <section class="set-group" aria-labelledby="set-h-store">
      <h3 class="set-h" id="set-h-store">Store and progress</h3>
      <div class="lv-toolbar"><button class="lv-btn" onclick="confirmResetStore()">Reset store</button><span class="u-muted-sm">Puts the store back to normal. Your progress is kept.</span></div>
      <div class="trainer-only lv-toolbar"><button class="lv-btn lv-btn-danger" onclick="confirmResetEverything(1)">Reset everything</button><span class="u-muted-sm">Also deletes your name and course progress.</span></div>
    </section>
    <section class="set-group" aria-labelledby="set-h-help">
      <h3 class="set-h" id="set-h-help">Help</h3>
      <div class="lv-toolbar"><button class="lv-btn lv-btn-sm" onclick="closeModal(); startGuidedTour(0)">Replay orientation</button><button class="lv-btn lv-btn-sm" onclick="openAbout()">About this trainer</button></div>
    </section>
    <div class="lv-actions set-save"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="saveSettings()">Save</button></div>
  </div>`);
};
// Course track (Welcome and Settings). "Stretch" is explained where it is chosen (design review F23).
function trackField(track) {
  const t = track === 'core+support' ? 'core+support' : 'core';
  return `<label class="field-label">Course track<select id="set-track" class="lv-select">
      <option value="core" ${t === 'core' ? 'selected' : ''}>Core: register, back office, staging and basic troubleshooting</option>
      <option value="core+support" ${t === 'core+support' ? 'selected' : ''}>Core + support stretch: also the optional modules on store communication and logs</option>
    </select><span class="u-muted-sm">Not sure? Choose Core. Your trainer will tell you if you should add the stretch modules; you can change this any time.</span></label>`;
}
// Trainers and the admin: display only (the store province matters only in the preview store).
function openStaffSettings() {
  const l = state.learner || {}, trainer = signedRole() === 'trainer';
  const opts = Object.entries(TAX_PRESETS).map(([k, p]) => `<option value="${k}" ${state.taxProvince === k ? 'selected' : ''}>${p.label}</option>`).join('');
  openModal('Settings', `<div class="lv-stack-lg">
    <label class="field-label">Theme<select id="set-theme" class="lv-select"><option value="dark" ${l.theme !== 'light' ? 'selected' : ''}>Dark</option><option value="light" ${l.theme === 'light' ? 'selected' : ''}>Light</option></select></label>
    ${textSizeField(l)}
    ${trainer ? `<label class="field-label">Store province in the preview store (Tax 1 / Tax 2)<select id="set-prov" class="lv-select">${opts}</select></label>` : ''}
    <div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="saveStaffSettings()">Save</button></div></div>`);
}
window.saveStaffSettings = function() {
  state.learner = Object.assign({}, state.learner || {}, { theme: document.getElementById('set-theme').value, textSize: document.getElementById('set-text').value });
  const p = document.getElementById('set-prov'); if (p) state.taxProvince = p.value;
  closeModal(); applyTheme(); saveState(); renderLposAll(); showToast('Settings saved.');
};
window.saveSettings = function() {
  state.learner = Object.assign({}, state.learner || {}, { name: document.getElementById('set-name').value.trim(), track: document.getElementById('set-track').value, theme: document.getElementById('set-theme').value, textSize: document.getElementById('set-text').value });
  state.taxProvince = document.getElementById('set-prov').value;
  closeModal(); applyTheme(); saveState(); renderLposAll(); showToast(`Settings saved. Taxes: ${taxProfile().label}.`);
};
function resetStoreData() {
  const keep = { learner: state.learner, learning: state.learning, missionsDone: state.missionsDone, tourDone: state.tourDone, taxProvince: state.taxProvince, flags: state.flags, catalogOn: state.catalogOn, catalogRef: state.catalogRef, classOwner: state.classOwner, registerModes: state.registerModes, classDirty: state.classDirty, classPending: state.classPending };
  state = createInitialState(); Object.assign(state, keep);
  pos.receipt = []; pos.buffer = ''; pos.cashier = null; pos.customer = null; pos.heldSales = []; pos.holdSeq = 1; pos.drawerMode = null; pos.mode = null; pos.screen = 'main';
  saveState(); renderPosButtons(); renderLposAll(); renderLbossSub(); renderToolTab(); renderStagingChecklist();
}
window.confirmResetStore = function() {
  openModal('Reset store?', `<p class="u-mt0">The register, back office and tools go back to their starting data. Your name and course progress are kept. A loaded store catalog stays loaded.</p><div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="closeModal(); resetStoreData(); showToast('Store reset. Your progress is kept.');">Reset store</button></div>`);
};
window.confirmResetEverything = function(step) {
  if (step === 1) { openModal('Reset everything?', `<p class="u-mt0">This deletes your name and <strong>all course progress</strong>, and resets the store.</p><div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-danger" onclick="confirmResetEverything(2)">Continue</button></div>`); return; }
  openModal('Are you sure?', `<p class="u-mt0">Your progress cannot be recovered after this.</p><div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Keep my progress</button><button class="lv-btn lv-btn-danger" onclick="closeModal(); state = createInitialState(); resetStoreData(); applyTheme(); showWelcome();">Delete everything</button></div>`);
};
window.openAbout = function() {
  openModal('About LogiVision Training Studio', `
    <div class="lv-stack">
      <div style="display:flex; align-items:center; gap:12px;">
        <div class="brand-logo" style="width:42px;height:42px;">LV</div>
        <div>
          <div style="font-size:16px; font-weight:800;">LogiVision Training Studio</div>
          <div class="u-muted-sm">Practicum Training Edition (2026)</div>
        </div>
      </div>
      <div style="background:var(--surface-2); border:1px solid var(--border); padding:12px; border-radius:8px; font-size:13px;">
        <div><strong>Author:</strong> Aleem Maknojia</div>
        <div class="u-mt4"><strong>Documentation Covered:</strong> L-BOSS &amp; L-POS Programmer's Guide, L-POS &amp; L-BOSS Demo Guide, and POS SYSTEMS General Staging Procedure.</div>
      </div>
      <div class="u-muted-sm">Designed to help new practicum students learn L-POS, L-BOSS, PosSetup, troubleshooting, and store staging interactively.</div>
    </div>
  `);
};

function refreshGlobalChrome() {
  const faults = [];
  if (state.networkDown) faults.push('Network DOWN');
  if (state.demoMode) faults.push(state.demoSalesTotal >= 100 ? 'Demo limit hit' : `Demo ${fmtMoney(state.demoSalesTotal)}/$100`);
  if (!state.lbossOpen) faults.push('L-BOSS closed');
  if (!state.lane.posRunning) faults.push('L-POS not running');
  const trainerTxt = document.getElementById('txt-trainer');
  if (trainerTxt) trainerTxt.textContent = faults.length ? '⚠ ' + faults.join(' · ') : 'Store normal';
  document.getElementById('lpos-serial').textContent = state.demoMode ? 'demo' : '405614';
  document.getElementById('lpos-inv').textContent = state.invoiceNum;
  const reg = document.getElementById('lpos-reg'); if (reg) reg.textContent = `Reg: 001-${state.activeLane}`;
  document.getElementById('lpos-cashier').textContent = pos.cashier ? `${pos.cashier.name} (${pos.cashier.id})` : 'NOT SIGNED IN';
  document.getElementById('pos-outbox-info').textContent = state.posOutbox.length ? `${state.posOutbox.length} uncollected SIL file(s) waiting in Register ${state.activeLane} Outbox!` : 'Outbox empty (0 pending SIL files).';
  document.getElementById('pos-drawer-summary').textContent = `Cash: ${fmtMoney(state.drawerTotals.Cash)}  •  Check: ${fmtMoney(state.drawerTotals.Check)}  •  Card: ${fmtMoney(state.drawerTotals['MC/Visa'])}  •  Pickups: ${fmtMoney(state.drawerTotals.Pickups)}  •  Loans: ${fmtMoney(state.drawerTotals.Loans)}`;
  const sc = storeCounts();
  document.getElementById('lboss-pending-cnt').textContent = sc.posted + sc.deployOnly;
  const pendingIn = changesWaiting();
  const outCnt = state.posOutbox.length;
  const commsDot = document.getElementById('comms-dot'), commsTxt = document.getElementById('comms-txt');
  if (commsDot && commsTxt) {
    if (state.networkDown || state.pollingStopped) {
      commsDot.className = 'dot dot-err';
      commsTxt.textContent = `${state.networkDown ? 'Offline' : 'Poll Paused'}: Out ${outCnt} • In ${pendingIn}`;
    } else if (outCnt > 0 || pendingIn > 0) {
      commsDot.className = 'dot dot-warn';
      commsTxt.textContent = `Queue: Out ${outCnt} • In ${pendingIn}`;
    } else {
      commsDot.className = 'dot dot-ok';
      commsTxt.textContent = `Live Sync: Out 0 • In 0`;
    }
    const cnt = document.getElementById('comms-count'), n = outCnt + pendingIn;
    if (cnt) { cnt.textContent = n > 9 ? '9+' : String(n); cnt.classList.toggle('hidden', !n); }
    const bell = document.getElementById('comms-pill'); if (bell) bell.title = 'Store sync: ' + commsTxt.textContent;
    if (typeof renderSyncPanel === 'function') renderSyncPanel(true);
  }
  const beepBtn = document.getElementById('btn-scan-beep');
  if (beepBtn) beepBtn.textContent = state.scannerBeep ? 'Beep: ON' : 'Beep: OFF';
  document.getElementById('lboss-user-badge').textContent = `${state.lbossLevel} - ${state.lbossUser}`;
  const openBadge = document.getElementById('lboss-open-state');
  openBadge.textContent = state.lbossOpen ? 'Running' : 'CLOSED';
  openBadge.style.background = state.lbossOpen ? '#16a34a' : '#dc2626';
  openBadge.style.borderColor = state.lbossOpen ? '#bbf7d0' : '#fecaca';
  document.getElementById('warn-urgent').classList.toggle('hidden', state.urgentMsgs.length === 0);
  document.getElementById('warn-unproc').classList.toggle('hidden', state.unprocessed.length === 0);
  renderStoreBar();
  if (typeof renderStoreShelfChip === 'function') renderStoreShelfChip();   // follows the catalog switch and lessons (UX3)
  if (typeof lessonCheckState === 'function') lessonCheckState(); // store-state goals (tickets) tick from L-BOSS too
}
function tickClock() { const d = new Date(); document.getElementById('lpos-date').textContent = 'Date: ' + d.toLocaleDateString(); document.getElementById('lpos-time').textContent = 'Time: ' + d.toLocaleTimeString(); }
setInterval(tickClock, 1000); tickClock();
