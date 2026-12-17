// ================== STAGING LAB & CHECKLIST ==================
const STAGING_GROUPS = [
  { title: 'BOH PC (All Systems)', items: ['Windows Pro verified', 'Offline User: POS / Pass & 3 Sec Questions: Training123', 'Privacy OFF, Cortana Not now, startup cleaned', 'Windows Update complete + outside business hours', 'Disable Guest, UAC Never notify, Sleep Never (monitor 2h), Firewall OFF', 'Computer Name: BackOffice', 'Share data folder Everyone Full + test read/write'] },
  { title: 'Terminals (Logi Posiflex / NCR Veloce)', items: ['Test Windows boot, Windows Update, check all USB ports', 'Logi: POS / Training123, Name: LANE1, LANE2...', 'NCR/Veloce: Uninstall RAL, Aloha/hello -> POS/Training123, TERM1...', 'Workgroup matches BOH (Default or IBERTECH)', 'Run ping BackOffice & load starter/software', 'Aloha only: install RAL (latest version) and test it'] },
  { title: 'Peripherals, TeamViewer, Docs & Packing', items: ['Receipt printer (+ logo), kitchen printer, display, scanners tested', 'TeamViewer on BOH & Terminals + added to TeamViewer Acct', 'Guides on Desktop/My Docs + POS Installer Folder + Cheat Sheet', 'Switch, Router, Patch cables, RJ45->DB9 (Rcpt) & RJ45->DB25 (Kitch)', 'UPS 350VA (Term) / 650VA (BOH), POS Stickers, Paper/Ribbon, Signed Proof', 'Access point (if needed), office printer, monitor(s), keyboard'] }
];
// The lab is a five-step wizard (plan P3.8). Each step checks its own fields before Next; step 5 runs the full test.
const stgVal = id => { const el = document.getElementById(id); return !el ? '' : el.type === 'checkbox' ? el.checked : el.value.trim(); };
function stagingStepErrors(n) {
  const errs = [];
  if (n === 1) {
    if (String(stgVal('stg-boh-name')).toLowerCase() !== 'backoffice') errs.push('BOH Computer Name must be "BackOffice".');
    if (String(stgVal('stg-boh-user')).toUpperCase() !== 'POS') errs.push('Offline Username must be "POS".');
    if (stgVal('stg-boh-pass') !== 'Training123') errs.push('Password must be "Training123" (training value; the real staging password comes from your supervisor).');
    if (!stgVal('stg-fw')) errs.push('Disable Firewall, Guest, UAC & Sleep.');
  } else if (n === 2) {
    if (stgVal('stg-share') !== 'everyone') errs.push('Share must be "Everyone Full Permissions".');
  } else if (n === 3) {
    const tp = stgVal('stg-type'), tn = String(stgVal('stg-term-name')).toUpperCase(), wg = String(stgVal('stg-wg')).toUpperCase();
    if (tp === 'logi' && !/^LANE\d+$/.test(tn)) errs.push('Logi terminals must be LANE1, LANE2...');
    if (tp === 'aloha' && !/^TERM\d+$/.test(tn)) errs.push('NCR/Veloce terminals must be TERM1, TERM2...');
    if (tp === 'aloha' && wg !== 'IBERTECH') errs.push('Aloha workgroup must be IBERTECH.');
  } else if (n === 4) {
    if (stgVal('stg-hw') !== 'ok') errs.push('Verify RJ45-to-DB9 & 650VA/350VA UPS.');
    if (!stgVal('stg-tv')) errs.push('Install TeamViewer & POS Installer Folder.');
  }
  return errs;
}
let stagingAt = 1;
// The capstone starts the lab empty, at step 1.
window.resetStagingLab = function() {
  document.querySelectorAll('#view-staging .stg-step input, #view-staging .stg-step select').forEach(el => { if (el.type === 'checkbox' || el.type === 'radio') el.checked = false; else if (el.tagName === 'SELECT') el.selectedIndex = 0; else el.value = ''; });
  const res = document.getElementById('stg-lab-result'); if (res) res.innerHTML = '';
  stagingAt = 1; renderStagingWizard();
};
function renderStagingWizard() {
  document.querySelectorAll('#view-staging .stg-step').forEach(el => el.classList.toggle('hidden', +el.dataset.step !== stagingAt));
  document.querySelectorAll('#stg-stepper li').forEach(li => {
    const n = +li.dataset.go; li.className = n === stagingAt ? 'current' : n < stagingAt || (n === 5 && state.stagingVerified) ? 'done' : '';
    li.setAttribute('aria-current', n === stagingAt ? 'step' : 'false');
  });
  const back = document.getElementById('stg-back'), next = document.getElementById('stg-next');
  if (back) back.disabled = stagingAt === 1;
  if (next) next.classList.toggle('hidden', stagingAt === 5);
}
window.stagingStep = function(d) {
  if (d > 0) {
    const errs = stagingStepErrors(stagingAt), msg = document.getElementById('stg-msg-' + stagingAt);
    if (errs.length) { if (msg) msg.innerHTML = `<span class="stg-bad">Not yet:</span> ${errs.map(escHtml).join(' ')}`; emit('staging_step', { step: stagingAt, ok: false }); return; }
    if (msg) msg.innerHTML = '';
    emit('staging_step', { step: stagingAt, ok: true });
  }
  stagingAt = Math.min(5, Math.max(1, stagingAt + d)); renderStagingWizard();
  const first = document.querySelector(`#view-staging .stg-step[data-step="${stagingAt}"] input, #view-staging .stg-step[data-step="${stagingAt}"] select, #view-staging .stg-step[data-step="${stagingAt}"] button`);
  if (first) first.focus();
};
window.verifyStagingLab = function() {
  const errs = [1, 2, 3, 4].flatMap(stagingStepErrors);
  const res = document.getElementById('stg-lab-result');
  if (errs.length) res.innerHTML = `<span style="color:var(--err); font-weight:700;">STAGING CHECK FAILED:</span><br/>• ${errs.join('<br/>• ')}`;
  else { state.stagingVerified = true; saveState(); res.innerHTML = `<span style="color:var(--ok); font-weight:700;">Pinging BackOffice [192.168.1.10]: Reply TTL=128 &lt;1ms ✓</span><br/>Read/Write test to \\\\BackOffice\\LBOSS\\Office: PASS ✓`; }
  emit('staging_test', { ok: !errs.length });
  renderStagingWizard();
};
function renderStagingChecklist() {
  renderStagingWizard();
  const grid = document.getElementById('staging-checklist-grid'); grid.innerHTML = ''; let tot = 0, dn = 0;
  STAGING_GROUPS.forEach((g, gi) => {
    const box = document.createElement('div'); box.style.cssText = 'background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:14px;';
    box.innerHTML = `<div style="font-weight:700; font-size:13px; margin-bottom:10px;">${g.title}</div>`;
    g.items.forEach((it, ii) => {
      const k = `${gi}_${ii}`; tot++; if (state.stagingChecks[k]) dn++;
      const lbl = document.createElement('label'); lbl.style.cssText = 'display:flex; gap:8px; align-items:flex-start; margin-bottom:7px; cursor:pointer; font-size:12.5px; color:var(--text-2);';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!state.stagingChecks[k];
      cb.onchange = () => { state.stagingChecks[k] = cb.checked; saveState(); renderStagingChecklist(); };
      const sp = document.createElement('span'); sp.textContent = it; if (cb.checked) { sp.style.textDecoration = 'line-through'; sp.style.opacity = '0.6'; }
      lbl.appendChild(cb); lbl.appendChild(sp); box.appendChild(lbl);
    });
    grid.appendChild(box);
  });
  document.getElementById('chk-progress').textContent = `${dn}/${tot}`;
  document.getElementById('chk-progress-bar').style.width = tot ? Math.round((dn / tot) * 100) + '%' : '0%';
}
window.resetStagingChecks = function() { state.stagingChecks = {}; saveState(); renderStagingChecklist(); };
