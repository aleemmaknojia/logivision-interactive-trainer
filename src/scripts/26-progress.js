// ================== PROGRESS PAGE (plan §3.5, P3.6; supervisor report fields Q13) ==================
// One page per student: per-module results, "with help" count, tickets, module checks, Daily 5,
// optional "seen on the job" notes, and "How the real system differs" cards. Print = one page; Save = JSON.

// Drafted from the 2007 manuals the trainer follows; the supervisor replaces these with real site experience.
const REAL_DIFFERS = {
  M1: ['Key layouts are set per store in PosSetup: keys can sit in other places or have other names, and some lanes are keyboard-only.', 'The trainer\'s items and prices are made up. A real store has thousands of items, often with scanned barcodes only.'],
  M2: ['Which keys need a manager, and whether [Price Modify] also updates the back office, depend on how the store was set up.', 'Refund and pickup limits, and receipt wording, vary by store.'],
  M3: ['A store with several lanes needs every change on every lane: check more than one lane.', 'Many sites send changes on a schedule (Tasks) as well as by hand. Newer versions may have different Maintenance screens.'],
  M4: ['Report layouts, the float and which media are declared differ by store. Some stores count the drawer in the office.', 'End-of-day steps are often run by the store manager; you support them over the phone.'],
  M5a: ['There is no Trainer button on site: you check cables and switches, ping the lane PC, and see whether L-POS is running.', 'Licence, hardware-key and demo questions always go to your supervisor.']
};

function seenNotes() { return lessonResult('_seen'); }
window.saveSeenNote = function(mid) {
  const v = id => ((document.getElementById(`seen-${id}-${mid}`) || {}).value || '').trim();
  const note = { date: v('date'), site: v('site'), what: v('what') };
  const all = Object.assign({}, seenNotes()); if (note.what || note.site) all[mid] = note; else delete all[mid];
  state.learning.results._seen = all; saveState();
  showToast(note.what || note.site ? 'Saved. It will be on your printed report for your supervisor to initial.' : 'Note removed.');
  renderProgressPage();
};

function moduleSummary(m) {
  const ls = (m.lessons || []).filter(l => !l.optional && l.kind !== 'check');
  const check = (m.lessons || []).find(l => l.kind === 'check');
  const done = ls.filter(l => lessonDone(l.id)), cr = check ? lessonResult(check.id) : {};
  return {
    id: m.id, num: m.num, title: m.title,
    lessons: ls.length, done: done.length, stars: done.filter(l => !lessonResult(l.id).help).length,
    withHelp: done.filter(l => lessonResult(l.id).help).length,
    tickets: ls.filter(l => l.kind === 'ticket').length, ticketsDone: ls.filter(l => l.kind === 'ticket' && lessonDone(l.id)).length,
    check: check ? { id: check.id, quizBest: typeof cr.examBest === 'number' ? Math.round(cr.examBest * 100) : null, quizPassed: !!cr.examPassed, practical: !!cr.done, tries: cr.examTries || 0 } : null,
    complete: check ? !!cr.done : ls.length > 0 && done.length === ls.length,
    seen: seenNotes()[m.id] || null
  };
}
function progressSummary() {
  const mods = COURSE.filter(m => m.lessons && !m.stretch).map(moduleSummary);
  const d = lessonResult('_daily');
  return { mods, daily: { count: d.count || 0, streak: d.streak || 0, last: d.last || '' },
    totals: ['lessons', 'done', 'stars', 'withHelp', 'tickets', 'ticketsDone'].reduce((o, k) => (o[k] = mods.reduce((a, m) => a + m[k], 0), o), {}),
    checks: mods.filter(m => m.check).length, checksPassed: mods.filter(m => m.check && m.check.practical).length };
}

function renderProgressPage() {
  const box = document.getElementById('progress-page'); if (!box) return;
  const p = progressSummary(), l = state.learner || {};
  // Same count as the sidebar, Home and Course: required lessons, tickets and module checks (coreLesson).
  const req = ALL_LESSONS.filter(coreLesson), reqDone = req.filter(x => lessonDone(x.id)).length;
  const modProg = id => moduleProgress(COURSE.find(c => c.id === id) || {});
  const tile = (n, label, sub) => `<div class="pg-tile"><div class="pg-num">${n}</div><div class="pg-label">${label}</div>${sub ? `<div class="pg-sub">${sub}</div>` : ''}</div>`;
  const checkCell = m => !m.check ? '<span class="pg-muted">No check</span>'
    : `${m.check.quizBest === null ? '<span class="pg-muted">Quiz not taken</span>' : `Quiz ${m.check.quizBest}%${m.check.quizPassed ? ' ✓' : ''}`} · ${m.check.practical ? 'Practical ✓' : '<span class="pg-muted">Practical to do</span>'}`;
  box.innerHTML = `
    <div class="card pg-head">
      <div><h2 class="card-title u-text-lg">${escHtml(l.name || 'Your report')}</h2>
        <p class="card-desc">${l.startedAt ? `Started ${escHtml(l.startedAt)} · ` : ''}${l.track === 'core+support' ? 'Core + support stretch' : 'Core track'}. A module is complete when its module check is passed: the quiz (80 %) and the practical with no hints.</p></div>
      <div class="pg-actions"><button class="lv-btn lv-btn-primary" onclick="printCertificate()">Print my report</button><button class="lv-btn" onclick="saveResultsFile()">Save results file</button><button class="lv-btn trainer-only" onclick="openClassResults()" title="For trainers: open many trainees' results files">Trainer: class results</button></div>
    </div>
    <div class="pg-tiles">
      ${tile(`${reqDone} / ${req.length}`, 'Required lessons done', 'Lessons, tickets and module checks')}
      ${tile(p.totals.stars, 'Done without help', `${p.totals.withHelp} with Hint or Show me`)}
      ${tile(`${p.totals.ticketsDone} / ${p.totals.tickets}`, 'Tickets solved')}
      ${tile(`${p.checksPassed} / ${p.checks}`, 'Module checks passed')}
      ${tile(p.daily.count, 'Daily 5 done', p.daily.streak > 1 ? `${p.daily.streak} days in a row` : '')}
    </div>
    <div class="card"><table class="pg-table"><thead><tr><th>Module</th><th>Lessons</th><th>With help</th><th>Module check</th><th>Status</th></tr></thead><tbody>
      ${p.mods.map(m => `<tr><td>Module ${escHtml(String(m.num))}: ${escHtml(m.title)}</td><td>${modProg(m.id).total ? modProg(m.id).done + " / " + modProg(m.id).total : "<span class=\"pg-muted\">-</span>"}</td><td>${m.withHelp}</td><td>${checkCell(m)}</td>
        <td>${m.complete ? '<span class="badge badge-ok">Complete</span>' : m.done || (m.check && (m.check.tries || m.check.quizPassed)) ? '<span class="badge badge-blue">In progress</span>' : '<span class="badge">Not started</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <h2 class="dash-h" style="margin-top:18px;">Per module: on a real site, and seen on the job</h2>
    <div class="pg-mods">${p.mods.filter(m => REAL_DIFFERS[m.id]).map(m => `<details class="card pg-mod"${m.done ? '' : ''}>
      <summary><strong>Module ${escHtml(String(m.num))}: ${escHtml(m.title)}</strong>${m.seen ? ' <span class="badge badge-ok">seen on the job</span>' : ''}</summary>
      <div class="rail-label u-mt8">How the real system differs <span class="draft-tag" title="Drafted for the trainer; the supervisor will replace it with real support experience">draft</span></div>
      <ul class="rail-list">${REAL_DIFFERS[m.id].map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
      <div class="rail-label">Seen on the job (optional)</div>
      <p class="card-desc" style="margin:2px 0 6px;">If you did this at a customer site with a colleague, write one line. Your supervisor initials it on the printed report. It is never needed to pass.</p>
      <div class="pg-seen">
        <input id="seen-date-${m.id}" class="lv-input" type="date" aria-label="Date" value="${escHtml((m.seen || {}).date || '')}"/>
        <input id="seen-site-${m.id}" class="lv-input" placeholder="Site (store name)" aria-label="Site" value="${escHtml((m.seen || {}).site || '')}"/>
        <input id="seen-what-${m.id}" class="lv-input" placeholder="What you did" aria-label="What you did" value="${escHtml((m.seen || {}).what || '')}"/>
        <button class="lv-btn lv-btn-sm" onclick="saveSeenNote('${m.id}')">Save</button>
      </div></details>`).join('')}</div>`;
}
window.renderProgressPage = renderProgressPage;
