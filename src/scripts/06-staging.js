// ================== STAGING LAB & CHECKLIST ==================
const STAGING_GROUPS = [
  { title: 'BOH PC (All Systems)', items: ['Windows Pro verified', 'Offline User: POS / Pass & 3 Sec Questions: Training123', 'Privacy OFF, Cortana Not now, startup cleaned', 'Windows Update complete + outside business hours', 'Disable Guest, UAC Never notify, Sleep Never (monitor 2h), Firewall OFF', 'Computer Name: BackOffice', 'Share data folder Everyone Full + test read/write'] },
  { title: 'Terminals (Logi Posiflex / NCR Veloce)', items: ['Test Windows boot, Windows Update, check all USB ports', 'Logi: POS / Training123, Name: LANE1, LANE2...', 'NCR/Veloce: Uninstall RAL, Aloha/hello -> POS/Training123, TERM1...', 'Workgroup matches BOH (Default or IBERTECH)', 'Run ping BackOffice & load starter/software'] },
  { title: 'Peripherals, TeamViewer, Docs & Packing', items: ['Receipt printer (+ logo), kitchen printer, display, scanners tested', 'TeamViewer on BOH & Terminals + added to TeamViewer Acct', 'Guides on Desktop/My Docs + POS Installer Folder + Cheat Sheet', 'Switch, Router, Patch cables, RJ45->DB9 (Rcpt) & RJ45->DB25 (Kitch)', 'UPS 350VA (Term) / 650VA (BOH), POS Stickers, Paper/Ribbon, Signed Proof'] }
];
window.verifyStagingLab = function() {
  const bn = document.getElementById('stg-boh-name').value.trim(), bu = document.getElementById('stg-boh-user').value.trim(), bp = document.getElementById('stg-boh-pass').value.trim(), sh = document.getElementById('stg-share').value, fw = document.getElementById('stg-fw').checked, tp = document.getElementById('stg-type').value, tn = document.getElementById('stg-term-name').value.trim().toUpperCase(), wg = document.getElementById('stg-wg').value.trim().toUpperCase(), hw = document.getElementById('stg-hw').value, tv = document.getElementById('stg-tv').checked;
  const errs = [];
  if (bn.toLowerCase() !== 'backoffice') errs.push('BOH Computer Name must be "BackOffice".');
  if (bu.toUpperCase() !== 'POS') errs.push('Offline Username must be "POS".');
  if (bp !== 'Training123') errs.push('Password must be "Training123" (training value; the real staging password comes from your supervisor).');
  if (sh !== 'everyone') errs.push('Share must be "Everyone Full Permissions".');
  if (!fw) errs.push('Disable Firewall, Guest, UAC & Sleep.');
  if (tp === 'logi' && !/^LANE\d+$/.test(tn)) errs.push('Logi terminals must be LANE1, LANE2...');
  if (tp === 'aloha' && !/^TERM\d+$/.test(tn)) errs.push('NCR/Veloce terminals must be TERM1, TERM2...');
  if (tp === 'aloha' && wg !== 'IBERTECH') errs.push('Aloha workgroup must be IBERTECH.');
  if (hw !== 'ok') errs.push('Verify RJ45-to-DB9 & 650VA/350VA UPS.');
  if (!tv) errs.push('Install TeamViewer & POS Installer Folder.');
  const res = document.getElementById('stg-lab-result');
  if (errs.length) res.innerHTML = `<span style="color:var(--err); font-weight:700;">STAGING CHECK FAILED:</span><br/>• ${errs.join('<br/>• ')}`;
  else { state.stagingVerified = true; saveState(); res.innerHTML = `<span style="color:var(--ok); font-weight:700;">Pinging BackOffice [192.168.1.10]: Reply TTL=128 &lt;1ms ✓</span><br/>Read/Write test to \\\\BackOffice\\LBOSS\\Office: PASS ✓`; }
};
function renderStagingChecklist() {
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
