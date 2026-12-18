// ================== TRAINER AND ADMIN VIEWS ==================
// Trainers monitor the class; they do not take the course. Pages: Class (who needs a look now), Lessons (where the class
// struggles), Accounts, Preview course (answer keys, the store as a throwaway sandbox). The setup admin: trainer accounts only.
// Data: the class list from the server (clsLive in 19-class.js, refreshed every 15 s). Each student's summary is the
// results body from buildResults() (18-results.js), with per-lesson startedAt / updatedAt and the lesson open now.
const TV = { filter: 'all', open: null, drawer: null, drawerFrom: null, stuckSeen: -1 };
const STUCK_MIN = 10, STUCK_FACTOR = 2.5, STALE_DAYS = 2, AWAY_DAYS = 3, ONLINE_S = 150;

// ---------- Reading a student ----------
function tvNow() { return clsLive.now ? new Date(clsLive.now) : new Date(); }
function tvMinutes(fromIso, now) { return fromIso ? Math.max(0, Math.round((now - new Date(fromIso)) / 60000)) : 0; }
// Required and optional (stretch) lessons together: stuck and needs-a-look cover both; the totals (countFrom) stay required-only.
function tvLessons(s) { return s && s.modules ? s.modules.concat(s.stretch || []).flatMap(m => m.lessons) : []; }
function tvModName(m) { return m.id === 'MC' || m.num === '★' ? 'Capstone' : 'Module ' + m.num; }
function tvDone(x) { return x.status === 'star' || x.status === 'help'; }
// Why a finished or open lesson deserves a look later (not an emergency).
function tvLookReasons(x, now) {
  const r = [];
  if (x.status === 'help') r.push('finished with help');
  if (x.hints >= 3) r.push(x.hints + ' hints');
  if (x.quizMisses >= 2) r.push(x.quizMisses + ' quiz misses');
  if (x.status === 'progress' && x.updatedAt && (now - new Date(x.updatedAt)) / 86400000 > STALE_DAYS) r.push(`left open ${Math.floor((now - new Date(x.updatedAt)) / 86400000)} days`);
  return r;
}
function studentInfo(a) {
  const now = tvNow(), s = a.summary && a.summary.modules ? a.summary : null;
  const seenS = a.lastSeen ? (now - new Date(a.lastSeen)) / 1000 : Infinity;
  const info = { a, s, online: seenS < ONLINE_S, seenS, awayDays: a.lastSeen ? seenS / 86400 : 0,   // never signed in shows as "Not signed in yet", not as away
    t: s ? countFrom(s) : null, cur: null, stuck: null, look: [] };
  if (!s) return info;
  const byId = {}; tvLessons(s).forEach(x => { byId[x.id] = x; });
  if (s.current && byId[s.current.id] && byId[s.current.id].status === 'progress') {
    const x = byId[s.current.id], lesson = lessonById(x.id), min = tvMinutes(s.current.since, now);
    info.cur = { id: x.id, title: x.title, min, x };
    // Stuck now: the student is here, the lesson is open, and it has gone on too long or needed many hints / quiz tries.
    if (info.online) {
      const limit = Math.max(STUCK_MIN, Math.round(STUCK_FACTOR * ((lesson && lesson.minutes) || 6))), why = [];
      if (min >= limit) why.push(`${min} min`);
      if (x.hints >= 3) why.push(`${x.hints} hints`);
      if (x.quizMisses >= 2) why.push(`${x.quizMisses} quiz misses`);
      if (why.length) info.stuck = { id: x.id, title: x.title, min, why };
    }
  }
  tvLessons(s).forEach(x => { if (info.stuck && info.stuck.id === x.id) return; const r = tvLookReasons(x, now); if (r.length) info.look.push({ id: x.id, title: x.title, r }); });
  return info;
}
function tvStudents() { return (clsLive.accounts || []).filter(a => a.role === 'student').map(studentInfo); }
function tvStatusText(i) {
  const a = i.a;
  if (a.mustChange && !a.lastSeen) return 'Not signed in yet';
  if (i.online) return 'Online';
  return a.lastSeen ? 'Seen ' + ago(a.lastSeen, clsLive.now) : 'Never signed in';
}
function tvSort(list) {
  const rank = i => i.stuck ? 0 : i.look.length ? 1 : 2;
  return list.sort((x, y) => rank(x) - rank(y) || String(x.a.name).localeCompare(String(y.a.name)));
}
function tvUpdatedHtml() {
  if (clsLive.error) {
    const when = clsLive.okAt ? clsLive.okAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    return `<span class="tv-updated warn" role="status">⚠ Not updated${when ? ' since ' + when : ''}</span>`;
  }
  if (!clsLive.okAt) return '<span class="tv-updated">Loading…</span>';
  const s = Math.max(0, Math.round((Date.now() - clsLive.okAt) / 1000));
  return `<span class="tv-updated" id="tv-updated">Updated ${s < 5 ? 'just now' : s + ' s ago'}</span>`;
}
function tvErrorBanner() {
  if (!clsLive.error) return '';
  const msg = clsLive.error === 'offline' ? "<strong>Can't reach the class server.</strong> Showing the last data; it updates again by itself when the server is back." : `<strong>${escHtml(clsLive.error)}</strong>`;
  return `<div class="tv-banner" role="alert">⚠ <span>${msg}</span></div>`;
}
function tvProgressHtml(i) {
  if (!i.s) return '<span class="tv-cur">No progress yet</span>';
  const segs = i.s.modules.map(m => { const d = m.lessons.filter(tvDone).length, n = m.lessons.length, pct = n ? Math.round(100 * d / n) : 0;
    return `<span class="tv-seg ${n && d === n ? 'full' : ''}" title="${escHtml(tvModName(m))}: ${d} of ${n} done"><i style="width:${pct}%"></i></span>`; }).join('');
  const cap = capstoneText(i.s), opt = stretchCount(i.s);
  const extra = [cap ? `<span class="tv-flag cap" title="Capstone passed">🎓 ${escHtml(cap.split(' (')[0])}</span>` : '', opt.done ? `<span title="Optional (stretch) lessons done: not part of the course total">+${opt.done} optional</span>` : ''].filter(Boolean).join(' ');
  return `<span class="tv-prog"><span class="tv-segs" aria-hidden="true">${segs}</span><span class="tv-prog-txt">${i.t.done} / ${i.t.lessons} done</span>${extra ? `<span class="tv-user">${extra}</span>` : ''}</span>`;
}
function tvFlagsHtml(i) {
  const f = [];
  if (i.stuck) f.push(`<span class="tv-flag stuck">⚠ Stuck · ${escHtml(i.stuck.why.join(' · '))}</span>`);
  if (i.look.length) f.push(`<span class="tv-flag look" title="${escHtml(i.look.map(l => l.id + ': ' + l.r.join(', ')).join('\n'))}">◆ Needs a look · ${i.look.length} lesson${i.look.length > 1 ? 's' : ''}</span>`);
  if (i.a.mustChange) f.push(`<span class="tv-flag pw">🔑 ${i.a.lastSeen ? 'Must change password' : 'Temporary password'}</span>`);
  return f.join(' ');
}

// ---------- Class (landing page) ----------
const TV_FILTERS = [
  ['all', 'All', () => true],
  ['look', 'Needs a look', i => i.stuck || i.look.length],
  ['offline', 'Offline', i => !i.online],
  ['away', `Not seen ${AWAY_DAYS}+ days`, i => i.awayDays >= AWAY_DAYS]
];
window.tvFilter = function(f) { TV.filter = f; renderClassPage(); };
function renderClassPage() {
  const box = document.getElementById('t-class'); if (!box) return;
  const all = tvStudents(), list = tvSort(all.filter((TV_FILTERS.find(f => f[0] === TV.filter) || TV_FILTERS[0])[2]));
  const stuck = tvSort(all.filter(i => i.stuck)), loaded = clsLive.accounts !== null;
  const focusUser = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.user : null;
  const chips = TV_FILTERS.map(f => `<button type="button" class="tv-chip" aria-pressed="${TV.filter === f[0]}" onclick="tvFilter('${f[0]}')">${f[1]}<b>${all.filter(f[2]).length}</b></button>`).join('');
  let body;
  if (!loaded) body = `<table class="tv-table" aria-busy="true"><tbody>${'<tr><td colspan="6"><span class="tv-cur">Loading the class…</span></td></tr>'}</tbody></table>`;
  else if (!all.length) body = `<p class="tv-quiet">No students yet. Add them in Accounts, then send each one their login slip.</p><p><button class="lv-btn lv-btn-primary" onclick="switchView('taccounts'); openAddMany()">Add students</button></p>`;
  else {
    const rows = list.map(i => `<tr class="tv-row" tabindex="0" data-user="${escHtml(i.a.username)}" onclick="openStudentDrawer('${escHtml(i.a.username)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); openStudentDrawer('${escHtml(i.a.username)}')}" aria-label="${escHtml(i.a.name)}: open details">
      <td><div class="tv-name">${escHtml(i.a.name)}</div><div class="tv-user">${escHtml(i.a.username)}</div></td>
      <td><span class="tv-st ${i.online ? 'on' : ''}">${escHtml(tvStatusText(i))}</span></td>
      <td class="hide-sm">${i.cur ? `<span class="tv-cur">${escHtml(i.cur.id)} ${escHtml(i.cur.title)}<br/>on it ${i.cur.min} min</span>` : '<span class="tv-cur">–</span>'}</td>
      <td>${tvProgressHtml(i)}</td>
      <td class="num hide-sm">${i.t ? '★ ' + i.t.stars : ''}</td>
      <td><span class="tv-flags">${tvFlagsHtml(i)}</span></td></tr>`).join('');
    const calm = !stuck.length && !all.some(i => i.look.length) ? `<p class="tv-quiet">Everyone's on track. Nobody needs a look right now.</p>` : '';
    body = `${calm}${list.length ? `<div class="u-scroll-x"><table class="tv-table ${clsLive.error ? 'tv-stale' : ''}"><caption class="sr-only">Students, those who need a look first</caption>
      <thead><tr><th scope="col">Student</th><th scope="col">Status</th><th scope="col" class="hide-sm">Current lesson</th><th scope="col">Progress</th><th scope="col" class="num hide-sm">Stars</th><th scope="col">Flags</th></tr></thead>
      <tbody>${rows}</tbody></table></div>` : '<p class="tv-quiet">Nobody matches this filter.</p>'}`;
  }
  const strip = stuck.length ? `<div class="tv-card"><div class="tv-head"><h2>⚠ Stuck now <span class="tv-user">(${stuck.length})</span></h2><span class="tv-lead u-m0">Online, in a lesson for a long time or using many hints or quiz tries.</span></div>
    <div class="tv-stuck">${stuck.map(i => `<button type="button" class="tv-stuck-card" onclick="openStudentDrawer('${escHtml(i.a.username)}')"><span class="n">${escHtml(i.a.name)}</span><span class="l">${escHtml(i.stuck.id)} ${escHtml(i.stuck.title)}</span><span class="m">⚠ ${escHtml(i.stuck.why.join(' · '))}</span></button>`).join('')}</div></div>` : '';
  box.innerHTML = `${tvErrorBanner()}${strip}<div class="tv-card">
    <div class="tv-head"><h2>Students <span class="tv-user">(${all.length} student${all.length === 1 ? '' : 's'}${clsLive.counts ? ', ' + all.filter(i => i.online).length + ' online' : ''})</span></h2>
      <span class="tv-head-right">${tvUpdatedHtml()}<button class="lv-btn lv-btn-sm" onclick="loadLive()">Refresh</button></span></div>
    <div class="tv-chips" role="group" aria-label="Show">${chips}</div>
    ${body}</div>`;
  if (focusUser) { const row = box.querySelector(`tr[data-user="${CSS.escape(focusUser)}"]`); if (row) row.focus({ preventScroll: true }); }
}

// ---------- Student drawer ----------
window.openStudentDrawer = function(username) {
  TV.drawer = username; TV.drawerFrom = document.activeElement;
  renderStudentDrawer();
  document.getElementById('t-drawer-back').classList.remove('hidden');
  const d = document.getElementById('t-drawer'); d.classList.remove('hidden'); d.focus();
};
window.closeStudentDrawer = function(quiet) {
  const d = document.getElementById('t-drawer'); if (!d || d.classList.contains('hidden')) { TV.drawer = null; return; }
  d.classList.add('hidden'); document.getElementById('t-drawer-back').classList.add('hidden'); TV.drawer = null;
  if (!quiet && TV.drawerFrom && document.contains(TV.drawerFrom)) TV.drawerFrom.focus();
  else if (!quiet && TV.drawerFrom && TV.drawerFrom.dataset && TV.drawerFrom.dataset.user) { const row = document.querySelector(`tr[data-user="${CSS.escape(TV.drawerFrom.dataset.user)}"]`); if (row) row.focus(); }
};
function renderStudentDrawer() {
  const d = document.getElementById('t-drawer'); if (!d || !TV.drawer) return;
  const a = (clsLive.accounts || []).find(x => x.username === TV.drawer);
  if (!a) { d.innerHTML = `<div class="t-drawer-head"><h2 id="t-drawer-title">Account removed</h2><button class="lv-btn lv-btn-sm" onclick="closeStudentDrawer()">Close</button></div>`; return; }
  const i = studentInfo(a), now = tvNow(), sym = { star: '★', help: '●', progress: '◐', new: '○' }, label = { star: 'Done', help: 'Done with help', progress: 'In progress', new: 'Not started' };
  const modTable = m => `<div class="t-mod"><h3>${escHtml(tvModName(m))}${m.id === 'MC' ? '' : ': ' + escHtml(m.title)} · ${m.lessons.filter(tvDone).length} / ${m.lessons.length}</h3>
    <table class="wz-table"><thead><tr><th><span class="sr-only">Status</span></th><th>Lesson</th><th>Finished</th><th>Tries</th><th>Hints</th><th>Quiz misses</th></tr></thead><tbody>${m.lessons.map(x => {
      const why = i.stuck && i.stuck.id === x.id ? ['stuck now: ' + i.stuck.why.join(', ')] : tvLookReasons(x, now);
      return `<tr><td title="${label[x.status]}" aria-label="${label[x.status]}">${sym[x.status] || ''}</td><td>${escHtml(x.id)} ${escHtml(x.title)}${why.length ? `<div class="tv-user" style="color:var(--warn);">⚠ ${escHtml(why.join(', '))}</div>` : ''}</td><td>${escHtml(x.doneAt || '')}</td><td>${x.attempts || ''}</td><td>${x.hints || ''}</td><td>${x.quizMisses || ''}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  const cap = i.s && i.s.capstone && i.s.capstone.done ? i.s.capstone : null, opt = i.s ? (i.s.stretch || []).filter(m => m.lessons.some(x => x.status !== 'new')) : [];
  const capHtml = cap ? `<div class="tv-banner ok"><span>🎓 <strong>Capstone: ${escHtml(cap.grade)}</strong> on ${escHtml(cap.doneAt || '')} · ${cap.track === 'core+support' ? 'core + support track' : 'core track'} · quiz ${cap.quizBest === null ? '–' : cap.quizBest + ' %'} · ${cap.tries === 1 ? 'first try' : cap.tries + ' tries'}${cap.minutes ? ' · ' + cap.minutes + ' min' : ''}</span></div>` : '';
  const mods = i.s ? capHtml + i.s.modules.map(modTable).join('')
      + (opt.length ? `<h3 class="t-opt-head">Optional (stretch) modules · not part of the course total</h3>${opt.map(modTable).join('')}` : '')
    : '<p class="tv-quiet">No progress yet: this student has not opened a lesson.</p>';
  d.innerHTML = `<div class="t-drawer-head"><div><h2 id="t-drawer-title">${escHtml(a.name)}</h2><div class="tv-user">${escHtml(a.username)} · <span class="tv-st ${i.online ? 'on' : ''}">${escHtml(tvStatusText(i))}</span></div>
      ${i.t ? `<div class="tv-lead">${i.t.done} of ${i.t.lessons} lessons done · ★ ${i.t.stars}${i.s.totals ? ` · tickets ${i.s.totals.ticketsDone}/${i.s.totals.tickets}` : ''}${stretchCount(i.s).done ? ` · optional ${stretchText(i.s)}` : ''}</div>` : ''}
      ${i.cur ? `<div class="tv-lead">Now: ${escHtml(i.cur.id)} ${escHtml(i.cur.title)}, on it ${i.cur.min} min</div>` : ''}</div>
      <button class="lv-btn lv-btn-sm" onclick="closeStudentDrawer()" aria-label="Close details">✕</button></div>
    <div class="t-drawer-body">${i.stuck ? `<div class="tv-banner">⚠ <span><strong>Stuck now</strong> on ${escHtml(i.stuck.id)} ${escHtml(i.stuck.title)}: ${escHtml(i.stuck.why.join(' · '))}. <button class="lv-btn lv-btn-sm" onclick="closeStudentDrawer(true); previewLesson('${escHtml(i.stuck.id)}')">Answer key</button></span></div>` : ''}${mods}
      <p class="wz-tip">★ done without help · ● done with help · ◐ in progress · ○ not started</p></div>
    <div class="t-drawer-foot"><button class="lv-btn" onclick="tvResetAsk('${escHtml(a.username)}')">Reset password</button><button class="lv-btn lv-btn-danger" onclick="closeStudentDrawer(true); classRemoveAsk('${escHtml(a.username)}')">Remove account</button></div>`;
}
document.addEventListener('keydown', e => {
  const d = document.getElementById('t-drawer'); if (!d || d.classList.contains('hidden')) return;
  if (!document.getElementById('sim-modal').classList.contains('hidden')) return;   // a confirm is open on top
  if (e.key === 'Escape') { e.preventDefault(); closeStudentDrawer(); return; }
  if (e.key !== 'Tab') return;
  const f = [...d.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === d)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

// ---------- Lessons: where the class struggles ----------
window.tvOpenLesson = function(id) { TV.open = TV.open === id ? null : id; renderLessonsPage(); };
function renderLessonsPage() {
  const box = document.getElementById('t-lessons'); if (!box) return;
  const students = tvStudents(), n = students.length, now = tvNow();
  const rows = ALL_LESSONS.filter(l => !l.optional && l.kind !== 'tour').map(l => {
    const per = students.map(i => ({ i, x: tvLessons(i.s).find(x => x.id === l.id) })).map(p => Object.assign(p, { why: p.x ? tvLookReasons(p.x, now) : [] }));
    const done = per.filter(p => p.x && tvDone(p.x)), started = per.filter(p => p.x && p.x.status !== 'new');
    const stuck = per.filter(p => p.i.stuck && p.i.stuck.id === l.id), strug = per.filter(p => (p.i.stuck && p.i.stuck.id === l.id) || p.why.length);
    const hints = started.length ? started.reduce((t, p) => t + (p.x.hints || 0), 0) / started.length : 0;
    const misses = per.reduce((t, p) => t + (p.x ? p.x.quizMisses || 0 : 0), 0);
    return { l, done: done.length, stars: done.filter(p => p.x.status === 'star').length, started: started.length, notStarted: n - started.length, stuck, strug, hints, misses,
      score: stuck.length * 100 + strug.length * 10 + hints * 3 + misses };
  }).sort((a, b) => b.score - a.score || a.l.id.localeCompare(b.l.id, undefined, { numeric: true }));
  const table = rows.map(r => `<tr class="tv-row" tabindex="0" aria-expanded="${TV.open === r.l.id}" onclick="tvOpenLesson('${r.l.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); tvOpenLesson('${r.l.id}')}">
      <td><div class="tv-name">${r.l.kind === 'ticket' ? '<span class="badge badge-warn">ticket</span> ' : ''}${escHtml(r.l.id)} ${escHtml(r.l.title)}</div><div class="tv-user">${escHtml(tvModName(r.l.module))}${r.l.module.stretch ? ' · optional' : ''} · ${r.l.minutes} min</div></td>
      <td><span class="tv-bar" aria-hidden="true"><i style="width:${n ? Math.round(100 * r.done / n) : 0}%"></i></span>${r.done} / ${n}</td>
      <td class="num hide-sm">${r.done ? Math.round(100 * r.stars / r.done) + '%' : '–'}</td>
      <td class="num">${r.started ? r.hints.toFixed(1) : '–'}</td>
      <td class="num hide-sm">${r.misses || '–'}</td>
      <td>${r.stuck.length ? `<span class="tv-flag stuck">⚠ ${r.stuck.length} stuck</span> ` : ''}${r.strug.length - r.stuck.length > 0 ? `<span class="tv-flag look">◆ ${r.strug.length - r.stuck.length} to review</span>` : ''}</td>
      <td class="num hide-sm">${r.notStarted}</td></tr>
    ${TV.open === r.l.id ? `<tr class="tv-expand"><td colspan="7">${r.strug.length ? `<div class="tv-who">${r.strug.map(p => `<span>${escHtml(p.i.a.name)}: ${escHtml(p.i.stuck && p.i.stuck.id === r.l.id ? 'stuck now, ' + p.i.stuck.why.join(', ') : p.why.join(', '))}</span>`).join('')}</div>` : '<span class="tv-cur">Nobody is struggling with this lesson.</span>'}
      <p style="margin:8px 0 0;"><button class="lv-btn lv-btn-sm" onclick="event.stopPropagation(); previewLesson('${r.l.id}')">Answer key</button></p></td></tr>` : ''}`).join('');
  box.innerHTML = `${tvErrorBanner()}<div class="tv-card"><div class="tv-head"><h2>By lesson</h2><span class="tv-head-right">${tvUpdatedHtml()}<button class="lv-btn lv-btn-sm" onclick="loadLive()">Refresh</button></span></div>
    <p class="tv-lead">Hardest first: students stuck now, then lessons finished with help, many hints or quiz misses. Click a lesson to see who struggles with it. Use it to plan what to re-teach.</p>
    ${!n && clsLive.accounts ? '<p class="tv-quiet">No students yet. This page fills in as they work through the lessons.</p><p><button class="lv-btn lv-btn-primary" onclick="switchView(\'taccounts\'); openAddMany()">Add students</button></p>' : `<div class="u-scroll-x"><table class="tv-table"><caption class="sr-only">Lessons, hardest first</caption><thead><tr><th scope="col">Lesson</th><th scope="col">Finished</th><th scope="col" class="num hide-sm">Without help</th><th scope="col" class="num">Avg hints</th><th scope="col" class="num hide-sm">Quiz misses</th><th scope="col">Needs attention</th><th scope="col" class="num hide-sm">Not started</th></tr></thead><tbody>${table}</tbody></table></div>`}</div>`;
}

// ---------- Accounts (trainers) and Trainer accounts (admin) ----------
function tvAccountsTable(list, admin) {
  if (!list.length) return `<p class="tv-quiet">${admin ? 'No trainer accounts yet. Click <strong>+ Add trainer</strong>, then send the trainer their login slip. Trainers add the students.' : 'No accounts yet.'}</p>`;
  const roleTxt = { student: 'Student', trainer: '🎓 Trainer', admin: '🛡 Admin' };
  const rows = list.map(a => {
    const me = a.username === CLS.username, st = a.mustChange ? (a.lastSeen ? 'Must change password' : 'Not signed in yet') : a.lastSeen ? (ago(a.lastSeen, clsLive.now) === 'online' ? 'Online' : 'Seen ' + ago(a.lastSeen, clsLive.now)) : 'Never signed in';
    // Resets and removals: the admin does them for trainers; a trainer for students only (the server enforces the same rule).
    const canReset = (CLS.role === 'admin' && a.role === 'trainer') || (CLS.role === 'trainer' && a.role === 'student');
    const resetBtn = canReset ? `<button class="lv-btn lv-btn-sm" onclick="tvResetAsk('${escHtml(a.username)}')">Reset password</button> ` : a.role === 'trainer' ? `<span class="tv-user" title="Only the admin account can reset or remove a trainer">Admin only</span>` : '';
    const act = me ? '<span class="tv-user">You</span>' : a.role === 'admin' ? '' : `${resetBtn}${canReset ? `<button class="lv-btn lv-btn-sm lv-btn-danger" onclick="classRemoveAsk('${escHtml(a.username)}')">Remove</button>` : ''}`;
    return `<tr><td><div class="tv-name">${escHtml(a.name)}</div><div class="tv-user">${escHtml(a.username)}</div></td><td>${roleTxt[a.role] || escHtml(a.role)}</td><td><span class="tv-st ${st === 'Online' ? 'on' : ''}">${escHtml(st)}</span></td><td class="hide-sm">${escHtml((a.createdAt || '').slice(0, 10))}</td><td style="white-space:nowrap; text-align:right;">${act}</td></tr>`;
  }).join('');
  return `<div class="u-scroll-x"><table class="tv-table"><thead><tr><th scope="col">Account</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col" class="hide-sm">Created</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function renderAccountsPage() {
  const box = document.getElementById('t-accounts'); if (!box) return;
  const list = (clsLive.accounts || []).slice().sort((a, b) => (a.role === b.role ? 0 : a.role === 'trainer' ? -1 : 1) || String(a.name).localeCompare(String(b.name)));
  box.innerHTML = `${tvErrorBanner()}<div class="tv-card"><div class="tv-head"><h2>All accounts <span class="tv-user">(${list.filter(a => a.role === 'student').length} students, ${list.filter(a => a.role === 'trainer').length} trainers)</span></h2>
      <span class="tv-head-right"><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="openAddMany()">+ Add students</button><button class="lv-btn lv-btn-sm" onclick="openAddAccount()">+ Add one account</button></span></div>
    <p class="tv-lead">New accounts get a temporary password and a login slip to send. They choose their own password the first time they sign in.</p>
    ${clsLive.accounts === null ? '<p class="tv-quiet">Loading…</p>' : tvAccountsTable(list, false)}</div>
    <div class="tv-card"><h2>Records</h2><p class="tv-lead">A class summary for the practicum records (one row per student, per-module progress).</p>
      <p style="display:flex; gap:8px; flex-wrap:wrap; margin:10px 0 0;"><button class="lv-btn lv-btn-sm" onclick="classSaveCsv()" ${liveEntries().length ? '' : 'disabled title="Ready once students have started the course"'}>Save class summary (.csv)</button><button class="lv-btn lv-btn-sm" onclick="openResultsFiles()">Open results files…</button></p></div>`;
}
window.tvResetAsk = function(username) {
  const a = (clsLive.accounts || []).find(x => x.username === username) || { name: username };
  closeStudentDrawer(true);
  openModal('Reset password?', `<p class="u-mt0">Give <strong>${escHtml(a.name)}</strong> (${escHtml(username)}) a new temporary password? Their old password stops working and they are signed out everywhere.</p>
    <div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-primary" onclick="classReset('${escHtml(username)}')">Reset password</button></div>`);
};
// Several students at once: one per line, "Full Name" or "Full Name, username". Then one page of login slips to print or copy.
window.openAddMany = function() {
  openModal('Add students', `<form onsubmit="event.preventDefault(); tvAddMany()" class="lv-stack">
    <label class="field-label">One student per line: <em>Full name</em>, or <em>Full name, username</em>
      <textarea id="acc-many" class="lv-textarea" rows="8" placeholder="Sam Rivera&#10;Jordan Lee, jlee"></textarea></label>
    <div id="cls-msg" role="alert"></div>
    <div class="lv-actions"><button type="button" class="lv-btn" onclick="closeModal()">Cancel</button><button type="submit" class="lv-btn lv-btn-primary" id="acc-many-go">Create accounts</button></div></form>`);
  setTimeout(() => { const f = document.getElementById('acc-many'); if (f) f.focus(); }, 50);
};
let tvSlips = [];
window.tvAddMany = async function() {
  const lines = document.getElementById('acc-many').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) return clsMsg('Type at least one name.');
  const go = document.getElementById('acc-many-go'); go.disabled = true; go.textContent = 'Creating…';
  const made = [], failed = [];
  for (const line of lines) {
    const parts = line.split(','), name = parts[0].trim(), username = (parts[1] || name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 32);
    const r = await classApi('accounts', 'POST', { name, username, role: 'student' });
    if (r.ok) made.push(r.data); else failed.push(`${line}: ${r.data.error || 'could not create'}`);
  }
  tvSlips = made; loadLive();
  const slip = d => `Name: ${d.name}\r\nUsername: ${d.username}\r\nTemporary password: ${d.tempPassword}`;
  const web = CLS && CLS.server ? CLS.server : '';
  openModal(`Login slips (${made.length})`, `${failed.length ? `<div class="wz-error" role="alert">Not created:<br/>${failed.map(escHtml).join('<br/>')}</div>` : ''}
    ${made.length ? `<p class="u-mt0">Give each student their slip. Temporary passwords are shown only now; if one is lost, use <strong>Reset password</strong>.</p>
    <pre class="cls-slip" style="max-height:260px; overflow:auto;">${escHtml(made.map(slip).join('\r\n\r\n'))}</pre>` : ''}
    <div class="lv-actions wrap">${made.length ? `<button class="lv-btn" onclick="tvCopySlips()">Copy all</button><button class="lv-btn" onclick="tvPrintSlips('${escHtml(web)}')">Print slips</button>` : ''}<button class="lv-btn lv-btn-primary" onclick="closeModal()">Done</button></div>`);
};
window.tvCopySlips = async function() {
  const t = tvSlips.map(d => `Name: ${d.name}\r\nUsername: ${d.username}\r\nTemporary password: ${d.tempPassword}`).join('\r\n\r\n');
  try { await navigator.clipboard.writeText(t); showToast('Login slips copied.'); } catch (e) { showToast('Select the slips and press Ctrl+C.'); }
};
window.tvPrintSlips = function(web) {
  const w = window.open('', '_blank'); if (!w) return showToast('Allow pop-ups for this site to print the slips.');
  const card = d => `<div class="slip"><h2>LogiVision Training Studio</h2><p>Student account for <b>${escHtml(d.name)}</b></p><table><tr><td>Address</td><td>${escHtml(web || 'the class address')}</td></tr><tr><td>Sign in on</td><td>Student side</td></tr><tr><td>Username</td><td><b>${escHtml(d.username)}</b></td></tr><tr><td>Temporary password</td><td><b>${escHtml(d.tempPassword)}</b></td></tr></table><p class="s">You will choose your own password the first time you sign in.</p></div>`;
  w.document.write(`<!DOCTYPE html><html><head><title>Login slips</title><style>body{font-family:Segoe UI,Arial,sans-serif;margin:20px}.slip{border:1px dashed #999;padding:12px 16px;margin:0 0 14px;page-break-inside:avoid}h2{font-size:15px;margin:0 0 6px}td{padding:2px 12px 2px 0;font-size:14px}.s{font-size:12px;color:#555;margin:8px 0 0}</style></head><body>${tvSlips.map(card).join('')}<script>window.onload=function(){window.print()}<\/script></body></html>`);
  w.document.close();
};

// ---------- Admin: trainer accounts and server status ----------
let tvInfo = null;
async function tvLoadInfo() { const r = await classApi('info', 'GET'); tvInfo = r.ok ? r.data : null; if (currentView === 'admin') renderAdminPage(); }
function renderAdminPage() {
  const box = document.getElementById('t-admin'); if (!box) return;
  if (tvInfo === null) tvLoadInfo();
  const list = (clsLive.accounts || []).filter(a => a.role !== 'student').sort((a, b) => (a.role === 'admin' ? -1 : 1) - (b.role === 'admin' ? -1 : 1) || String(a.name).localeCompare(String(b.name)));
  const c = clsLive.counts || {}, db = clsLive.error ? '⚠ Not reachable' : clsLive.okAt ? '✓ Connected' : 'Checking…';
  box.innerHTML = `${tvErrorBanner()}<div class="tv-card"><div class="tv-head"><h2>Server status</h2><span class="tv-head-right">${tvUpdatedHtml()}</span></div>
      <div class="ta-facts"><div class="ta-fact"><div class="k">Database</div><div class="v">${db}</div></div>
        <div class="ta-fact"><div class="k">Class server</div><div class="v">${tvInfo ? 'Version ' + escHtml(String(tvInfo.v)) : '–'}</div></div>
        <div class="ta-fact"><div class="k">Trainers</div><div class="v">${list.filter(a => a.role === 'trainer').length}</div></div>
        <div class="ta-fact"><div class="k">Students</div><div class="v">${c.students != null ? `${c.students} <span class="tv-user">(${c.online} online)</span>` : '–'}</div></div></div></div>
    <div class="tv-card"><div class="tv-head"><h2>Trainer accounts</h2><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="openAddAccount()">+ Add trainer</button></div>
      <p class="tv-lead">The admin account is for setup: it creates trainer accounts. Trainers then add students and other trainers, and see the class. The admin never sees students.</p>
      ${clsLive.accounts === null ? '<p class="tv-quiet">Loading…</p>' : tvAccountsTable(list, true)}</div>`;
}

// ---------- Preview course ----------
function tvLessonKeyHtml(l) {
  const steps = (list, cls) => `<ol>${list.map(s => `<li>${s.text}${s.hint ? `<span class="hint">Hint: ${s.hint}</span>` : ''}</li>`).join('')}</ol>`;
  const out = [`<div class="tp-key"><p class="tv-lead u-mt0">Module ${escHtml(String(l.module.num))}: ${escHtml(l.module.title)} · ${l.minutes} min · ${l.kind === 'ticket' ? 'support ticket' : l.kind === 'read' ? 'reading + check' : l.kind === 'tour' ? 'orientation tour' : 'guided practice'}</p>`];
  if (l.ticket) out.push(`<div class="tp-ticket"><strong>${escHtml(l.ticket.from)}</strong> · ${escHtml(l.ticket.priority)} priority<br/>“${escHtml(l.ticket.text)}”</div>`);
  if (l.why) out.push(`<h3>Why it matters</h3><p class="u-m0 u-text-13">${l.why}</p>`);
  if (l.steps && l.steps.length) out.push(`<h3>Guided steps</h3>${steps(l.steps)}`);
  if (l.solo) out.push(`<h3>${l.kind === 'ticket' ? 'Goals (any order)' : 'Try it yourself'}</h3>${l.solo.goal ? `<p style="margin:0 0 4px; font-size:13px;"><strong>${escHtml(l.solo.goal)}</strong></p>` : ''}${l.solo.steps ? steps(l.solo.steps) : ''}`);
  if (l.pages && l.pages.length) out.push(`<h3>Reading</h3><p class="u-m0 u-text-13">${l.pages.length} page${l.pages.length > 1 ? 's' : ''} of reading, then the check below.</p>`);
  if (l.quiz && l.quiz.length) out.push(`<h3>${l.kind === 'ticket' ? 'What was wrong? (answer)' : 'Check (answers)'}</h3><ol>${l.quiz.map(q => { const ok = q.options.find(o => o.ok); return `<li>${escHtml(q.q)}<span class="hint"><span class="ok">✓ ${escHtml(ok ? ok.t : '')}</span>${ok && ok.why ? ' · ' + escHtml(ok.why) : ''}</span></li>`; }).join('')}</ol>`);
  if (l.debrief) out.push(`<h3>Debrief</h3><ul style="margin:0; padding-left:20px; font-size:13px;">${(l.debrief.did || []).map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>${l.debrief.matters ? `<p style="margin:6px 0 0; font-size:13px;">${escHtml(l.debrief.matters)}</p>` : ''}`);
  out.push('</div>');
  return out.join('');
}
window.previewLesson = function(id) {
  const l = lessonById(id); if (!l) return;
  if (currentView !== 'tpreview') switchView('tpreview');
  openModal(`Answer key: ${l.id} ${escHtml(l.title)}`, `${tvLessonKeyHtml(l)}<div style="display:flex; gap:8px; justify-content:flex-end; margin-top:14px;">${l.kind !== 'tour' ? `<button class="lv-btn" onclick="closeModal(); tvTryLesson('${l.id}')">Try it in preview</button>` : ''}<button class="lv-btn lv-btn-primary" onclick="closeModal()">Close</button></div>`);
};
window.tvTryLesson = function(id) { startLesson(id); };
window.tvOpenPreview = function(v) { switchView(v); };
// Leaving the preview throws the sandbox away: a fresh store and no lesson results, so the next preview starts clean.
window.exitPreview = function() {
  try { if (typeof L !== 'undefined' && L) exitLessonMode(true); } catch (e) {}
  if (signedRole() === 'trainer') { clearCourseState(state.classOwner, CLS.name); applyStore(null); _saveStateLocal(); }
  try { renderPosButtons(); renderLposAll(); } catch (e) {}
  switchView('tpreview'); showToast('Preview store reset.');
};
function renderPreviewBar() {
  const bar = document.getElementById('preview-bar'); if (!bar) return;
  const on = isPreviewing(); document.body.classList.toggle('previewing', on); bar.classList.toggle('hidden', !on);
  if (on) bar.innerHTML = `<span><strong>👁 Preview:</strong> changes are not saved and students don't see this.</span><span class="lv-row"><button class="lv-btn lv-btn-sm" onclick="switchView('tpreview')">◄ Preview course</button><button class="lv-btn lv-btn-sm" onclick="exitPreview()">Exit preview</button></span>`;
}
function renderPreviewPage() {
  const box = document.getElementById('t-preview'); if (!box) return;
  const open = [['lpos', 'L-POS Register', 'The lane, as students see it'], ['lboss', 'L-BOSS Back Office', 'Items, prices, journal, View Log'], ['tools', 'PosSetup & Tools', 'PosSetup, FileMaint, FixSIL, KeyRdr'], ['staging', 'Staging Lab', 'Back office and lane setup checklist']];
  const mods = COURSE.filter(m => (m.lessons || []).length).map(m => `<div class="tp-mod"><h3>Module ${escHtml(String(m.num))}: ${escHtml(m.title)}</h3>${m.lessons.map(l => `<div class="tp-lesson"><span>${l.kind === 'ticket' ? '<span class="badge badge-warn">ticket</span> ' : ''}${escHtml(l.id)} ${escHtml(l.title)} <span class="tv-user">· ${l.minutes} min${l.optional ? ' · optional' : ''}</span></span><span class="lv-row">${l.kind !== 'tour' ? `<button class="lv-btn lv-btn-sm" onclick="tvTryLesson('${l.id}')">Try it</button>` : ''}<button class="lv-btn lv-btn-sm" onclick="previewLesson('${l.id}')">Answer key</button></span></div>`).join('')}</div>`).join('');
  box.innerHTML = `<div class="tv-banner">👁 <span><strong>Preview:</strong> this is the students' course, for you to look at. Nothing you do here is saved or seen by students; the store resets when you exit the preview.</span></div>
    <div class="tv-card"><h2>Open the store</h2><div class="tp-grid">${open.map(o => `<button type="button" class="tp-open" onclick="tvOpenPreview('${o[0]}')"><b>${o[1]}</b><span>${o[2]}</span></button>`).join('')}</div></div>
    <div class="tv-card"><h2>Lessons and answer keys</h2><p class="tv-lead">The steps, the expected result and the hints for every lesson and ticket, so you know the path when a student is stuck.</p>${mods}</div>
    <div class="tv-card"><h2>Course tools</h2><p class="tv-lead">For demonstrations. They affect only your own screen, never the students.</p>
      <div class="tp-grid">
        <button type="button" class="tp-open" onclick="openTrainerTools()"><b>Fault preview</b><span>Network down, L-POS closed, demo licence, bad import file: affects only your screen</span></button>
        <button type="button" class="tp-open" onclick="tvOpenPreview('catalog')"><b>Load a store catalog</b><span>Practise with a store's items; make the L-BOSS import file (draft)</span></button>
        <button type="button" class="tp-open" onclick="exitPreview()"><b>Reset the preview store</b><span>Back to the demo store, as students start</span></button>
      </div></div>`;
}

// ---------- Hooks: page changes and new class data ----------
function tvBadge() {
  const b = document.getElementById('nav-stuck-badge'); if (!b) return;
  const n = signedRole() === 'trainer' ? tvStudents().filter(i => i.stuck).length : 0;
  b.textContent = n; b.classList.toggle('hidden', !n); b.setAttribute('aria-label', `${n} student${n === 1 ? '' : 's'} stuck now`);
  if (TV.stuckSeen >= 0 && n !== TV.stuckSeen) { const live = tvAria(); live.textContent = n ? `${n} student${n === 1 ? '' : 's'} stuck now.` : 'Nobody is stuck now.'; }
  TV.stuckSeen = n;
}
function tvAria() { let el = document.getElementById('t-aria'); if (!el) { el = document.createElement('div'); el.id = 't-aria'; el.className = 'sr-only'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); } return el; }
function renderTrainerView(v) {
  renderPreviewBar();
  const role = signedRole();
  if (role === 'trainer' || role === 'admin') startLive();
  if (v === 'tclass') renderClassPage();
  else if (v === 'tlessons') renderLessonsPage();
  else if (v === 'taccounts') renderAccountsPage();
  else if (v === 'tpreview') renderPreviewPage();
  else if (v === 'admin') { tvInfo = null; renderAdminPage(); }
  else if (v === 'results') renderClassResults();
}
window.renderTrainerView = renderTrainerView;
function onLiveData() {
  tvBadge();
  if (currentView === 'tclass') renderClassPage();
  else if (currentView === 'tlessons') renderLessonsPage();
  else if (currentView === 'taccounts') renderAccountsPage();
  else if (currentView === 'admin') renderAdminPage();
  else if (currentView === 'results') renderClassResults();
  if (TV.drawer) renderStudentDrawer();
}
// "Updated N s ago" ticks between refreshes.
setInterval(() => { const el = document.getElementById('tv-updated'); if (el && clsLive.okAt) { const s = Math.round((Date.now() - clsLive.okAt) / 1000); el.textContent = 'Updated ' + (s < 5 ? 'just now' : s + ' s ago'); } }, 5000);
