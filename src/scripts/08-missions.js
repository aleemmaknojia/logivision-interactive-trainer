// ================== 12 GUIDED PRACTICUM MISSIONS ==================
const MISSIONS = [
  { id: 'm1', title: '1. Sign In & Split-Tender Sale', go: ['lpos', null], desc: 'In L-POS: type 6 -> [Cshr ID #], ring PLU 3 + PLU 1, press [Sub Total], pay $3 [Cash] then [MC Visa].', check: () => state.ejLog.some(e => e.items.filter(x=>x.type==='tender').length >= 2) },
  { id: 'm2', title: '2. Split Price & Hold/Recall', go: ['lpos', null], desc: 'Use 5 [@/for] 3 [@/for] 1.00 [Produce] ($1.67), then press [Hold & Recall] to suspend & recall.', check: () => pos.holdSeq > 1 && pos.receipt.some(r => r.desc.includes('5 @ 3')) },
  { id: 'm3', title: '3. Update Price via Satellite', go: ['lboss', 'maint'], desc: 'In L-BOSS Maintenance > PLU: change PLU 10 price, click Post Changes, then click Satellite Push.', check: () => (state.posDb.plus.find(p=>p.plu==='10')||{}).price !== 7.59 },
  { id: 'm4', title: '4. Hit $100 Demo Limit & Reset', go: ['lboss', 'exec'], desc: 'Ring > $100 total in Demo Mode, then execute Report_Blank.sql in L-BOSS.', check: () => state.demoSalesTotal === 0 && state.mailslotLog.some(l => l.includes('Report_Blank')) },
  { id: 'm5', title: '5. Scanner Rule (A06489057600)', go: ['tools', 'scanner'], desc: 'In PosSetup & Tools > Scanner Table, mark A0 (1-Key) + 6489057600 (2-PLU), then click "Raw A06489057600" in L-POS.', check: () => state.scannerRules[0].keyLen === 2 && state.scannerRules[0].pluLen === 10 && (pos.receipt.some(r => r.plu === '6489057600') || state.ejLog.some(e => e.items.some(i => i.plu === '6489057600'))) },
  { id: 'm6', title: '6. Pos-Setup Compulsory Cash', go: ['tools', 'possetup'], desc: 'In PosSetup & Tools > Pos-Setup, enable Compulsory tender on Cash (101) & click Apply Immediately.', check: () => state.posDb.cashCompulsoryTender === true },
  { id: 'm7', title: '7. Offline Recovery & Polling', go: ['lboss', 'polling'], desc: 'Toggle Network DOWN, ring a sale (watch Outbox & Ck), restore Network & click Communicate Now in Polling.', check: () => state.pollingLog.some(l => l.includes('absorbed')) },
  { id: 'm8', title: '8. Pass Staging Lab Verification', go: ['staging', null], desc: 'In Staging Lab, enter BackOffice / POS / 301Weston / LANE1 and pass the ping & share check.', check: () => state.stagingVerified === true },
  { id: 'm9', title: '9. Overlapping Batch (Best Price)', go: ['lboss', 'batches'], desc: 'In L-BOSS Price Batches, add a promo batch on PLU 1 (e.g. $1.99) and apply Best Price to POS.', check: () => state.batchBestPriceApplied === true },
  { id: 'm10', title: '10. Import CSV & Clear Archive Bit', go: ['lboss', 'impexp'], desc: 'In L-BOSS Import / Export, drop MyPLU.csv into \\Inbox, uncheck Archive Bit, and import PLU 99.', check: () => state.importedOk === true },
  { id: 'm11', title: '11. Drawer Pickup / Loan / Swap', go: ['lpos', null], desc: 'On L-POS Tender Menu, perform a [Pickup], [Loan], [Check Cash], or [Media Swap].', check: () => state.drawerOpsDone === true },
  { id: 'm12', title: '12. Security Rules & Login Test', go: ['lboss', 'config'], desc: 'In L-BOSS Security & Host, edit a Security level and switch login via Login / User.', check: () => state.securityTested === true }
];

window.jumpToMissionTarget = function(viewName, subName) {
  toggleMissionsDrawer(false);
  switchView(viewName);
  if (viewName === 'lboss' && subName) lbossSub(subName);
  if (viewName === 'tools' && subName) toolTab(subName);
};

function renderMissionCard(m) {
  const ok = !!state.missionsDone[m.id];
  const [gv, gs] = m.go;
  const goCall = `jumpToMissionTarget('${gv}', ${gs ? `'${gs}'` : 'null'})`;
  return `<div class="mission-card ${ok ? 'done' : ''}">
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <strong style="font-size:13px; color:${ok ? 'var(--ok)' : 'var(--text)'};">${m.title}</strong>
      <span class="badge ${ok ? 'badge-ok' : 'badge-blue'}">${ok ? 'Done' : 'Pending'}</span>
    </div>
    <div style="font-size:12px; color:var(--text-2);">${m.desc}</div>
    <div style="margin-top:2px;"><button class="lv-btn lv-btn-sm" onclick="${goCall}">Open Screen →</button></div>
  </div>`;
}

function evaluateMissions() {
  let done = 0;
  let nextM = null;
  MISSIONS.forEach(m => {
    if (m.check()) state.missionsDone[m.id] = true;
    if (state.missionsDone[m.id]) done++;
    else if (!nextM) nextM = m;
  });
  const pct = Math.round((done / MISSIONS.length) * 100) + '%';
  document.getElementById('mission-count').textContent = `${done}/${MISSIONS.length}`;
  document.getElementById('nav-mission-badge').textContent = `${done}/${MISSIONS.length}`;
  document.getElementById('mission-progress-txt').textContent = `${done} / ${MISSIONS.length} Completed`;
  document.getElementById('missions-view-badge').textContent = `${done} / ${MISSIONS.length} Done`;
  document.getElementById('home-mission-progress').textContent = `${done} / ${MISSIONS.length} Missions`;
  document.getElementById('home-progress-bar').style.width = pct;
  document.getElementById('next-mission-txt').textContent = nextM ? `Next: ${nextM.title}` : 'All 12 Missions Complete!';

  const html = MISSIONS.map(renderMissionCard).join('');
  document.getElementById('missions-list').innerHTML = html;
  document.getElementById('missions-full-grid').innerHTML = html;
}
