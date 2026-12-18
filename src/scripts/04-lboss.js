// ================== L-BOSS BACK OFFICE ==================
let currentLbossSub = 'maint', currentMaintTab = 'plu', currentViewLogTab = 'S', loViewIdx = 0, vipFrozen = false, vipStopped = false;
function lbossSub(sub) { if (!state.lbossOpen) { posAlert('L-BOSS Closed', 'Re-Launch L-BOSS first.'); return; } currentLbossSub = sub; renderLbossSub(); emit('lboss_screen', { sub }); }
window.lbossSub = lbossSub;
// Closing L-BOSS stops polling; launching it again starts polling again, even after Quit polling (PG §13.4.3).
window.toggleLbossOpen = function() {
  state.lbossOpen = !state.lbossOpen;
  if (state.lbossOpen && state.pollingStopped) { state.pollingStopped = false; state.pollingLog.unshift(`${nowTime()} L-BOSS started: polling started`); emit('polling', { on: true }); }
  emit('lboss_open', { open: state.lbossOpen });
  saveState(); renderLbossSub(); renderStoreBar();
  if (state.lbossOpen && state.autoPoll) setTimeout(() => runPollingCycle(false), 350);
};
// Polling viewer: Quit polling / Start All.
window.togglePolling = function() {
  state.pollingStopped = !state.pollingStopped;
  state.pollingLog.unshift(`${nowTime()} ${state.pollingStopped ? 'Quit polling: polling stopped by the user' : 'Start All: polling started'}`);
  emit('polling', { on: !state.pollingStopped });
  saveState(); renderLbossSub(); renderStoreBar();
};
// PG p.108/p.121: an import with errors raises an Urgent message and the file moves to Unprocessed (Reprocess after fixing).
window.injectFault = function() { state.urgentMsgs.push('Import errors in PRICES.csv (line 4: price field is not a number). File moved to Unprocessed.'); state.unprocessed.push({ name: 'PRICES.csv', reason: 'Line 4: price field is not a number', retryOk: false }); saveState(); renderLbossSub(); showToast('Trainer: a bad import file is now in Unprocessed'); };
window.lbossAction = function(act) { if (act === 'login') openModal('L-BOSS Login / Security Level', `<div style="margin-bottom:10px;">Current: <strong>Level ${state.lbossLevel} - ${state.lbossUser}</strong></div><div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">${[[0,'No User (Locked)'],[2,'Cashier'],[3,'Clerk'],[4,'Assistant Mgr'],[5,'Manager'],[6,'Owner'],[7,'Programmer']].map(([l,n])=>`<button class="lv-btn" style="justify-content:flex-start;" onclick="setLbossLogin(${l},'${n}')">Level ${l}: ${n}</button>`).join('')}</div>`); };
window.setLbossLogin = function(lvl, nm) { state.lbossLevel = lvl; state.lbossUser = nm; state.securityTested = true; markFlag('securityLoginSwitched'); emit('lboss_login', { level: lvl, user: nm }); closeModal(); saveState(); renderLbossSub(); };
window.maintTab = function(t) { currentMaintTab = t; renderLbossSub(); emit('maint_tab', { tab: t }); };
function hasSec(opt, col) { return state.lbossLevel >= ((state.securityRules[opt] || {})[col] || 0); }

function renderLbossSub() {
  document.querySelectorAll('#lboss-nav [data-lboss]').forEach(b => b.classList.toggle('win-btn-active', b.dataset.lboss === currentLbossSub));
  const ws = document.getElementById('lboss-workspace');
  if (!state.lbossOpen) { ws.innerHTML = `<div class="win-inset" style="padding:28px; text-align:center;"><h3 style="margin:0 0 6px;">L-BOSS is CLOSED</h3><p style="margin:0 0 12px;">Tables unlocked for FileMaint (Backup, Re-Index, Restore, Pack).</p><button class="win-btn" onclick="toggleLbossOpen()">Re-Launch L-BOSS</button></div>`; return; }
  if (state.lbossLevel === 0) { ws.innerHTML = `<div class="win-inset" style="padding:28px; text-align:center;"><h3 style="margin:0 0 6px;">Security Level 0: No User (Locked)</h3><p style="margin:0 0 12px;">Scheduled Tasks &amp; Polling still run in the background.</p><button class="win-btn" onclick="lbossAction('login')">Login</button></div>`; return; }
  if (currentLbossSub === 'maint') renderMaint(ws);
  else if (currentLbossSub === 'batches') renderBatches(ws);
  else if (currentLbossSub === 'impexp') renderImpExp(ws);
  else if (currentLbossSub === 'exec') renderExecCmd(ws);
  else if (currentLbossSub === 'tasks') renderTasks(ws);
  else if (currentLbossSub === 'viewlog') renderViewLog(ws);
  else if (currentLbossSub === 'vip') renderVip(ws);
  else if (currentLbossSub === 'polling') renderPolling(ws);
  else if (currentLbossSub === 'ej') renderEJ(ws);
  else if (currentLbossSub === 'report') renderReportSql(ws);
  else if (currentLbossSub === 'entry') renderEntry(ws);
  else if (currentLbossSub === 'formmgr') renderFormMgr(ws);
  else if (currentLbossSub === 'config') renderConfig(ws);
}

function renderMaint(ws) {
  if (!hasSec('Maintenance', 'access')) { ws.innerHTML = `<div class="win-inset" style="padding:20px; color:#b91c1c;"><strong>Access Denied:</strong> Maintenance requires Level ${state.securityRules.Maintenance.access}+ (current: Level ${state.lbossLevel}).</div>`; return; }
  const tabs = `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px;"><button class="win-btn ${currentMaintTab==='plu'?'win-btn-active':''}" onclick="maintTab('plu')" data-maint="plu\">PLU (Items &amp; Price)</button><button class="win-btn ${currentMaintTab==='tests'?'win-btn-active':''}" onclick="maintTab('tests')" data-maint="tests\">PLU File &gt; Tests</button><button class="win-btn ${currentMaintTab==='client'?'win-btn-active':''}" onclick="maintTab('client')" data-maint="client\">Account &gt; Clients</button><button class="win-btn ${currentMaintTab==='ops'?'win-btn-active':''}" onclick="maintTab('ops')" data-maint="ops\">Register &gt; Operators</button><button class="win-btn ${currentMaintTab==='reg'?'win-btn-active':''}" onclick="maintTab('reg')" data-maint="reg\">Register &gt; Terminals &amp; Groups</button><button class="win-btn ${currentMaintTab==='tlzr'?'win-btn-active':''}" onclick="maintTab('tlzr')" data-maint="tlzr\">Totalizers &amp; Functions</button></div>`;
  if (currentMaintTab === 'plu') {
    const satReady = postedCount() > 0;
    ws.innerHTML = tabs + `<div class="win-frame" style="padding:10px;"><div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; margin-bottom:8px;"><strong>PLU Maintenance — Master Catalog, Prices &amp; Live Stock</strong><div style="display:flex; gap:6px; flex-wrap:wrap;"><button class="win-btn" onclick="openNewPluForm()">+ New PLU / Barcode</button><button id="lb-sat" class="win-btn ${satReady ? 'win-btn-sat' : ''}" onclick="deploySingleSatellite()">📡 Satellite (Send to Register) ${satReady ? '(' + postedCount() + ' ready)' : ''}</button></div></div><div style="display:grid; grid-template-columns: 260px 1fr; gap:8px;"><div>${pluListHtml()}</div><div id="plu-edit-pane" style="background:#d4d0c8; padding:10px; border:1px solid #808080;">Click any PLU on the left (e.g. <strong>10 - KODAK FILM</strong>) or click <strong>+ New PLU / Barcode</strong>.</div></div></div>`;
  } else if (currentMaintTab === 'tests') {
    ws.innerHTML = tabs + renderPluTests();
  } else if (currentMaintTab === 'client') {
    ws.innerHTML = tabs + `<div class="win-frame" style="padding:10px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong>Client Maintenance (Clt_tab)</strong><span style="display:flex; gap:6px;"><button id="lb-sat-clt" class="win-btn ${postedCount() ? 'win-btn-sat' : ''}" onclick="deploySingleSatellite()">📡 Send to register${postedCount() ? ' (' + postedCount() + ' ready)' : ''}</button><button class="win-btn" onclick="deployAllChanges()">Deploy all changes</button></span></div><table class="sim-table" style="margin-bottom:8px;"><tr><th>Client #</th><th>Name</th><th>Balance</th><th>Limit</th><th>Contacts</th></tr>${state.lbossDb.clients.map(c => `<tr><td>${c.id}</td><td>${c.name}</td><td>${fmtMoney(c.balance)}</td><td>${fmtMoney(c.limit)}</td><td>${c.contacts.join(', ')}</td></tr>`).join('')}</table><div style="display:flex; flex-wrap:wrap; gap:6px;"><input id="new-clt-id" class="win-input" placeholder="Client # (500)" style="width:110px;"/><input id="new-clt-name" class="win-input" placeholder="Name" style="width:130px;"/><input id="new-clt-lim" class="win-input" placeholder="Limit (300)" style="width:90px;"/><button class="win-btn" onclick="addClientRecord()">+ Add Client &amp; Post</button> </div></div>`;
  } else if (currentMaintTab === 'ops') {
    ws.innerHTML = tabs + `<div class="win-frame" style="padding:10px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong>Operators Maintenance (Clk_tab)</strong><span style="display:flex; gap:6px;"><button id="lb-sat-ops" class="win-btn ${postedCount() ? 'win-btn-sat' : ''}" onclick="deploySingleSatellite()">📡 Send to register${postedCount() ? ' (' + postedCount() + ' ready)' : ''}</button><button class="win-btn" onclick="deployAllChanges()">Deploy all changes</button></span></div><table class="sim-table" style="margin-bottom:8px;"><tr><th>Op #</th><th>Name</th><th>Print Name</th><th>Level</th><th>Target</th></tr>${state.lbossDb.ops.map(o => `<tr><td>${o.id}</td><td>${o.name}</td><td>${o.printName}</td><td>${o.level}</td><td>${o.target}</td></tr>`).join('')}</table><div style="display:flex; flex-wrap:wrap; gap:6px;"><input id="new-op-id" class="win-input" placeholder="Op # (8)" style="width:80px;"/><input id="new-op-name" class="win-input" placeholder="Name" style="width:120px;"/><input id="new-op-pw" class="win-input" placeholder="Password" style="width:90px;"/><input id="new-op-lvl" class="win-input" placeholder="Level (2)" style="width:80px;"/><button class="win-btn" onclick="addOperatorRecord()" id="lb-op-add">+ Add Operator &amp; Post</button> </div></div>`;
  } else if (currentMaintTab === 'reg') {
    ws.innerHTML = tabs + `<div class="win-frame" style="padding:10px;"><strong>Terminals &amp; Target Groups (Interactive Assignment)</strong><div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-top:8px;"><div class="win-inset" style="padding:8px;"><div><strong>Target Groups:</strong></div>${['PAL','RAL','XAL','001','002','901'].map(g => `<div style="padding:3px 0; border-bottom:1px solid #e2e8f0;"><strong>${g}</strong>: [${state.lbossDb.terminals.filter(t => t.groups.includes(g)).map(t => t.term).join(', ') || 'empty'}]</div>`).join('')}</div><div class="win-inset" style="padding:8px;">${state.lbossDb.terminals.map((t, idx) => `<div style="margin-bottom:6px; border-bottom:1px solid #cbd5e1; padding-bottom:4px;"><strong>${t.store}${t.term} ${t.desc}</strong><br/>InBox: <code>${t.inbox || 'N/A'}</code> | OutBox: <code>${t.outbox || 'N/A'}</code><div style="margin-top:3px;">Groups: ${['PAL','RAL','XAL','001','002','901'].map(g => `<label style="margin-right:6px;"><input type="checkbox" ${t.groups.includes(g)?'checked':''} onchange="toggleTermGroup(${idx},'${g}',this.checked)"/>${g}</label>`).join('')}</div></div>`).join('')}</div></div></div>`;
  } else if (currentMaintTab === 'tlzr') {
    ws.innerHTML = tabs + `<div class="win-frame" style="padding:10px;"><strong>Functions (Fct_tab) &harr; Totalizers (Tlz_tab) via Fcz_tab</strong><table class="sim-table" style="margin-top:6px;"><tr><th>Func #</th><th>Name</th><th>D / C</th><th>Linked Totalizer</th><th>Fix</th></tr>${state.lbossDb.functions.map((f, i) => `<tr><td>${f.fct}</td><td>${f.name}</td><td>${f.dc}</td><td style="${f.tlzr?'':'color:#b91c1c; font-weight:700;'}">${f.tlzr || 'UNLINKED!'}</td><td>${f.tlzr ? 'OK' : `<button class="win-btn" onclick="linkTlzr(${i})">Link Tlzr 3099</button>`}</td></tr>`).join('')}</table></div>`;
  }
}
window.toggleTermGroup = function(tIdx, grp, on) { const t = state.lbossDb.terminals[tIdx]; if (on && !t.groups.includes(grp)) t.groups.push(grp); if (!on) t.groups = t.groups.filter(g => g !== grp); saveState(); renderLbossSub(); };
window.linkTlzr = function(idx) { state.lbossDb.functions[idx].tlzr = 3099; saveState(); renderLbossSub(); };
window.openNewPluForm = function(prefillUpc) {
  const cleanUpc = String(prefillUpc || '').trim();
  const suggestedPlu = cleanUpc && /^\d+$/.test(cleanUpc) && cleanUpc.length <= 10 ? cleanUpc : String(100 + state.lbossDb.plus.length);
  const pane = document.getElementById('plu-edit-pane');
  if (!pane) return;
  pane.innerHTML = `<div style="display:flex; flex-direction:column; gap:7px; color:#111;">
    <div style="display:flex; justify-content:space-between; align-items:center;"><strong>Create New Item (Obj_tab + Pos_tab + Price_tab)</strong><span style="background:#0a246a; color:#fff; padding:1px 6px; font-size:11px; font-weight:700;">NEW</span></div>
    <div style="display:grid; grid-template-columns: 1fr 1.5fr; gap:8px;">
      <label>PLU #: <input id="new-plu-id" class="win-input" value="${suggestedPlu}" style="width:100%;"/></label>
      <label>UPC Barcode: <input id="new-plu-upc" class="win-input" value="${cleanUpc || ('000000000' + suggestedPlu)}" style="width:100%; font-family:Consolas,monospace;"/></label>
    </div>
    <label>Description: <input id="new-plu-desc" class="win-input" placeholder="e.g. ARTISAN SOURDOUGH LOAF" style="width:100%;"/></label>
    <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:8px;">
      <label>Base Price (F3): <input id="new-plu-price" class="win-input" value="4.49" style="width:100%;"/></label>
      <label>Cost: <input id="new-plu-cost" class="win-input" value="2.20" style="width:100%;"/></label>
      <label>Initial Stock: <input id="new-plu-stock" class="win-input" value="40" style="width:100%;"/></label>
    </div>
    <label>Aliases (Alias_tab, comma-separated): <input id="new-plu-aliases" class="win-input" placeholder="optional alternate UPCs" style="width:100%;"/></label>
    <div style="display:flex; flex-wrap:wrap; gap:10px; font-size:11.5px;">
      <label><input type="checkbox" id="new-t1" checked/> Tax1 (${taxProfile().t1.name})</label>
      <label><input type="checkbox" id="new-t2" checked/> Tax2 (${taxProfile().t2.name})</label>
      <span style="color:#475569;">Basic groceries: leave both off.</span>
    </div>
    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:2px;">
      <button class="win-btn win-btn-sat" onclick="saveNewPluRecord(true)">📡 Save &amp; Push Live to L-POS</button>
      <button class="win-btn" onclick="saveNewPluRecord(false)">↩ Save &amp; Stage</button>
    </div>
  </div>`;
};
window.saveNewPluRecord = function(pushNow) {
  if (!hasSec('Items', 'modify')) { markFlag('securityBlockedSeen'); emit('sec_blocked', {}); saveState(); posAlert('Access Denied', 'Insufficient security level to add items.'); return; }
  const plu = document.getElementById('new-plu-id').value.trim();
  const upc = document.getElementById('new-plu-upc').value.trim() || plu;
  const desc = (document.getElementById('new-plu-desc').value.trim() || ('NEW ITEM ' + plu)).toUpperCase();
  const price = parseFloat(document.getElementById('new-plu-price').value);
  const cost = parseFloat(document.getElementById('new-plu-cost').value) || 0;
  const stock = parseFloat(document.getElementById('new-plu-stock').value) || 50;
  const aliases = (document.getElementById('new-plu-aliases').value || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!plu || isNaN(price) || price < 0) { posAlert('Invalid Item', 'Enter a valid PLU # and price.'); return; }
  if (state.lbossDb.plus.some(p => p.plu === plu)) { posAlert('Duplicate PLU', `PLU ${plu} already exists.`); return; }
  const item = {
    plu, upc, desc, price: +price.toFixed(2), salePrice: null, cost: +cost.toFixed(2),
    dept: 'Grocery', tax1: document.getElementById('new-t1').checked, tax2: document.getElementById('new-t2').checked,
    fs: false, wic: false,
    disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null,
    mixId: '', promo: '', stock, soldQty: 0, soldAmt: 0, aliases
  };
  state.lbossDb.plus.push(item);
  if (!state.pendingDeployItems.includes(plu)) state.pendingDeployItems.push(plu);
  emit('plu_posted', { plu, what: `new PLU ${plu}`, price: item.price, isNew: true });
  addMailslot(`L-BOSS created PLU ${plu} (${desc}) UPC ${upc}`);
  saveState();
  if (pushNow) deploySingleSatellite();
  else { renderLbossSub(); loadPluEdit(plu); showToast(`Created PLU ${plu}. Send to register (Satellite) to reach the lane.`); }
};
// Maintenance → PLU → File → Tests (IM12, PG p.126–127): the 8 real tests. Each opens a list box;
// double-click an item (or select it and press Enter) to edit it. The two "Show … targets" act on the
// item last opened in PLU maintenance.
const PLU_TESTS = ['PLU at zero price in level 1', 'No sub-department', 'Unreferenced sub-department', 'Unreferenced bottle link', 'Unreferenced tare link', 'PLU price over 100.00', 'Show POS targets', 'Show Price targets'];
let pluTestIdx = null, lastOpenedPlu = null;
function pluTestItems() {   // every item L-BOSS holds: its own records, plus the store catalog when one is in use
  const own = state.lbossDb.plus.filter(p => p.cat !== 1 || (typeof catalogActive === 'function' && catalogActive()));
  const out = own.map(p => ({ plu: p.plu, desc: p.desc, price: p.price, sdp: p.sdp, dept: p.dept }));
  if (typeof catalogActive === 'function' && catalogActive()) {
    const have = new Set(own.map(p => p.plu));
    CAT.rows.forEach(r => { const plu = String(r[0]).replace(/^0+/, '') || String(r[0]); if (!have.has(plu)) out.push({ plu, desc: r[1], price: r[4] / 100, sdp: r[3], cat: true }); });
  }
  return out;
}
function runPluTest(i) {
  const items = pluTestItems(), sdps = typeof catalogActive === 'function' && catalogActive() ? CAT.subDepts : null;
  if (i === 0) return items.filter(p => !(p.price > 0));
  if (i === 1) return items.filter(p => !p.sdp && !p.dept);
  if (i === 2) return sdps ? items.filter(p => p.sdp && !sdps.has(String(p.sdp))) : [];
  if (i === 3 || i === 4) return [];   // the demo and catalog items carry no bottle or tare links, so nothing can be unreferenced
  if (i === 5) return items.filter(p => p.price > 100);
  return [];
}
function renderPluTests() {
  const menu = PLU_TESTS.map((t, i) => `<div class="win-menu-item ${pluTestIdx === i ? 'win-menu-sel' : ''}" role="menuitem" tabindex="0" onclick="openPluTest(${i})" onkeydown="if(event.key==='Enter') openPluTest(${i})">${t}</div>`).join('');
  let box = '<div style="font-size:12px; color:#333;">Choose a test from the File → Tests menu.</div>';
  if (pluTestIdx !== null && pluTestIdx < 6) {
    const hits = runPluTest(pluTestIdx), shown = hits.slice(0, 500);
    box = `<div style="font-weight:700; margin-bottom:4px;">${PLU_TESTS[pluTestIdx]}</div>
      <select id="plu-test-list" size="14" class="win-input" style="width:100%; font-family:Consolas,monospace; font-size:12px;" ondblclick="editFromPluTest()" onkeydown="if(event.key==='Enter') editFromPluTest()">${shown.map(p => `<option value="${escHtml(p.plu)}">${escHtml(p.plu.padEnd(14, ' '))} ${escHtml(String(p.desc || ''))}${pluTestIdx === 0 || pluTestIdx === 5 ? '  ' + fmtMoney(p.price) : ''}${pluTestIdx === 2 ? '  sub-dept ' + escHtml(String(p.sdp)) : ''}</option>`).join('')}</select>
      <div style="font-size:11.5px; margin-top:4px;">${hits.length ? `${hits.length.toLocaleString()} item(s)${hits.length > shown.length ? `, first ${shown.length} shown` : ''}. Double-click an item to edit it.` : 'No items.'}</div>`;
  } else if (pluTestIdx !== null) {
    const p = lastOpenedPlu && state.lbossDb.plus.find(x => x.plu === lastOpenedPlu);
    if (!p) box = `<div style="font-weight:700; margin-bottom:4px;">${PLU_TESTS[pluTestIdx]}</div><div style="font-size:12px;">Open an item in PLU maintenance first. This test acts on the selected item.</div>`;
    else {
      const rows = pluTestIdx === 6
        ? state.lbossDb.terminals.filter(t => t.groups.includes('PAL')).map(t => `${t.store}${t.term} ${t.desc} (group PAL)`)
        : [`Level 1: ${fmtMoney(p.price)}`].concat(state.lbossDb.batches.filter(b => b.plu === p.plu).map(b => `Batch ${b.id} ${b.name}: ${fmtMoney(b.promoPrice)}${b.active ? '' : ' (inactive)'}`));
      box = `<div style="font-weight:700; margin-bottom:4px;">${PLU_TESTS[pluTestIdx]}: ${escHtml(p.plu)} ${escHtml(p.desc)}</div><select size="8" class="win-input" style="width:100%; font-size:12px;">${rows.map(r => `<option>${escHtml(r)}</option>`).join('')}</select>
        <div class="trainer-aid" style="font-size:11px; margin-top:4px; border:1px dashed #475569; padding:3px 6px;" title="Trainer aid">Trainer: the real list shows this item's targets; the lines here are simplified.</div>`;
    }
  }
  return `<div class="win-frame" style="padding:10px;"><div class="win-menubar"><span class="win-menu-top">File</span><span class="win-menu-top win-menu-dim">Edit</span><span class="win-menu-top win-menu-dim">View</span></div>
    <div style="display:grid; grid-template-columns: 250px 1fr; gap:8px; margin-top:4px;"><div class="win-menu" role="menu" aria-label="File, Tests"><div class="win-menu-head">Tests ▸</div>${menu}</div><div class="win-inset" style="padding:8px;">${box}</div></div></div>`;
}
window.openPluTest = function(i) { pluTestIdx = i; const hits = i < 6 ? runPluTest(i).length : null; emit('tests_run', { test: PLU_TESTS[i], hits }); renderLbossSub(); setTimeout(() => { const l = document.getElementById('plu-test-list'); if (l) { l.focus(); if (l.options.length) l.selectedIndex = 0; } }, 0); };
window.editFromPluTest = function() { const l = document.getElementById('plu-test-list'); if (!l || l.selectedIndex < 0) return; const plu = l.value; currentMaintTab = 'plu'; renderLbossSub(); window.loadPluEdit(plu); };
window.loadPluEdit = function(pluId) {
  lastOpenedPlu = String(pluId);
  emit('plu_opened', { plu: String(pluId) });
  const p = state.lbossDb.plus.find(x => x.plu === pluId); if (!p) return;
  const canMod = hasSec('Items', 'modify'); if (!canMod) { markFlag('securityBlockedSeen'); emit('sec_blocked', {}); }
  const margin = p.price > 0 ? (((p.price - p.cost) / p.price) * 100).toFixed(2) : '0.00';
  const posItem = state.posDb.plus.find(x => x.plu === pluId) || (laneCatalogActive() ? catalogFind(pluId) : null);
  document.getElementById('plu-edit-pane').innerHTML = `<div style="display:flex; flex-direction:column; gap:6px; color:#111;"><div><strong>Item # ${p.plu}</strong> <span title="Trainer aid: real L-BOSS does not show the lane's price here" style="border:1px dashed #475569; padding:1px 5px; font-size:11px;">TRAINER · Lane 001 has: <span style="background:${posItem?'#fde047':'#fecaca'}; padding:1px 6px; font-weight:700;">${posItem ? fmtMoney(posItem.price) : 'NOT SENT'}</span></span></div>${!canMod ? `<div style="color:#b91c1c; font-weight:700;">Security Block: Modifying Items requires Level ${state.securityRules.Items.modify}+ (current: Level ${state.lbossLevel}).</div>` : ''}<div style="display:grid; grid-template-columns: 1.5fr 1fr; gap:8px;"><label>Description: <input id="edit-plu-desc" class="win-input" value="${p.desc}" style="width:100%;"/></label><label>UPC Barcode: <input id="edit-plu-upc" class="win-input" value="${p.upc}" style="width:100%; font-family:Consolas,monospace;"/></label></div><div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:8px;"><label>Base Price (F3): <input id="edit-plu-price" class="win-input" value="${p.price.toFixed(2)}" style="width:100%;"/></label><label>Cost: <input id="edit-plu-cost" class="win-input" value="${p.cost.toFixed(2)}" style="width:100%;"/></label><label>Stock On Hand: <input id="edit-plu-stock" class="win-input" value="${p.stock ?? 50}" style="width:100%;"/></label></div><div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;"><label>LQD Min Qty: <input id="edit-plu-lqdq" class="win-input" value="${p.lqdQty || 0}" style="width:100%;"/></label><label>LQD Price: <input id="edit-plu-lqdp" class="win-input" value="${p.lqdPrice !== null ? p.lqdPrice : ''}" placeholder="blank" style="width:100%;"/></label></div><label>Aliases (Alias_tab): <input id="edit-plu-aliases" class="win-input" value="${(p.aliases || []).join(', ')}" placeholder="alternate UPC barcodes" style="width:100%;"/></label><div style="display:flex; flex-wrap:wrap; gap:10px; font-size:11.5px;"><label><input type="checkbox" id="edit-t1" ${p.tax1?'checked':''}/> Tax1 (${taxProfile().t1.name})</label><label><input type="checkbox" id="edit-t2" ${p.tax2?'checked':''}/> Tax2 (${taxProfile().t2.name})</label><label><input type="checkbox" id="edit-nfs" ${p.notForSale?'checked':''}/> Not For Sale</label></div><div style="font-size:11.5px;">Target: <strong>PAL</strong> | Margin: <strong>${margin}%</strong> | Sold: <strong>${p.soldQty || 0}</strong> (${fmtMoney(p.soldAmt || 0)})</div><div style="display:flex; gap:6px; flex-wrap:wrap;"><button class="win-btn" ${!canMod ? 'disabled' : ''} id="lb-post" onclick="postPluChange('${p.plu}')">↩ Post Changes</button><button class="win-btn" onclick="switchView('lpos'); setTimeout(()=>document.getElementById('pos-scanner-input').focus(),100)">🛒 Test Scan on L-POS</button></div></div>`;
};
window.postPluChange = function(pluId) {
  if (!hasSec('Items', 'modify')) { markFlag('securityBlockedSeen'); emit('sec_blocked', {}); saveState(); posAlert('Access Denied', 'Insufficient security level!'); return; }
  const p = state.lbossDb.plus.find(x => x.plu === pluId), np = parseFloat(document.getElementById('edit-plu-price').value), nc = parseFloat(document.getElementById('edit-plu-cost').value), nd = document.getElementById('edit-plu-desc').value.trim(), nu = document.getElementById('edit-plu-upc').value.trim(), nstk = parseFloat(document.getElementById('edit-plu-stock').value);
  if (isNaN(np) || np < 0) return;
  p.price = +np.toFixed(2); if (!isNaN(nc)) p.cost = +nc.toFixed(2); if (nd) p.desc = nd; if (nu) p.upc = nu; if (!isNaN(nstk)) p.stock = nstk;
  p.aliases = (document.getElementById('edit-plu-aliases').value || '').split(',').map(x => x.trim()).filter(Boolean);
  p.lqdQty = parseInt(document.getElementById('edit-plu-lqdq').value, 10) || 0;
  const lp = parseFloat(document.getElementById('edit-plu-lqdp').value); p.lqdPrice = isNaN(lp) ? null : +lp.toFixed(2);
  p.tax1 = document.getElementById('edit-t1').checked; p.tax2 = document.getElementById('edit-t2').checked; p.notForSale = document.getElementById('edit-nfs').checked;
  if (!state.pendingDeployItems.includes(pluId)) state.pendingDeployItems.push(pluId);
  emit('plu_posted', { plu: pluId, what: `PLU ${pluId}`, price: p.price });
  saveState(); renderLbossSub(); loadPluEdit(pluId); showToast(`Posted PLU ${pluId}. Send to register (Satellite) or Deploy all to reach the lane.`);
};
// Send to register (Satellite) and Deploy all changes live in 14-store.js.
window.addClientRecord = function() { const id = document.getElementById('new-clt-id').value.trim(), name = document.getElementById('new-clt-name').value.trim(), lim = parseFloat(document.getElementById('new-clt-lim').value) || 300; if (!id || !name) return; state.lbossDb.clients.push({ id, name, address: 'Store Customer', balance: 0, limit: lim, points: 0, risk: 1, level: 1, contactReq: false, contacts: [name] }); if (!state.pendingClients.includes(id)) state.pendingClients.push(id); emit('plu_posted', { client: id, what: `account ${id}` }); saveState(); renderLbossSub(); };
window.addOperatorRecord = function() { const id = document.getElementById('new-op-id').value.trim(), name = document.getElementById('new-op-name').value.trim(), pass = document.getElementById('new-op-pw').value.trim(), level = parseInt(document.getElementById('new-op-lvl').value, 10) || 2; if (!id || !name) return; state.lbossDb.ops.push({ id, name, printName: name, pass, level, target: 'PAL' }); if (!state.pendingOps.includes(id)) state.pendingOps.push(id); emit('plu_posted', { op: id, what: `cashier ${id}` }); saveState(); renderLbossSub(); };

function renderBatches(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><strong>Price Batches (Bat_tab / Bati_tab) — Automatic "Best Price" Selection</strong><p style="font-size:11.5px; margin:4px 0 8px;">When multiple active batches overlap, L-BOSS sends the <strong>lowest price</strong> to L-POS.</p><table class="sim-table" style="margin-bottom:8px;"><tr><th>Batch ID</th><th>Description</th><th>PLU</th><th>Promo Price</th><th>Active</th><th>Action</th></tr>${state.lbossDb.batches.map(b => `<tr><td>${b.id}</td><td>${b.name}</td><td>${b.plu}</td><td><strong>${fmtMoney(b.promoPrice)}</strong></td><td>${b.active ? 'YES' : 'NO'}</td><td><button class="win-btn" onclick="applyBatchBestPrice('${b.plu}')">Apply Best Price to POS</button></td></tr>`).join('')}</table><div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;"><input id="bat-name" class="win-input" placeholder="Batch Name" style="width:150px;"/><input id="bat-plu" class="win-input" value="1" placeholder="PLU" style="width:60px;"/>${typeof catalogActive === 'function' && catalogActive() ? `<button class="win-btn" onclick="openItemPicker('bat-plu')">Find…</button>` : ''}<input id="bat-price" class="win-input" value="1.99" placeholder="Price" style="width:70px;"/><button class="win-btn" onclick="addPriceBatch()">+ Create Overlapping Batch &amp; Apply Best Price</button></div></div>`; }
window.addPriceBatch = function() { const name = document.getElementById('bat-name').value.trim() || 'Promo Batch', plu = document.getElementById('bat-plu').value.trim() || '1', promoPrice = parseFloat(document.getElementById('bat-price').value); if (isNaN(promoPrice)) return; state.lbossDb.batches.push({ id: 'B0' + (state.lbossDb.batches.length + 1), name, plu, promoPrice, active: true }); applyBatchBestPrice(plu); };
window.applyBatchBestPrice = function(plu) {
  if (typeof adoptCatalogItem === 'function') adoptCatalogItem(String(plu));   // a store-catalog PLU typed in by hand (IM9)
  const activeForPlu = state.lbossDb.batches.filter(b => b.active && b.plu === plu), baseItem = state.lbossDb.plus.find(p => p.plu === plu); if (!baseItem) return;
  let best = baseItem.price; activeForPlu.forEach(b => { if (b.promoPrice < best) best = b.promoPrice; });
  baseItem.salePrice = best < baseItem.price ? best : null;
  if (!state.pendingBatchPlus.includes(plu)) state.pendingBatchPlus.push(plu);
  emit('plu_posted', { plu, what: `batch price for PLU ${plu}`, batch: true });
  addMailslot(`Batch Best Price for PLU ${plu} -> ${fmtMoney(best)} (waiting for Deploy all changes)`); saveState(); renderLbossSub();
  posAlert('Best price selected', `Lowest active price for PLU ${plu} (${baseItem.desc}) is <strong>${fmtMoney(best)}</strong>.<br>Batches reach the lanes with <strong>Events/Tasks → Deploy all changes</strong>.`);
};

function renderImpExp(ws) {
  const f = state.importInboxFile;
  ws.innerHTML = `<div class="trainer-note" style="margin-bottom:8px; color:#1f2937; background:#fffbea; border-color:#b45309;"><span class="trainer-tag">Trainer</span> A demo of what file builders do. The 2007 L-BOSS has no import screen: files are dropped in folders. Trainees do not import files: if one stays in the Inbox or goes to Unprocessed, they Reprocess once, then escalate.</div><div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;"><div class="win-frame" style="padding:10px;"><strong>Import Data (\\Office\\Inbox + \\Office\\Import\\MyPLU.hdr)</strong><div style="font-size:11.5px; margin:4px 0 8px;">L-BOSS ignores CSV files in <code>\\Inbox</code> until the Windows <strong>Archive bit</strong> is removed!</div><button class="win-btn" onclick="stageImportCsv()">1. Drop MyPLU.csv into \\Inbox</button>${f ? `<div class="win-inset" style="padding:8px; margin-top:8px;"><div>File: <strong>${f.name}</strong> (Header: <code>MyPLU.hdr</code> ✓)</div><div>Contains: <code>PLU 99 - MAPLE SYRUP ($8.49)</code></div><label style="display:block; margin:6px 0; color:${f.archiveBit ? '#b91c1c' : '#15803d'}; font-weight:700;"><input type="checkbox" ${f.archiveBit ? 'checked' : ''} onchange="toggleImportArchiveBit(this.checked)"/> Windows Archive Bit (${f.archiveBit ? 'ON — CANNOT DETECT!' : 'OFF — Ready!'})</label><button class="win-btn win-btn-sat" onclick="runInboxImport()">2. Run L-BOSS Inbox Check</button></div>` : ''}</div><div class="win-frame" style="padding:10px;"><strong>Export Data (Command .sql + Report .sql + .lrp)</strong><div style="font-size:11px; margin:4px 0;"><code>@EXEC(OUTPUT=@LBOSSOffice\\Export\\ITM.dat,STYLE=CSV,LRP=EXPORTPLU,FIELDS=F01;0;F02;0)</code></div><div style="display:flex; gap:6px; margin:6px 0;"><button class="win-btn" onclick="runExportSim('CSV')">Run CSV Export</button><button class="win-btn" onclick="runExportSim('FIXED')">Run FIXED Export</button></div><pre id="export-out" class="win-inset" style="padding:6px; max-height:150px; overflow:auto; font-size:11px; margin:0;">Click Run CSV or FIXED Export above.</pre></div></div>`;
}
window.stageImportCsv = function() { state.importInboxFile = { name: 'MyPLU.csv', archiveBit: true }; state.localInbox = ['MyPLU.csv (Archive bit ON)']; saveState(); renderLbossSub(); };
window.toggleImportArchiveBit = function(val) { if (state.importInboxFile) state.importInboxFile.archiveBit = val; saveState(); renderLbossSub(); };
window.runInboxImport = function() {
  if (!state.importInboxFile) return;
  if (state.importInboxFile.archiveBit) { posAlert('File Stuck in Local Inbox!', 'Remove the Windows <strong>Archive bit</strong> first!'); return; }
  if (!state.lbossDb.plus.some(p => p.plu === '99')) state.lbossDb.plus.push({ plu: '99', upc: '000000000099', desc: 'MAPLE SYRUP 500ML', price: 8.49, salePrice: null, cost: 4.90, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] });
  state.importInboxFile = null; state.localInbox = []; state.importedOk = true; state.pendingDeployItems.push('99');
  addMailslot('Imported MyPLU.csv via MyPLU.hdr -> Added PLU 99 (MAPLE SYRUP)'); saveState(); renderLbossSub();
  posAlert('Import Successful!', 'PLU <strong>99 - MAPLE SYRUP ($8.49)</strong> added!');
};
window.runExportSim = function(style) { document.getElementById('export-out').textContent = state.lbossDb.plus.slice(0, 5).map(p => style === 'CSV' ? `${p.upc},${p.desc}` : `${p.upc.padEnd(20,' ')}${p.desc.padEnd(30,' ')}`).join('\n'); };

// File → Execute command file (IM16, PG p.111–112): a Windows Open dialog that starts in \LBOSS\Office, where the
// command files live. Select a file and click Open (or double-click it). Real L-BOSS shows no "executed" message;
// the trainer's one-line result is a dashed trainer aid (F2).
const EXEC_FILES = ['Clear_All_Orders.sql', 'Daily_Maintenance.sql', 'Deploy_POS_chg.sql', 'Monthly_Maintenance.sql', 'Report_Blank.sql', 'Reprocess_day.sql'];
let execSel = null, execLast = null;
function renderExecCmd(ws) {
  const row = f => `<div class="win-file ${execSel === f ? 'win-file-sel' : ''}" id="exec-${f.replace('.sql', '')}" role="option" aria-selected="${execSel === f}" tabindex="0" onclick="execSelect('${f}')" ondblclick="execSelect('${f}'); execOpen()" onkeydown="if(event.key==='Enter'){ execSelect('${f}'); execOpen(); }"><span aria-hidden="true">📄</span> ${f}</div>`;
  ws.innerHTML = `<div class="win-dialog" role="dialog" aria-label="Open">
    <div class="win-title"><span>Open</span><span aria-hidden="true">? ✕</span></div>
    <div style="padding:10px;">
      <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px; font-size:12px;"><label for="exec-look">Look in:</label><select id="exec-look" class="win-input" style="min-width:220px;"><option>📁 Office</option></select></div>
      <div class="win-inset" role="listbox" aria-label="Files in Office" style="height:170px; overflow:auto; padding:4px; display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); align-content:start; gap:2px;">
        <div class="win-file" style="cursor:default;"><span aria-hidden="true">📁</span> Backup</div><div class="win-file" style="cursor:default;"><span aria-hidden="true">📁</span> Import</div><div class="win-file" style="cursor:default;"><span aria-hidden="true">📁</span> Inbox</div><div class="win-file" style="cursor:default;"><span aria-hidden="true">📁</span> Processed</div><div class="win-file" style="cursor:default;"><span aria-hidden="true">📁</span> Unprocessed</div>
        ${EXEC_FILES.map(row).join('')}
      </div>
      <div style="display:grid; grid-template-columns: 90px 1fr 80px; gap:6px; align-items:center; margin-top:8px; font-size:12px;">
        <label for="exec-name">File name:</label><input id="exec-name" class="win-input" value="${execSel || ''}" onkeydown="if(event.key==='Enter') execOpen()"/><button class="win-btn" id="exec-open" onclick="execOpen()">Open</button>
        <label for="exec-type">Files of type:</label><select id="exec-type" class="win-input"><option>Command files (*.sql)</option></select><button class="win-btn" onclick="execSel=null; execLast=null; lbossSub('maint')">Cancel</button>
      </div>
      ${execLast ? `<div class="trainer-aid" title="Trainer aid" style="margin-top:8px; font-size:11.5px; border:1px dashed #475569; padding:4px 8px; background:#fff;">Trainer: ${escHtml(execLast)} Real L-BOSS shows no message here.</div>` : ''}
    </div></div>`;
}
window.execSelect = function(f) { execSel = f; const n = document.getElementById('exec-name'); if (n) n.value = f; document.querySelectorAll('#lboss-workspace .win-file[id^="exec-"]').forEach(el => { const on = el.id === 'exec-' + f.replace('.sql', ''); el.classList.toggle('win-file-sel', on); el.setAttribute('aria-selected', on); }); };
window.execOpen = function() {
  const name = ((document.getElementById('exec-name') || {}).value || '').trim();
  const f = EXEC_FILES.find(x => x.toLowerCase() === name.toLowerCase() || x.toLowerCase() === (name + '.sql').toLowerCase());
  if (!f) { posAlert('Open', name ? `${escHtml(name)}<br>File not found.<br>Please verify the correct file name was given.` : 'Select a command file first.'); return; }
  executeSqlFile(f);
};
window.executeSqlFile = function(f) {
  emit('sql_exec', { file: f });
  execSel = f;
  if (f === 'Report_Blank.sql') { if (state.flags.demoLimitHit) markFlag('reportBlankAfterLimit'); state.demoSalesTotal = 0; addMailslot('@EXEC(SQL=Report_Blank) -> Report totals reset ($0.00).'); execLast = 'Report_Blank.sql ran: report totals are back at $0.00. Next: Events/Tasks → Deploy all changes.'; saveState(); }
  else if (f === 'Deploy_POS_chg.sql') { execLast = null; deployAllChanges(); }
  else { addMailslot(`@EXEC(SQL=${f.replace('.sql', '')}) completed.`); execLast = `${f} ran.`; saveState(); }
  renderLbossSub();
};
function renderTasks(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><strong>Automated Tasks (Task_tab)</strong><table class="sim-table" style="margin-top:8px;"><tr><th>Description</th><th>Command</th><th>Cycle</th><th>Action</th></tr><tr><td><strong>Deploy all changes</strong></td><td><code>@EXEC(SQL=Deploy_POS_chg)</code></td><td>Manual</td><td><button id="lb-deploy-all" class="win-btn" onclick="deployAllChanges()">Execute</button></td></tr><tr><td>Daily maintenance</td><td><code>@EXEC(SQL=Daily_Maintenance)</code></td><td>1 Days</td><td><button class="win-btn" onclick="executeSqlFile('Daily_Maintenance.sql')">Execute</button></td></tr><tr><td>Backup</td><td><code>@EXEC(RUN=FileMaint.exe /BACKUP)</code></td><td>1 Days</td><td><button class="win-btn" onclick="posAlert('Backup','Weekday SIL backup written to \\\\LBOSS\\\\Office\\\\Backup\\\\')">Execute</button></td></tr><tr><td>Transfer to HO</td><td><code>@EXEC(RUN=LRemote.exe /CLIENT)</code></td><td>1 Days</td><td><button class="win-btn" onclick="posAlert('LRemote','Transferred \\\\OutBoxHost\\\\ to Head Office.')">Execute</button></td></tr></table></div>`; }
function renderViewLog(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px;"><button class="win-btn" style="background:#dc2626; color:#fff;" onclick="setViewLogTab('U')">Urgent message (U) · ${state.urgentMsgs.length}</button><button class="win-btn" style="background:#fde047;" onclick="setViewLogTab('S')">Status (S)</button><button class="win-btn" style="background:#4ade80;" onclick="setViewLogTab('N')">Normal messages (N)</button><button class="win-btn" style="background:#cbd5e1;" onclick="setViewLogTab('Ck')">Check (Ck)</button><button class="win-btn" style="background:#22d3ee;" onclick="loViewIdx=(loViewIdx+1)%3; setViewLogTab('Lo')">Log (Lo) · view ${loViewIdx+1}/3</button></div><div id="viewlog-body" class="win-inset" style="padding:10px; min-height:280px;"></div></div>`; drawViewLogBody(); }
// Log, act, delete (store routine). In a lesson whose step says urgentAfter: n, deleting before step n is done is refused,
// so the message is still there to log once the action is taken (otherwise the ticket could not be finished).
window.deleteUrgentMsg = function(i) {
  const early = typeof L !== 'undefined' && L && L.phase === 'solo' && (L.steps || []).find((s, j) => s.urgentAfter != null && !L.done.includes(j) && !L.done.includes(s.urgentAfter));
  if (early) { showToast('Not yet: take action first, then log the message and delete it.'); emit('urgent_delete_early'); return; }
  state.urgentMsgs.splice(i, 1); emit('urgent_deleted'); saveState(); renderLbossSub();
};
window.setViewLogTab = function(t) { currentViewLogTab = t; emit('viewlog_tab', t === 'Lo' ? { tab: t, view: loViewIdx + 1 } : { tab: t }); if (currentLbossSub === 'viewlog') renderViewLog(document.getElementById('lboss-workspace')); };
function drawViewLogBody() {
  const b = document.getElementById('viewlog-body'); if (!b) return;
  if (currentViewLogTab === 'U') b.innerHTML = state.urgentMsgs.length ? state.urgentMsgs.map((m, i) => `<div style="display:flex; justify-content:space-between; align-items:center; padding:6px; border-bottom:1px solid #e2e8f0;"><span style="color:#b91c1c; font-weight:700;">${m}</span><button class="win-btn" onclick="deleteUrgentMsg(${i})">X Delete</button></div>`).join('') : 'No Urgent Messages.';
  else if (currentViewLogTab === 'S') b.innerHTML = `<div><strong>Folder Status:</strong></div><div style="margin:6px 0; font-family:Consolas,monospace; line-height:1.6;"><div>[-] Local</div><div style="padding-left:16px; ${state.localInbox.length?'color:#b91c1c; font-weight:700;':''}">↳ Inbox (${state.localInbox.length}) ${state.localInbox.length ? '← not imported: escalate' : ''}</div>${(() => { const n = LANE_IDS.reduce((t, id) => t + laneData(id).localOutbox.length, 0), who = LANE_IDS.filter(id => laneData(id).localOutbox.length).map(id => laneName(id)).join(', ');
  return `<div style="padding-left:16px; ${n ? 'color:#b91c1c; font-weight:700;' : ''}">↳ Outbox (${n}) ${n ? `← waiting for an unreachable lane (${who})` : ''}</div>`; })()}<div style="padding-left:16px; ${state.unprocessed.length ? 'color:#b45309; font-weight:700;' : ''}">↳ Unprocessed (${state.unprocessed.length}) ${state.unprocessed.length ? `<button class="win-btn" id="lb-reprocess" onclick="reprocessUnproc()">Reprocess Files</button>` : ''}</div>${state.unprocessed.map(f => `<div style="padding-left:34px; font-size:11.5px;">${escHtml(f.name)}</div>`).join('')}${LANE_IDS.map(id => { const d = laneData(id); return `<div>[-] 001 ${id} Terminal ${Number(id)} ${d.networkDown ? '<span style="color:#b91c1c;">(not reachable)</span>' : ''}</div><div style="padding-left:16px; ${d.lane.inbox.length ? 'color:#b45309; font-weight:700;' : ''}">↳ Inbox (${d.lane.inbox.length}) ${d.lane.inbox.length ? '← not absorbed: is L-POS running?' : ''}</div><div style="padding-left:16px; ${d.posOutbox.length ? 'color:#b91c1c; font-weight:700;' : ''}">↳ Outbox (${d.posOutbox.length}) ${d.posOutbox.length ? '← UNCOLLECTED SALES!' : ''}</div>`; }).join('')}</div>`;
  else if (currentViewLogTab === 'N') b.innerHTML = state.normalMsgs.map(m => `<div>• ${m}</div>`).join('');
  else if (currentViewLogTab === 'Ck') {
    const unlinked = state.lbossDb.functions.filter(f => !f.tlzr).length;
    b.innerHTML = `<strong>Check (Ck) — Data Integrity Check</strong><table class="sim-table" style="margin-top:8px;"><tr><th>Station</th><th>L-BOSS Posted</th><th>Register Total</th><th>$ Difference</th><th>Qty Diff</th><th></th></tr>${LANE_IDS.map(id => { const c = ckLane(id);
      return `<tr><td>001 ${id} Terminal ${Number(id)}</td><td>${fmtMoney(c.posted)}</td><td>${fmtMoney(c.reg)}</td><td style="font-weight:700; color:${c.diff ? '#b91c1c' : '#15803d'};">${fmtMoney(c.diff)}</td><td style="color:${unlinked ? '#b45309' : '#15803d'};">${unlinked ? `${unlinked} unlinked function` : '0'}</td><td>${c.diff ? `<button class="win-btn" id="lb-reprocess-day-${id}" onclick="reprocessDay('${id}')">Reprocess day</button>` : ''}</td></tr>`; }).join('')}</table>`;
  } else if (currentViewLogTab === 'Lo') {
    const titles = ['View 1: Sent to lanes (No status returned)', 'View 2: Received by POS (Failed)', 'View 3: ALL Files Transferred (30-day log)'];
    // View 1: copied to a register whose L-POS has not picked the file up, so no status came back. View 2: the register could not load it.
    const rows = loViewIdx === 0 ? LANE_IDS.flatMap(id => laneData(id).lane.inbox.map(p => ({ time: p.time, file: p.file, dir: 'BOSS -> POS', term: '001 ' + id, status: 'No status returned' })))
      : loViewIdx === 1 ? state.loLog.filter(x => /^FAILED/.test(x.status)) : state.loLog;
    b.innerHTML = `<strong>${titles[loViewIdx]}</strong><div style="margin-top:6px;">${rows.map(x => `<div style="padding:3px 0; border-bottom:1px solid #e2e8f0; font-family:Consolas,monospace; font-size:11.5px; ${/^FAILED/.test(x.status) ? 'color:#b91c1c; font-weight:700;' : ''}">${x.time} | ${escHtml(x.file)} | ${x.dir}${x.term ? ' | ' + x.term : ''} | ${escHtml(x.status)}</div>`).join('') || 'No entries (press Log again for the next view).'}</div>`;
  }
}
// Reprocess tries each file again: a file that was only locked imports; a file with a bad line comes straight back (PG §13.1.1).
window.reprocessUnproc = function() {
  if (!state.unprocessed.length) return;
  const ok = state.unprocessed.filter(f => f.retryOk), bad = state.unprocessed.filter(f => !f.retryOk);
  ok.forEach(f => {
    state.normalMsgs.unshift(`${nowTime().slice(0, 8)} Reprocessed ${f.name}: imported OK.`);
    // A file can carry the price changes it holds (import tickets): they land in L-BOSS and wait for Deploy all changes.
    (f.apply || []).forEach(a => { const p = state.lbossDb.plus.find(x => x.plu === a.plu); if (!p) return; p.price = a.price; if (!state.pendingDeployItems.includes(a.plu)) state.pendingDeployItems.push(a.plu); addMailslot(`Import ${f.name}: 1 record imported`); });
  });
  bad.forEach(f => { f.tries = (f.tries || 0) + 1; state.urgentMsgs.push(`Import errors in ${f.name} (${f.reason.charAt(0).toLowerCase() + f.reason.slice(1)}). File moved to Unprocessed.`); });
  state.unprocessed = bad;
  emit('reprocess', { ok: ok.length, failed: bad.length, names: bad.map(f => f.name) });
  saveState(); renderLbossSub();
  showToast(bad.length ? `${ok.length} file(s) imported; ${bad.map(f => f.name).join(', ')} went back to Unprocessed` : `${ok.length} file(s) imported`);
};
// Ck for one lane: the lane's own journal against what L-BOSS has posted. Missing sales are either still in the
// register Outbox (polling will bring them) or were collected but not posted (Reprocess day).
function ckLane(id) {
  const d = laneData(id), posted = new Set(state.ejLog.map(r => r.inv)), out = new Set(d.posOutbox.map(r => r.inv));
  const reg = +d.laneJournal.reduce((t, r) => t + r.total, 0).toFixed(2), missing = d.laneJournal.filter(r => !posted.has(r.inv));
  const diff = +missing.reduce((t, r) => t + r.total, 0).toFixed(2);
  return { reg, posted: +(reg - diff).toFixed(2), diff, unposted: missing.filter(r => !out.has(r.inv)), waiting: missing.filter(r => out.has(r.inv)).length };
}
function ckDiffTotal() { return +LANE_IDS.reduce((t, id) => t + Math.abs(ckLane(id).diff), 0).toFixed(2); }
window.reprocessDay = function(id) {
  const d = laneData(id);
  if (d.networkDown) { posAlert('Reprocess day', `Cannot reach ${laneName(id)}: L-BOSS needs the lane's journal to reprocess the day.`); return; }
  const c = ckLane(id);
  withLane(id, () => c.unposted.forEach(rec => postSale(clone(rec), 'reprocessed')));
  state.ejLog.sort((a, b) => b.inv - a.inv);
  state.normalMsgs.unshift(`${nowTime().slice(0, 8)} Reprocess day 001 ${id}: ${c.unposted.length} sale(s) posted from the lane journal.`);
  emit('reprocess_day', { lane: id, count: c.unposted.length });
  saveState(); renderLbossSub();
  posAlert('Reprocess day', `${c.unposted.length} sale(s) from ${laneName(id)} posted to L-BOSS.` + (c.waiting ? `<br>${c.waiting} sale(s) are still in the register Outbox; polling collects those.` : ''));
};
// View menu of the viewer (PG §13.4.2): each ticked type of process is tracked. The eight types are the real ones;
// which simulator line belongs to which type is our reading of their descriptions.
const VIP_CATS = ['MailSlot', 'EJ', 'Mime', 'Import', 'Export', 'Misc', 'Errors', 'Commands'];
let vipShow = Object.fromEntries(VIP_CATS.map(c => [c, true])), vipMenuOpen = false;
function vipCat(l) {
  if (/^\S+ Error:|rejected|not reachable|not responding|could not load/i.test(l)) return 'Errors';
  if (/EJ received|\.sil\b/.test(l)) return 'EJ';
  if (/Import|\.csv|\.hdr|Reprocess/i.test(l)) return 'Import';
  if (/@EXEC|Deploy_|Polling|Communicate/i.test(l)) return 'Commands';
  if (/Mailslot|Key/.test(l)) return 'MailSlot';
  return 'Misc';
}
window.vipMenuToggle = function() { vipMenuOpen = !vipMenuOpen; renderLbossSub(); };
window.vipToggleCat = function(c) { vipShow[c] = !vipShow[c]; emit('vip_view', { cat: c, on: vipShow[c] }); renderLbossSub(); if (typeof lessonCheckState === 'function') lessonCheckState(); };
function resetVipView() { VIP_CATS.forEach(c => { vipShow[c] = true; }); vipMenuOpen = false; vipFrozen = false; vipStopped = false; }
function renderVip(ws) { const lines = state.mailslotLog.filter(l => vipShow[vipCat(l)]);
  ws.innerHTML = `<div class="win-frame" style="padding:10px;"><strong>View Internal Process (Mailslot Live Monitor)</strong><div style="display:flex; gap:6px; margin:6px 0; position:relative;"><button class="win-btn" id="vip-view-menu" onclick="vipMenuToggle()">View ▾</button>${vipMenuOpen ? `<div class="win-inset" style="position:absolute; top:28px; left:0; z-index:5; padding:4px 0; min-width:150px; box-shadow:0 4px 10px rgba(0,0,0,.25);">${VIP_CATS.map(c => `<label style="display:flex; gap:6px; align-items:center; padding:3px 10px; cursor:pointer; font-size:12px;"><input type="checkbox" id="vip-cat-${c}" ${vipShow[c] ? 'checked' : ''} onchange="vipToggleCat('${c}')"/> ${c}</label>`).join('')}</div>` : ''}<button class="win-btn" onclick="vipFreezeToggle()">${vipFrozen ? 'Unfreeze' : 'Freeze (no skip)'}</button><button class="win-btn" onclick="vipStopped=!vipStopped; renderLbossSub()">${vipStopped ? 'Restart (Files>Stop)' : 'Files > Stop (skips lines)'}</button><button class="win-btn" onclick="addMailslot('Send Key MailSlot'); addMailslot('Mailslot received: Key info'); saveState(); renderLbossSub()">Read Key</button></div><div class="win-inset" style="height:290px; overflow:auto; padding:8px; font-family:Consolas,monospace; font-size:11.5px;">${vipStopped ? '<em>[Display Stopped]</em>' : lines.map(l => `<div>${escHtml(l)}</div>`).join('')}</div></div>`; }
window.vipFreezeToggle = function() { vipFrozen = !vipFrozen; renderLbossSub(); };
function renderPolling(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;"><strong>Polling.exe (System Tray Utility)</strong><label style="font-size:12px; font-weight:600; cursor:pointer;"><input type="checkbox" ${state.autoPoll ? 'checked' : ''} onchange="state.autoPoll=this.checked; saveState(); renderLbossSub();"/> Auto-Poll Sales from all lanes</label></div><div class="win-inset" style="height:150px; overflow:auto; padding:8px; font-family:Consolas,monospace; font-size:11.5px; margin:8px 0;">${state.pollingLog.map(l => `<div>${l}</div>`).join('')}</div><table class="sim-table"><tr><th>Store</th><th>Term</th><th>Status</th><th>Outbox</th><th>Actions</th></tr>${LANE_IDS.map((id, i) => { const d = laneData(id); return `<tr><td>001</td><td>${id}</td><td>${state.pollingStopped ? 'Stopped' : (d.networkDown ? 'Offline' : 'Running')}</td><td>${d.posOutbox.length} files</td>${i ? '' : `<td rowspan="${LANE_IDS.length}"><button class="win-btn" id="lb-comm-now" onclick="communicateNow()">Communicate Now</button> <button class="win-btn" id="lb-poll-toggle" onclick="togglePolling()">${state.pollingStopped ? 'Start All' : 'Quit Polling'}</button></td>`}</tr>`; }).join('')}</table></div>`; }
window.communicateNow = function() { runPollingCycle(true); };
function renderEJ(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><strong>Electronic Journal (EJ) — ${state.ejLog.length} Recorded Sale(s)</strong><div style="margin-top:8px; display:flex; flex-direction:column; gap:8px;">${state.ejLog.map(r => `<pre class="win-inset" style="margin:0; padding:8px; font-size:11.5px; font-family:Consolas,monospace;">${r.receiptText}</pre>`).join('') || '<div class="win-inset" style="padding:10px;">No sales recorded in EJ yet.</div>'}</div></div>`; }
function renderReportSql(ws) {
  const totSales = state.ejLog.reduce((s, r) => s + (r.reversed ? 0 : r.total), 0), totTax = state.ejLog.reduce((s, r) => s + (r.reversed ? 0 : r.tax), 0);
  const topSold = state.lbossDb.plus.filter(p => (p.soldQty || 0) > 0);
  ws.innerHTML = `<div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;"><div class="win-frame" style="padding:10px;"><strong>Native Report Preview (End of Day)</strong><table class="sim-table" style="margin-top:6px;"><tr><th>Metric</th><th>Value</th></tr><tr><td>Transactions Posted</td><td>${state.ejLog.length}</td></tr><tr><td>Gross Sales</td><td>${fmtMoney(totSales - totTax)}</td></tr><tr><td>Taxes Collected</td><td>${fmtMoney(totTax)}</td></tr><tr><td><strong>Total Financial Sales</strong></td><td><strong>${fmtMoney(totSales)}</strong></td></tr></table>${topSold.length ? `<div style="margin-top:8px;"><strong>Item Movement (RPT_ITM_S)</strong><table class="sim-table" style="margin-top:4px;"><tr><th>Item</th><th>Qty</th><th>$</th></tr>${topSold.map(p=>`<tr><td>${p.desc.slice(0,18)}</td><td>${p.soldQty}</td><td>${fmtMoney(p.soldAmt||0)}</td></tr>`).join('')}</table></div>` : ''}${eodReportHtml()}<div style="font-size:11px; margin-top:8px; color:#b91c1c;"><strong>Golden Rule:</strong> Never edit a default report—right-click &gt; New!</div></div><div class="win-frame" style="padding:10px;"><strong>Report SQL Editor (.sql)</strong><select id="sql-preset" class="win-input" style="width:100%; margin:6px 0;" onchange="document.getElementById('sql-box').value=this.value"><option value="SELECT F01, F02, F30 FROM POS_TAB">POS_TAB (Items &amp; Prices)</option><option value="SELECT F01, F02, F64, F65 FROM RPT_ITM_S">RPT_ITM_S (Live POS Item Movement)</option><option value="SELECT F1185, F1127, F1126 FROM CLK_TAB">CLK_TAB (Operators)</option><option value="SELECT F01, F1034, F113, F126, F64 FROM RPT_ITM_D">RPT_ITM_D (Inventory {INV})</option></select><textarea id="sql-box" class="win-input" rows="3" style="width:100%; margin:4px 0; font-family:Consolas,monospace;">SELECT F01, F02, F30 FROM POS_TAB</textarea><div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px;"><button class="win-btn" id="sql-test" onclick="runSqlTest()">Test Query</button><button class="win-btn" onclick="openServDicModal()">[F5] SIL Field List</button><button class="win-btn" onclick="posAlert('@ Command Hint','<code>@IF(s1=s2 THEN d1 ELSE d2)</code><br/><code>@EXEC(SQL=...)</code><br/><code>@Dxyz</code>')">@ Hint</button></div><div id="sql-result" class="win-inset" style="max-height:150px; overflow:auto; padding:6px; font-size:11.5px;">Click Test Query.</div></div></div>`;
}
window.runSqlTest = function() {
  const q = (document.getElementById('sql-box').value || '').toUpperCase(), out = document.getElementById('sql-result');
  emit('sql_test', { table: (q.match(/FROM\s+(\w+)/) || [])[1] || '' });
  if (q.includes('CLK_TAB')) out.innerHTML = `<table class="sim-table"><tr><th>F1185</th><th>F1127</th><th>F1126</th></tr>${state.lbossDb.ops.map(o => `<tr><td>${o.id}</td><td>${o.name}</td><td>${o.level}</td></tr>`).join('')}</table>`;
  else if (q.includes('RPT_ITM_S')) out.innerHTML = `<table class="sim-table"><tr><th>F01</th><th>F02</th><th>F64</th><th>F65</th></tr>${state.lbossDb.plus.filter(p=>(p.soldQty||0)>0).map(p => `<tr><td>${p.plu}</td><td>${p.desc}</td><td>${p.soldQty}</td><td>${fmtMoney(p.soldAmt||0)}</td></tr>`).join('') || '<tr><td colspan="4">No POS sales polled yet.</td></tr>'}</table>`;
  else if (q.includes('RPT_ITM_D')) out.innerHTML = `<table class="sim-table"><tr><th>F01</th><th>F1034</th><th>F113</th><th>F126</th><th>F64</th></tr>${state.invLog.map(i => `<tr><td>${i.plu}</td><td>${i.f1034}</td><td>{INV}</td><td>${i.ref}</td><td>${i.qty}</td></tr>`).join('') || '<tr><td colspan="5">No rows yet.</td></tr>'}</table>`;
  else out.innerHTML = `<table class="sim-table"><tr><th>F01</th><th>F02</th><th>F30</th></tr>${state.lbossDb.plus.map(p => `<tr><td>${p.plu}</td><td>${p.desc}</td><td>${p.price.toFixed(2)}</td></tr>`).join('')}</table>`;
};
window.openServDicModal = function() { openModal('SIL Field List [F5] — ServDic.csv', `<table class="sim-table"><tr><th>Field</th><th>Description</th></tr>${DEFAULT_SERVDIC.map(([f,d])=>`<tr><td><strong>${f}</strong></td><td>${d}</td></tr>`).join('')}</table>`); };
function renderEntry(ws) { if (currentEntryTab === 'decl') return renderDeclaration(ws); ws.innerHTML = entryTabs() + `<div class="win-frame" style="padding:10px;"><strong>Entry Module — Inventory Transactions (RPT_ITM_D with F113="{INV}")</strong><div style="display:flex; flex-wrap:wrap; gap:6px; margin:8px 0;"><select id="ent-type" class="win-input"><option value="8603">8603 - Receiving (1=recv)</option><option value="8602">8602 - Adjustment (2=adj)</option><option value="8650">8650 - Order (4=ord)</option><option value="8601">8601 - Count (5=cnt)</option></select>${typeof catalogActive === 'function' && catalogActive() ? `<input id="ent-plu" class="win-input" value="1" placeholder="PLU" style="width:110px;"/><button class="win-btn" onclick="openItemPicker('ent-plu')">Find…</button>` : `<select id="ent-plu" class="win-input">${state.lbossDb.plus.map(p=>`<option value="${p.plu}">${p.plu} - ${p.desc}</option>`).join('')}</select>`}<input id="ent-qty" class="win-input" value="24" style="width:65px;"/><input id="ent-rem" class="win-input" placeholder="Remark (Required!)" value="Damaged" style="width:140px;"/><button class="win-btn" onclick="postInventoryEntry()">Post Entry</button></div><div class="win-inset" style="padding:6px; max-height:240px; overflow:auto;"><table class="sim-table"><tr><th>F01</th><th>F1034</th><th>F113</th><th>F126</th><th>F64</th><th>Remark</th></tr>${state.invLog.map(i=>`<tr><td>${i.plu}</td><td>${i.f1034}</td><td>{INV}</td><td>${i.ref}</td><td>${i.qty}</td><td>${i.rem}</td></tr>`).join('') || '<tr><td colspan="6">Post an Entry above.</td></tr>'}</table></div></div>`; }
window.postInventoryEntry = function() { const f1034 = document.getElementById('ent-type').value, plu = document.getElementById('ent-plu').value, qty = document.getElementById('ent-qty').value, rem = document.getElementById('ent-rem').value.trim(); if (!rem) { posAlert('Remark Required', 'Remark (8623) is required!'); return; } state.invLog.unshift({ plu, f1034, ref: 1256 + state.invLog.length, qty, rem }); saveState(); renderLbossSub(); };
function renderFormMgr(ws) { ws.innerHTML = `<div class="win-frame" style="padding:10px;"><strong>Form Manager (.frp Template &amp; Shelf Label Designer — Click Object to Edit)</strong><div class="win-inset" style="margin-top:8px; padding:14px; display:flex; flex-wrap:wrap; gap:10px;">${state.formObjects.map((o, i) => `<div onclick="editFormObj(${i})" style="cursor:pointer; background:${o.color}; color:${o.type==='Graphic'?'#fff':'#111'}; padding:7px 12px; border:2px dashed #475569; font-weight:${o.bold?'700':'400'};"><div><strong>${o.type}:</strong> ${o.text}</div><div style="font-size:10px;">Cond: ${o.cond} ${o.formula ? '| ' + o.formula : ''}</div></div>`).join('')}</div><div style="margin-top:8px; font-size:11.5px;">Yellow=Label | Green=Field | Blue=Prompt | Black=Graphic (.bmp only). Barcodes use <code>FMT(F01=LBL.UPCA)</code>.</div></div>`; }
window.editFormObj = function(idx) { const o = state.formObjects[idx]; openModal(`Object Inspector — ${o.type}`, `<div style="display:flex; flex-direction:column; gap:10px;"><label class="field-label">Text / Field<input id="fm-txt" class="lv-input" value="${o.text}"/></label><label class="field-label">Formula<input id="fm-frm" class="lv-input" value="${o.formula}"/></label><label class="field-label">Print Condition<select id="fm-cond" class="lv-select"><option ${o.cond==='All pages'?'selected':''}>All pages</option><option ${o.cond==='First page'?'selected':''}>First page</option><option ${o.cond==='Last page'?'selected':''}>Last page</option></select></label><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="fm-bld" ${o.bold?'checked':''}/> Bold (BLD)</label><button class="lv-btn lv-btn-primary" onclick="saveFormObj(${idx})">Save Object</button></div>`); };
window.saveFormObj = function(idx) { const o = state.formObjects[idx]; o.text = document.getElementById('fm-txt').value; o.formula = document.getElementById('fm-frm').value; o.cond = document.getElementById('fm-cond').value; o.bold = document.getElementById('fm-bld').checked; closeModal(); saveState(); renderLbossSub(); };
function renderConfig(ws) { ws.innerHTML = `<div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:8px;"><div class="win-inset" style="padding:10px;"><strong>Security Tab (Levels 0–7)</strong><table class="sim-table" style="margin-top:6px;"><tr><th>Module</th><th>Access</th><th>Modify</th></tr>${Object.entries(state.securityRules).map(([k, v]) => `<tr><td>${k}</td><td><input type="number" min="0" max="7" class="win-input" id="sec-${k}-access" value="${v.access}" style="width:50px;" onchange="setSecRule('${k}','access',this.value)"/></td><td><input type="number" min="0" max="7" class="win-input" id="sec-${k}-modify" value="${v.modify}" style="width:50px;" onchange="setSecRule('${k}','modify',this.value)"/></td></tr>`).join('')}</table><div style="font-size:11.5px; margin-top:6px;">Test via <strong>File: Login/Out</strong>!</div></div><div class="win-inset" style="padding:10px;"><strong>[TriggerDates] Cleanup &amp; Host Tab</strong><div style="margin-top:6px; line-height:1.6;"><div>DaysToKeepEachTerminal = <strong>14</strong></div><div>DaysToKeepOKLog = <strong>2</strong> | AllLOG = <strong>14</strong></div><div>DaysToKeepProcessed = <strong>92</strong> | Data = <strong>92</strong></div><div>DaysToKeepFINdata = <strong>427</strong></div><hr style="border-color:#cbd5e1;"/><div>HQ Groups: <code>S01, S02, S03</code> (NEVER <code>001</code>)</div></div></div></div>`; }
window.setSecRule = function(k, col, v) { state.securityRules[k][col] = parseInt(v, 10) || 0; state.securityTested = true; markFlag('securityRuleEdited'); saveState(); emit('sec_rule', { module: k, col, level: state.securityRules[k][col] }); showToast(`Updated ${k} ${col} to Level ${state.securityRules[k][col]}`); };

// ================== END OF DAY IN L-BOSS ==================
// DG §5.3: Entry → pick-up / media declaration. The cashier counts the drawer; the office enters the count, and
// L-BOSS compares it with the drawer totals polling collected from the lane (DG §5.2 reports show the result).
let currentEntryTab = 'inv';
const DECL_MEDIA = ['Cash', 'Check', 'MC/Visa', 'Debit'];
function entryTabs() {
  return `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px;"><button class="win-btn ${currentEntryTab === 'inv' ? 'win-btn-active' : ''}" onclick="entryTab('inv')">Inventory (RPT_ITM_D)</button><button class="win-btn ${currentEntryTab === 'decl' ? 'win-btn-active' : ''}" id="lb-entry-decl" onclick="entryTab('decl')">Pick-up / Media Declaration</button></div>`;
}
window.entryTab = function(t) { currentEntryTab = t; emit('entry_tab', { tab: t }); renderLbossSub(); };
function renderDeclaration(ws) {
  const b = state.bossDrawer, tot = b ? b.totals : null, stale = !!laneData('001').networkDown;
  const rows = DECL_MEDIA.map(m => `<tr><td>${m}</td><td style="text-align:right;">${tot ? fmtMoney(tot[m] || 0) : '—'}</td><td><input id="decl-${m.replace('/', '')}" class="win-input" style="width:90px; text-align:right;" placeholder="${m === 'Cash' ? 'count' : 'same'}" ${tot ? '' : 'disabled'}/></td></tr>`).join('');
  const hist = state.declarations.map(d => `<tr><td>${escHtml(d.time)}</td><td>${escHtml(d.cashier)}</td><td style="text-align:right;">${fmtMoney(d.expected)}</td><td style="text-align:right;">${fmtMoney(d.declared)}</td><td style="text-align:right; font-weight:700; color:${Math.abs(d.overShort) < 0.005 ? '#15803d' : '#b91c1c'};">${overShortText(d.overShort)}</td></tr>`).join('');
  ws.innerHTML = entryTabs() + `<div class="win-frame" style="padding:10px;"><strong>Entry — Pick-up / Media Declaration (Lane 001)</strong>
    <div class="win-inset" style="padding:8px; margin:8px 0; font-size:12px; line-height:1.5;">${tot ? `Drawer totals collected from Lane 001 at <strong>${escHtml(b.at)}</strong>${stale ? ' — <span style="color:#b91c1c; font-weight:700;">Lane 001 is not reachable: these figures may be out of date.</span>' : '. Run <strong>Communicate Now</strong> (File: View Polling Status) for the latest.'}<br/>Start float ${fmtMoney(DRAWER_FLOAT)} · Pick-ups already taken to the office ${fmtMoney(tot.Pickups || 0)} · Loans ${fmtMoney(tot.Loans || 0)}` : '<strong>No drawer totals from Lane 001 yet.</strong> Polling collects them with the sales: File: View Polling Status → <strong>Communicate Now</strong>.'}</div>
    <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:6px;"><label style="font-size:12px;">Cashier <select id="decl-cashier" class="win-input">${state.lbossDb.ops.map(o => `<option value="${escHtml(o.name)}">${escHtml(o.id)} - ${escHtml(o.name)}</option>`).join('')}</select></label></div>
    <table class="sim-table"><tr><th>Media</th><th>Expected (lane)</th><th>Counted</th></tr>${rows}</table>
    <div style="font-size:11.5px; margin:6px 0;">Leave a card or cheque line empty when it matches the lane (the card terminal settles cards). Count the cash: float included.</div>
    <button class="win-btn" id="lb-decl-post" onclick="postDeclaration()" ${tot ? '' : 'disabled'}>Post Declaration</button>
    <div class="win-inset" style="padding:6px; margin-top:8px; max-height:180px; overflow:auto;"><table class="sim-table"><tr><th>Time</th><th>Cashier</th><th>Expected</th><th>Declared</th><th>Over / (Short)</th></tr>${hist || '<tr><td colspan="5">No declarations posted yet.</td></tr>'}</table></div></div>`;
}
function overShortText(v) { return Math.abs(v) < 0.005 ? 'Balanced' : v > 0 ? `Over ${fmtMoney(v)}` : `(Short ${fmtMoney(-v)})`; }
window.postDeclaration = function() {
  const b = state.bossDrawer; if (!b) return;
  const lines = DECL_MEDIA.map(m => { const raw = (document.getElementById('decl-' + m.replace('/', '')).value || '').trim(), exp = +(b.totals[m] || 0);
    return { media: m, expected: exp, declared: raw === '' ? (m === 'Cash' ? NaN : exp) : parseFloat(raw) }; });
  if (lines.some(l => isNaN(l.declared))) { posAlert('Declaration', 'Enter the counted <strong>Cash</strong> (and any other media that does not match), as numbers.'); return; }
  const expected = +lines.reduce((s, l) => s + l.expected, 0).toFixed(2), declared = +lines.reduce((s, l) => s + l.declared, 0).toFixed(2), overShort = +(declared - expected).toFixed(2);
  const cash = lines[0], cashier = document.getElementById('decl-cashier').value;
  state.declarations.unshift({ time: nowTime().slice(0, 8), cashier, expected, declared, overShort, lines });
  state.normalMsgs.unshift(`Media declaration posted for ${cashier}: ${overShortText(overShort)}.`);
  emit('declaration_posted', { cashier, cash: cash.declared, cashExpected: cash.expected, overShort });
  saveState(); renderLbossSub();
  posAlert('Declaration posted', `Expected ${fmtMoney(expected)} · declared ${fmtMoney(declared)}<br/><strong>${overShortText(overShort)}</strong>${Math.abs(overShort) >= 0.005 ? '<br/><br/>Before calling it a loss: check for a pick-up, paid-out or loan that was not rung, then recount.' : ''}`);
};
// Report preview, end of day: what L-BOSS has collected, by media, and the declarations.
function eodReportHtml() {
  const media = {};
  state.ejLog.filter(r => !r.reversed).forEach(r => { const t = (r.items || []).filter(i => i.type === 'tender'), paid = t.reduce((s, i) => s + i.total, 0), ch = Math.max(0, paid - r.total);
    t.forEach(i => { const m = i.desc.replace('TENDER: ', ''); media[m] = (media[m] || 0) + i.total; }); if (ch > 0.005) media.CASH = (media.CASH || 0) - ch; });
  const os = state.declarations.reduce((s, d) => s + d.overShort, 0), keys = Object.keys(media).sort();
  return `<div style="margin-top:8px;"><strong>Media &amp; Declarations</strong><table class="sim-table" style="margin-top:4px;"><tr><th>Media (collected sales)</th><th>$</th></tr>${keys.map(m => `<tr><td>${m}</td><td>${fmtMoney(media[m])}</td></tr>`).join('') || '<tr><td colspan="2">No sales collected yet.</td></tr>'}<tr><td>Declarations posted</td><td>${state.declarations.length}</td></tr><tr><td><strong>Over / (Short)</strong></td><td style="font-weight:700; color:${Math.abs(os) < 0.005 ? '#15803d' : '#b91c1c'};">${state.declarations.length ? overShortText(+os.toFixed(2)) : '—'}</td></tr></table></div>`;
}
