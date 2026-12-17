// ================== RESULTS: FILE, CERTIFICATE, INSTRUCTOR DASHBOARD ==================
// No server: each trainee saves a small results file; an instructor opens one or many of them here.
// The file is plain JSON. Its check value catches accidental damage, not deliberate editing.
const RESULTS_KIND = 'logivision-trainer-results';

function resultsTodayIso() { return new Date().toISOString().slice(0, 10); }
function resultsCheck(obj) {
  const s = JSON.stringify(obj); let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return 'c' + h.toString(36);
}
function lessonStatus(id) {
  const r = lessonResult(id);
  return r.done ? (r.help ? 'help' : 'star') : r.started ? 'progress' : 'new';
}
// Everything an instructor needs, nothing from the store (no catalog, no sales).
function buildResults() {
  const l = state.learner || {};
  const resultModule = m => {
    const lessons = m.lessons.filter(x => !x.optional).map(x => {
      const r = lessonResult(x.id);
      return { id: x.id, title: x.title, kind: x.kind === 'ticket' || x.kind === 'check' ? x.kind : 'lesson', status: lessonStatus(x.id),
        doneAt: r.doneAt || '', attempts: r.attempts || 0, hints: r.hints || 0, quizMisses: r.quizMisses || 0, startedAt: r.startedAt || '', updatedAt: r.at || '' };
    });
    const s = typeof moduleSummary === 'function' ? moduleSummary(m) : null;
    return Object.assign({ id: m.id, num: m.num, title: m.title, lessons }, s ? { withHelp: s.withHelp, check: s.check, complete: s.complete, seenOnTheJob: s.seen } : {});
  };
  // Stretch modules are not part of the course result (totals, certificate); they travel apart, for the trainer's views.
  const modules = COURSE.filter(m => (m.lessons || []).length && !m.stretch).map(resultModule);
  const stretch = COURSE.filter(m => (m.lessons || []).length && m.stretch).map(resultModule);
  const all = modules.flatMap(m => m.lessons);
  const body = {
    kind: RESULTS_KIND, v: 1, exportedAt: new Date().toISOString(), capstone: capstoneResult(),
    learner: { name: l.name || '', track: l.track || '', startedAt: l.startedAt || '', lastVisit: l.lastVisit || resultsTodayIso() },
    totals: { lessons: all.length, done: all.filter(x => x.status === 'star' || x.status === 'help').length, stars: all.filter(x => x.status === 'star').length,
      tickets: all.filter(x => x.kind === 'ticket').length, ticketsDone: all.filter(x => x.kind === 'ticket' && x.status !== 'new' && x.status !== 'progress').length,
      challenges: (typeof MISSIONS !== 'undefined' ? MISSIONS.length : 0), challengesDone: Object.keys(state.missionsDone || {}).filter(k => state.missionsDone[k]).length },
    modules, stretch,
    daily5: (() => { const d = lessonResult('_daily'); return { count: d.count || 0, last: d.last || '', streak: d.streak || 0 }; })()
  };
  // The lesson open right now (for the trainer's "Stuck now"); not part of the results file.
  const cur = state.learning.current, cr = cur ? lessonResult(cur.id) : null;
  if (cur && cr && !cr.done) body.current = { id: cur.id, since: cr.openedAt || cr.startedAt || '' };
  body.check = resultsCheck(body);
  return body;
}
function countFrom(r) { const all = r.modules.flatMap(m => m.lessons); return { done: all.filter(x => x.status === 'star' || x.status === 'help').length, stars: all.filter(x => x.status === 'star').length, lessons: all.length }; }
// The capstone and the optional modules, in words, for the trainer's views and the class CSV (older summaries have neither).
function capstoneText(r) { const c = r && r.capstone; return c && c.done ? `${c.grade}${c.doneAt ? ' (' + c.doneAt + ')' : ''}` : ''; }
function stretchCount(r) { const ls = ((r && r.stretch) || []).flatMap(m => m.lessons); return { done: ls.filter(x => x.status === 'star' || x.status === 'help').length, n: ls.length }; }
function stretchText(r) { const c = stretchCount(r); return c.n ? `${c.done}/${c.n}` : ''; }
function moduleDone(m) { return 'complete' in m ? !!m.complete : m.lessons.length && m.lessons.every(x => x.status === 'star' || x.status === 'help'); }
function safeFilePart(s) { return String(s || 'trainee').trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'trainee'; }

// ---------- Trainee: save results file ----------
window.saveResultsFile = function() {
  if (!state.learner || !state.learner.name) {
    return uiPrompt('Your name for the results file', 'First and last name', '', v => { if (!String(v || '').trim()) return; state.learner = Object.assign({}, state.learner || {}, { name: v.trim() }); saveState(); saveResultsFile(); });
  }
  const r = buildResults();
  saveTextFile(`results-${safeFilePart(r.learner.name)}-${resultsTodayIso()}.json`, JSON.stringify(r, null, 2));
  showToast(`Results saved to your Downloads folder: ${r.totals.done} of ${r.totals.lessons} done. Send the file to your instructor.`);
};

// ---------- Trainee: printable certificate / progress report ----------
function capstoneResult() {
  const r = lessonResult('CAP'); if (!r.done || typeof capstoneRubric !== 'function') return null;
  const c = capstoneRubric();
  return { done: true, grade: c.grade, doneAt: r.doneAt || '', quizBest: typeof r.examBest === 'number' ? Math.round(r.examBest * 100) : null, tries: r.attempts || 1, minutes: r.capMinutes || null, track: r.capTrack || 'core' };
}
function capstoneLine() {
  const c = capstoneResult(); if (!c) return '';
  return `<p style="font-size:13px; margin:0;"><strong>Capstone:</strong> ${escHtml(c.grade)} on ${escHtml(c.doneAt)} (${c.track === 'core+support' ? 'core + support track' : 'core track'}; quiz ${c.quizBest === null ? '-' : c.quizBest + '%'}; ${c.tries === 1 ? 'first try' : c.tries + ' tries'}${c.minutes ? '; ' + c.minutes + ' min' : ''}).</p>`;
}
window.printCertificate = function() {
  const r = buildResults(), done = r.modules.filter(moduleDone), complete = done.length === r.modules.length;
  const name = r.learner.name || 'Trainee';
  const rows = r.modules.map(m => {
    const ls = m.lessons.filter(x => x.kind !== 'check'), d = ls.filter(x => x.status === 'star' || x.status === 'help').length;
    const ck = m.check ? `${m.check.quizBest === null ? '-' : m.check.quizBest + '%'} / ${m.check.practical ? '✓' : '-'}` : '-';
    const seen = m.seenOnTheJob ? `${escHtml(m.seenOnTheJob.date || '')} ${escHtml(m.seenOnTheJob.site || '')}: ${escHtml(m.seenOnTheJob.what || '')}` : '';
    return `<tr><td>${escHtml(String(m.num))}. ${escHtml(m.title)}</td><td>${d} / ${ls.length}</td><td>${m.withHelp || 0}</td><td>${ck}</td><td>${moduleDone(m) ? '✓ Complete' : d ? 'In progress' : 'Not started'}</td><td class="seen">${seen}</td><td class="ini"></td></tr>`;
  }).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${complete ? 'Certificate' : 'Progress report'}: ${escHtml(name)}</title>
<style>
  body { font-family: Segoe UI, Arial, sans-serif; color: #1a2233; margin: 0; padding: 32px; }
  .frame { border: 3px double #2b4c7e; padding: 32px 40px; max-width: 760px; margin: 0 auto; }
  h1 { font-size: 26px; margin: 0 0 4px; color: #2b4c7e; letter-spacing: .02em; }
  .sub { color: #5a6578; margin: 0 0 22px; }
  .name { font-size: 30px; font-weight: 700; margin: 6px 0 4px; }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #d5dbe5; }
  th { font-size: 11px; text-transform: uppercase; color: #5a6578; }
  .tot { display: flex; gap: 28px; font-size: 13px; margin: 10px 0 0; }
  .sign { display: flex; gap: 40px; margin-top: 46px; font-size: 12px; color: #5a6578; }
  .sign div { flex: 1; border-top: 1px solid #1a2233; padding-top: 4px; }
  .note { font-size: 11px; color: #7a8496; margin-top: 18px; }
  td.seen { font-size: 11px; max-width: 180px; } td.ini { width: 54px; border-bottom: 1px solid #1a2233; }
  .frame { page-break-inside: avoid; }
  @media print { body { padding: 0; } }
</style></head><body>
<div class="frame">
  <h1>${complete ? 'Certificate of completion' : 'Training progress report'}</h1>
  <p class="sub">LogiVision Training Studio: POS support technician course</p>
  <div>${complete ? 'This certifies that' : 'Progress for'}</div>
  <div class="name">${escHtml(name)}</div>
  <div>${complete ? 'has completed every lesson and ticket in the course and passed the capstone.' : `has completed ${r.totals.done} of ${r.totals.lessons} lessons and tickets.`}</div>
  <table><thead><tr><th>Module</th><th>Lessons</th><th>With help</th><th>Check: quiz / practical</th><th>Status</th><th>Seen on the job (optional)</th><th>Initials</th></tr></thead><tbody>${rows}</tbody></table>
  ${capstoneLine()}
  <div class="tot"><span>Tickets solved: <strong>${r.totals.ticketsDone} / ${r.totals.tickets}</strong></span><span>Practice challenges: <strong>${r.totals.challengesDone} / ${r.totals.challenges}</strong></span><span>Started: <strong>${escHtml(r.learner.startedAt || '-')}</strong></span></div>
  <div class="sign"><div>Instructor signature</div><div>Date</div></div>
  <p class="note">Generated ${escHtml(resultsTodayIso())} from the trainee's own PC. Check ${escHtml(r.check)}. For an official record, the instructor should open the trainee's results file in Instructor: class results.</p>
</div></body></html>`;
  // Shown inside the app (no pop-up to block); Print sends only the certificate frame to the printer.
  openModal(complete ? 'Certificate' : 'Progress report', `<iframe id="cert-frame" title="Certificate preview" style="width:100%; height:62vh; border:1px solid var(--border); border-radius:8px; background:#fff;"></iframe>
    <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:10px;"><button class="lv-btn" onclick="saveCertificateHtml()">Save as file</button><button class="lv-btn lv-btn-primary" onclick="document.getElementById('cert-frame').contentWindow.print()">Print or save as PDF</button></div>`);
  const fr = document.getElementById('cert-frame'); fr.srcdoc = html; certHtml = html;
};
let certHtml = '';
window.saveCertificateHtml = function() { if (certHtml) saveTextFile(`certificate-${safeFilePart((state.learner || {}).name)}-${resultsTodayIso()}.html`, certHtml); };

// ---------- Instructor: class results (files opened here stay in memory only) ----------
let CLASS = [];   // [{ file, r, ok }]
// Trainers land on the Class page, the admin on Trainer accounts. The results-file page (below) is reached from Accounts.
window.openClassResults = function() { const r = signedRole(); switchView(r === 'admin' ? 'admin' : r === 'trainer' ? 'tclass' : 'results'); };
window.openResultsFiles = function() { switchView('results'); renderClassResults(); };
window.classPick = () => document.getElementById('cls-file').click();
window.classFiles = async function(list) {
  const bad = [];
  for (const f of [...list]) {
    try {
      const r = JSON.parse(await f.text());
      if (!r || r.kind !== RESULTS_KIND) { bad.push(f.name); continue; }
      const { check, ...rest } = r, ok = resultsCheck(rest) === check;
      const key = (r.learner.name || f.name).toLowerCase(), old = CLASS.findIndex(c => (c.r.learner.name || c.file).toLowerCase() === key);
      const entry = { file: f.name, r, ok };
      if (old >= 0) { if ((r.exportedAt || '') >= (CLASS[old].r.exportedAt || '')) CLASS[old] = entry; } else CLASS.push(entry);
    } catch (e) { bad.push(f.name); }
  }
  CLASS.sort((a, b) => (a.r.learner.name || a.file).localeCompare(b.r.learner.name || b.file));
  renderClassResults();
  if (bad.length) showToast(`Not a trainer results file: ${bad.join(', ')}`);
};
window.classDrop = function(ev) { ev.preventDefault(); classFiles(ev.dataTransfer.files); };
window.classAddMine = function() {
  const r = buildResults(); if (!r.learner.name) r.learner.name = 'This PC';
  const { check, ...rest } = r; CLASS = CLASS.filter(c => c.file !== '(this PC)'); CLASS.push({ file: '(this PC)', r, ok: resultsCheck(rest) === check }); renderClassResults();
};
window.classClear = function() { CLASS = []; renderClassResults(); };
window.classDetail = function(i) {
  const c = CLASS[i]; if (!c) return;
  const sym = { star: '★', help: '●', progress: '◐', new: '○' };
  openModal(`${escHtml(c.r.learner.name || c.file)}: lesson detail`, c.r.modules.map(m => `<div class="field-label" style="margin-top:8px;">Module ${escHtml(m.num)}: ${escHtml(m.title)}</div>
    <table class="wz-table"><thead><tr><th></th><th>Lesson</th><th>Finished</th><th>Attempts</th><th>Hints</th><th>Quiz misses</th></tr></thead><tbody>${m.lessons.map(x =>
      `<tr><td>${sym[x.status]}</td><td>${escHtml(x.id)} ${escHtml(x.title)}</td><td>${escHtml(x.doneAt)}</td><td>${x.attempts || ''}</td><td>${x.hints || ''}</td><td>${x.quizMisses || ''}</td></tr>`).join('')}</tbody></table>`).join(''));
};
window.classSaveCsv = function() {
  const all = (typeof liveEntries === 'function' ? liveEntries() : []).concat(CLASS);
  if (!all.length) return;
  const mods = all[0].r.modules.map(m => m.num === '★' ? 'Final' : 'Module ' + m.num);
  const head = ['Name', 'Last visit', 'Results saved', 'Done', 'Lessons', 'Stars', 'Tickets solved', 'Challenges', ...mods, 'Capstone', 'Optional modules', 'File check'];
  const lines = all.map(c => { const r = c.r, t = countFrom(r); return [r.learner.name, r.learner.lastVisit, (r.exportedAt || '').slice(0, 10), t.done, t.lessons, t.stars,
    `${r.totals.ticketsDone}/${r.totals.tickets}`, `${r.totals.challengesDone}/${r.totals.challenges}`,
    ...r.modules.map(m => `${m.lessons.filter(x => x.status === 'star' || x.status === 'help').length}/${m.lessons.length}`), capstoneText(r), stretchText(r), c.file === '(class)' ? 'CLASS ACCOUNT' : c.ok ? 'OK' : 'CHANGED'].map(csvCell).join(','); });
  saveTextFile(`class-results-${resultsTodayIso()}.csv`, [head.map(csvCell).join(','), ...lines].join('\r\n') + '\r\n');
};
function renderClassResults() {
  const box = document.getElementById('class-results'); if (!box) return;
  const mods = CLASS.length ? CLASS[0].r.modules : COURSE.filter(m => (m.lessons || []).length).map(m => ({ num: m.num, title: m.title }));
  const cell = m => { const d = m.lessons.filter(x => x.status === 'star' || x.status === 'help').length, n = m.lessons.length, pct = n ? d / n : 0;
    return `<td class="cls-cell ${pct === 1 ? 'full' : pct ? 'part' : ''}" title="${d} of ${n} done">${d}/${n}</td>`; };
  const stuck = c => { const all = c.r.modules.flatMap(m => m.lessons).filter(x => x.status === 'progress' || x.hints >= 3 || x.quizMisses >= 2); return all.slice(0, 3).map(x => x.id).join(', '); };
  const rows = CLASS.map((c, i) => `<tr><td><button class="lv-btn lv-btn-sm" onclick="classDetail(${i})">${escHtml(c.r.learner.name || c.file)}</button>${c.ok ? '' : ' <span class="cls-warn" title="The file was changed after it was saved">⚠ changed</span>'}</td>
    <td>${countFrom(c.r).done} / ${countFrom(c.r).lessons}</td><td>${countFrom(c.r).stars}</td>${c.r.modules.map(cell).join('')}<td>${escHtml(stuck(c))}</td><td>${escHtml(c.r.learner.lastVisit || '')}</td></tr>`).join('');
  box.innerHTML = `<div class="wz-card-frame" style="max-width:none;">
    <div class="wz-head"><button class="lv-btn lv-btn-sm" onclick="switchView('taccounts')">◄ Accounts</button><span class="trainer-tag">Trainer</span><strong>Results files</strong></div>
    <div class="wz-body">
      <p class="wz-lead" style="margin-top:0;">Trainees who work without an account can save a results file from the Course page (<strong>Save my results</strong>) and send it to you. Open all of them here to see them side by side.</p><p class="hidden">Each trainee saves a results file from the Course page (<strong>Save my results</strong>) and sends it to you. Open all of them here to see the class side by side.</p>
      <div class="wz-drop" ondragover="event.preventDefault()" ondrop="classDrop(event)" onclick="classPick()" role="button" tabindex="0">Drop results files here, or <u>choose files</u> (you can pick several)</div>
      <input id="cls-file" type="file" accept=".json,application/json" multiple class="hidden" onchange="classFiles(this.files); this.value=''"/>
      <div class="wz-row" style="margin:10px 0;">${CLASS.length || (typeof liveEntries === 'function' && liveEntries().length) ? `<button class="lv-btn lv-btn-sm" onclick="classSaveCsv()">Save class summary (.csv)</button><button class="lv-btn lv-btn-sm" onclick="classClear()">Clear list</button>` : ''}</div>
      ${CLASS.length ? `<div style="overflow-x:auto;"><table class="wz-table cls-table"><thead><tr><th>Trainee</th><th>Done</th><th>★</th>${mods.map(m => `<th title="${escHtml(m.title)}">M${escHtml(m.num)}</th>`).join('')}<th>Needs a look</th><th>Last visit</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="wz-tip">★ = done without help. "Needs a look" lists lessons still in progress, or with 3+ hints or 2+ quiz misses. Click a name for every lesson.</p>` : '<p class="wz-tip">No files opened yet.</p>'}
      <div class="trainer-note" style="margin-top:12px;"><span class="trainer-tag">Privacy</span><span>Files opened here stay on this PC and are forgotten when you close the app. Nothing is uploaded. A results file can be edited by hand; "⚠ changed" means it no longer matches its check value.</span></div>
    </div></div>`;
}
window.renderClassResults = renderClassResults;
