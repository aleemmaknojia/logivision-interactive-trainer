// ================== NAVIGATION ==================
const VIEW_META = {
  home: ['Start Here', 'Practicum orientation, architecture overview, and quick launch'],
  lpos: ['L-POS Front-End Register', 'Touchscreen cashier lane 001-001 (Enter 6 -> Cshr ID # to sign in)'],
  lboss: ['L-BOSS Back Office', 'Store server 001-901: PLU prices, batches, reports, inventory & logs'],
  tools: ['PosSetup & Store Utilities', 'Buttons, scanner rules, Paradox FileMaint, FixSIL & KeyRdr'],
  staging: ['POS Staging Lab', 'BackOffice & Lane configuration tester plus complete checklist'],
  guide: ['Complete Reference Guide', 'Everything from all 3 manuals with instant search highlighting'],
  missions: ['12 Practicum Missions', 'Guided hands-on tasks verified automatically against the live simulator']
};

document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
  switchView(btn.dataset.view);
  document.getElementById('sidebar').classList.remove('open');
}));

function switchView(v) {
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  document.querySelectorAll('.view-section').forEach(s => s.classList.toggle('hidden', s.id !== 'view-' + v));
  const meta = VIEW_META[v] || ['LogiVision Studio', ''];
  document.getElementById('page-title').textContent = meta[0];
  document.getElementById('page-subtitle').textContent = meta[1];
  if (v === 'lboss') renderLbossSub();
  if (v === 'tools') renderToolTab();
  if (v === 'staging') renderStagingChecklist();
  if (v === 'guide') renderGuide();
  if (v === 'missions') evaluateMissions();
}
window.switchView = switchView;

function toggleMissionsDrawer(forceOpen) {
  const dr = document.getElementById('missions-drawer');
  const bd = document.getElementById('drawer-backdrop');
  const open = typeof forceOpen === 'boolean' ? forceOpen : !dr.classList.contains('open');
  dr.classList.toggle('open', open);
  bd.classList.toggle('hidden', !open);
}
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
document.getElementById('chip-key').addEventListener('click', () => { state.demoMode = !state.demoMode; addMailslot(state.demoMode ? 'KeyRdr: Switched to DEMO mode ($100 limit)' : 'KeyRdr: Sentinel Hardware Key ACTIVE'); saveState(); showToast(state.demoMode ? 'Switched to Demo Mode ($100 limit)' : 'Sentinel Hardware Key Active'); });
let autoPollHoldUntil = 0;
document.getElementById('chip-net').addEventListener('click', () => {
  state.networkDown = !state.networkDown;
  if (!state.networkDown && state.posOutbox.length > 0) autoPollHoldUntil = Date.now() + 20000;
  addMailslot(state.networkDown ? 'Network LINK LOST to BackOffice' : 'Network LINK RESTORED to BackOffice');
  saveState(); renderLposAll();
  if (!document.getElementById('view-lboss').classList.contains('hidden')) renderLbossSub();
  showToast(state.networkDown ? 'Simulated BOH Network DOWN' : (state.posOutbox.length ? 'BOH Network Restored — Outbox waiting for Polling' : 'BOH Network Restored'));
});
document.getElementById('btn-toggle-missions').addEventListener('click', () => toggleMissionsDrawer());
document.getElementById('btn-theme').addEventListener('click', () => { document.body.classList.toggle('light-theme'); showToast(document.body.classList.contains('light-theme') ? 'Light theme enabled' : 'Dark theme enabled'); });
document.getElementById('btn-about').addEventListener('click', () => {
  openModal('About LogiVision Training Studio', `
    <div style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:flex; align-items:center; gap:12px;">
        <div class="brand-logo" style="width:42px;height:42px;">LV</div>
        <div>
          <div style="font-size:16px; font-weight:800;">LogiVision Training Studio</div>
          <div style="font-size:12px; color:var(--muted);">Practicum Training Edition (2026)</div>
        </div>
      </div>
      <div style="background:var(--surface-2); border:1px solid var(--border); padding:12px; border-radius:8px; font-size:13px;">
        <div><strong>Author:</strong> Aleem Maknojia</div>
        <div style="margin-top:4px;"><strong>Documentation Covered:</strong> L-BOSS &amp; L-POS Programmer's Guide, L-POS &amp; L-BOSS Demo Guide, and POS SYSTEMS General Staging Procedure.</div>
      </div>
      <div style="font-size:12px; color:var(--muted);">Designed to help new practicum students learn L-POS, L-BOSS, PosSetup, troubleshooting, and store staging interactively.</div>
    </div>
  `);
});
document.getElementById('btn-reset-sim').addEventListener('click', () => {
  if (confirm('Reset the entire L-POS & L-BOSS lab back to initial Demo defaults?')) {
    state = createInitialState(); pos.receipt = []; pos.buffer = ''; pos.cashier = null; pos.customer = null; pos.heldSales = []; pos.drawerMode = null;
    saveState(); renderLposAll(); renderLbossSub(); renderToolTab(); renderStagingChecklist();
    showToast('Lab reset to defaults');
  }
});

function refreshGlobalChrome() {
  const keyDot = document.getElementById('dot-key'), keyTxt = document.getElementById('txt-key');
  if (state.demoMode) {
    const hit = state.demoSalesTotal >= 100;
    keyDot.className = 'dot ' + (hit ? 'dot-err' : 'dot-warn');
    keyTxt.textContent = hit ? `LIMIT HIT (${fmtMoney(state.demoSalesTotal)}/$100)` : `Demo: ${fmtMoney(state.demoSalesTotal)} / $100`;
  } else { keyDot.className = 'dot dot-ok'; keyTxt.textContent = 'Sentinel Key Active'; }
  document.getElementById('dot-net').className = 'dot ' + (state.networkDown ? 'dot-err' : 'dot-ok');
  document.getElementById('txt-net').textContent = state.networkDown ? 'Network: DOWN' : 'Network: Online';
  document.getElementById('lpos-serial').textContent = state.demoMode ? 'demo' : '405614';
  document.getElementById('lpos-inv').textContent = state.invoiceNum;
  document.getElementById('lpos-cashier').textContent = pos.cashier ? `${pos.cashier.name} (${pos.cashier.id})` : 'NOT SIGNED IN';
  document.getElementById('pos-outbox-info').textContent = state.posOutbox.length ? `${state.posOutbox.length} uncollected SIL file(s) waiting in Register 001 Outbox!` : 'Outbox empty (0 pending SIL files).';
  document.getElementById('pos-drawer-summary').textContent = `Cash: ${fmtMoney(state.drawerTotals.Cash)}  •  Check: ${fmtMoney(state.drawerTotals.Check)}  •  Card: ${fmtMoney(state.drawerTotals['MC/Visa'])}  •  Pickups: ${fmtMoney(state.drawerTotals.Pickups)}  •  Loans: ${fmtMoney(state.drawerTotals.Loans)}`;
  document.getElementById('lboss-pending-cnt').textContent = state.pendingDeployItems.length + (state.pendingPosSetupDeploy ? 1 : 0);
  const pendingIn = state.pendingDeployItems.length + (state.pendingPosSetupDeploy ? 1 : 0);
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
  }
  const beepBtn = document.getElementById('btn-scan-beep');
  if (beepBtn) beepBtn.textContent = state.scannerBeep ? 'Beep: ON' : 'Beep: OFF';
  document.getElementById('lboss-user-badge').textContent = `${state.lbossLevel} - ${state.lbossUser}`;
  const openBadge = document.getElementById('lboss-open-state');
  openBadge.textContent = state.lbossOpen ? 'Running' : 'CLOSED';
  openBadge.style.background = state.lbossOpen ? '#16a34a' : '#dc2626';
  openBadge.style.borderColor = state.lbossOpen ? '#bbf7d0' : '#fecaca';
  document.getElementById('btn-toggle-lboss-run').textContent = state.lbossOpen ? 'Close L-BOSS (for FileMaint)' : 'Re-Launch L-BOSS';
  document.getElementById('warn-urgent').classList.toggle('hidden', state.urgentMsgs.length === 0);
  document.getElementById('warn-unproc').classList.toggle('hidden', state.unprocessed.length === 0);
}
function tickClock() { const d = new Date(); document.getElementById('lpos-date').textContent = 'Date: ' + d.toLocaleDateString(); document.getElementById('lpos-time').textContent = 'Time: ' + d.toLocaleTimeString(); }
setInterval(tickClock, 1000); tickClock();
