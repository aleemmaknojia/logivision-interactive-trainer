// ================== 12 GUIDED PRACTICUM MISSIONS ==================
const MISSIONS = [
  { id: 'm1', title: '1. Sign In & Split-Tender Sale', go: ['lpos', null], desc: 'In L-POS: type 6 -> [Cshr ID #], ring PLU 3 + PLU 1, press [Sub Total], pay $3 [Cash] then [MC Visa].', check: () => state.ejLog.some(e => e.items.filter(x=>x.type==='tender').length >= 2) },
  { id: 'm2', title: '2. Split Price & Hold/Recall', go: ['lpos', null], desc: 'Use 5 [@/for] 3 [@/for] 1.00 [Produce] ($1.67), then press [Hold & Recall] to suspend & recall.', check: () => pos.holdSeq > 1 && pos.receipt.some(r => r.desc.includes('5 @ 3')) },
  { id: 'm3', title: '3. Update Price via Satellite', go: ['lboss', 'maint'], desc: 'In L-BOSS Maintenance > PLU: change PLU 10 price, click Post Changes, then click Satellite (Send to Register).', check: () => (state.posDb.plus.find(p=>p.plu==='10')||{}).price !== 7.59 },
  { id: 'm4', title: '4. Hit $100 Demo Limit & Reset', go: ['lboss', 'exec'], desc: 'Demo/training installs only. In Trainer tools, switch the licence to Demo. Ring sales past $100 until one is blocked, then run Report_Blank.sql in L-BOSS and Tasks > Deploy all changes.', check: () => !!(state.flags.demoLimitHit && state.flags.reportBlankAfterLimit && state.flags.demoResetDeployed) },
  { id: 'm5', title: '5. Scanner Rule (A06489057600)', go: ['tools', 'scanner'], desc: 'In PosSetup & Tools > Scanner Table, mark A0 (1-Key) + 6489057600 (2-PLU), then click "Raw A06489057600" in L-POS.', check: () => state.scannerRules[0].keyLen === 2 && state.scannerRules[0].pluLen === 10 && (pos.receipt.some(r => r.plu === '6489057600') || state.ejLog.some(e => e.items.some(i => i.plu === '6489057600'))) },
  { id: 'm6', title: '6. Pos-Setup Compulsory Cash', go: ['tools', 'possetup'], desc: 'In PosSetup & Tools > Pos-Setup, enable Compulsory tender on Cash (101) & click Apply Immediately.', check: () => state.posDb.cashCompulsoryTender === true },
  { id: 'm7', title: '7. Offline Recovery & Polling', go: ['lboss', 'polling'], desc: 'In Trainer tools, turn the network DOWN, ring a sale (watch Outbox & Ck), restore the network & click Communicate Now in Polling.', check: () => !!state.flags.offlineSaleRecovered },
  { id: 'm8', title: '8. Pass Staging Lab Verification', go: ['staging', null], desc: 'In Staging Lab, enter BackOffice / POS / Training123 / LANE1 and pass the ping & share check.', check: () => state.stagingVerified === true },
  { id: 'm9', title: '9. Overlapping Batch (Best Price)', go: ['lboss', 'batches'], desc: 'In L-BOSS Price Batches, add a promo batch on PLU 1 (e.g. $1.99), apply Best Price, then send it with Events/Tasks > Deploy all changes.', check: () => state.batchBestPriceApplied === true },
  { id: 'm10', title: '10. Import CSV & Clear Archive Bit', go: ['lboss', 'impexp'], desc: 'In L-BOSS Import / Export, drop MyPLU.csv into \\Inbox, uncheck Archive Bit, and import PLU 99.', check: () => state.importedOk === true },
  { id: 'm11', title: '11. Drawer Pickup / Loan / Swap', go: ['lpos', null], desc: 'On the L-POS Tender Menu, do a [Pickup] or [Loan] with an amount (press the key, type the amount, press [Cash], press the key again), or a [Check Cash] or [Media Swap].', check: () => !!state.flags.drawerOpWithAmount },
  { id: 'm12', title: '12. Security Rules & Login Test', go: ['lboss', 'config'], desc: 'In L-BOSS Security & Host, raise a Security level (e.g. Items Modify to 5), log in as a lower user via Login / User, and confirm you are blocked from changing an item.', check: () => !!(state.flags.securityRuleEdited && state.flags.securityLoginSwitched && state.flags.securityBlockedSeen) }
];

window.jumpToMissionTarget = function(viewName, subName) {
  if (typeof L !== 'undefined' && L) exitLessonMode(true);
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
      <span class="badge ${ok ? 'badge-ok' : 'badge-blue'}">${ok ? '✓ Done' : '○ Pending'}</span>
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
  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  const req = ALL_LESSONS.filter(l => !l.optional), lessonsDone = req.filter(l => lessonDone(l.id)).length;
  setText('nav-mission-badge', `${lessonsDone}/${req.length}`);
  setText('missions-view-badge', `${done} / ${MISSIONS.length} Done`);
  renderHomeContinue();
  const grid = document.getElementById('missions-full-grid'); if (grid) grid.innerHTML = MISSIONS.map(renderMissionCard).join('');
  if (currentView === 'learn' && !document.getElementById('view-learn').classList.contains('hidden')) renderCourseMap();
}
