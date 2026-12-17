// ================== QUESTION PLAYER: module-check quizzes, module warm-ups, Daily 5 (plan §3.5) ==================
// One question at a time, one try each, with the reason shown after every answer.
// Per-question history is kept in the learning results under "_q" so it syncs to the class server:
//   { [questionId]: { seen, wrong, last: 'YYYY-MM-DD', ok: bool } }  (Daily 5 favours questions answered wrongly)

function qStats() { return lessonResult('_q'); }
function recordAnswer(q, ok) {
  const all = Object.assign({}, qStats()), s = Object.assign({ seen: 0, wrong: 0 }, all[q.id]);
  s.seen++; if (!ok) s.wrong++; s.last = new Date().toISOString().slice(0, 10); s.ok = ok;
  all[q.id] = s; state.learning.results._q = all;
}
const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// Pick n questions: wrong last time first, then never seen, then the rest; random within each group.
function pickQuestions(pool, n) {
  const st = qStats(), w = q => { const s = st[q.id]; return !s ? 1 : s.ok === false ? 0 : 2; };
  return [0, 1, 2].flatMap(g => shuffled(pool.filter(q => w(q) === g))).slice(0, n);
}

let QS = null;   // the running question set
// "Right." already opens many option notes; say it once, and after a miss name the right answer before its reason.
const qsWhy = t => String(t || '').replace(/^\s*(Right|Correct|Yes)[.!,]\s*/i, '');
function qsFeedback(q, chosen) {
  if (chosen.correct) return '✓ Right. ' + escHtml(qsWhy(chosen.why));
  const ok = q.options.find(o => o.correct) || {};
  return '✗ Not quite. ' + escHtml(chosen.why || '') + `<div class="u-mt6"><strong>Answer:</strong> ${escHtml(String(ok.text || '').replace(/\s+$/, ''))}${/[.!?]["')]?$/.test(String(ok.text || '').trim()) ? '' : '.'} ${escHtml(qsWhy(ok.why))}</div>`;
}
// The lessons a question comes from: a lesson quiz id ("T3#0"), or lesson ids named in its source ("Lesson 1.7 (PG §16.1)").
function qSourceLessons(q) {
  if (q.id.includes('#')) { const l = lessonById(q.id.split('#')[0]); return l ? [l] : []; }
  const src = ' ' + String(q.source || '').replace(/[(),]/g, ' ') + ' ';
  return ALL_LESSONS.filter(l => l.kind !== 'check' && src.includes(' ' + l.id + ' '));
}
// Module checks and the capstone only ask about required lessons.
const requiredOnly = qs => qs.filter(q => { const ls = qSourceLessons(q); return !ls.length || ls.some(l => !l.optional); });
// Graded sets (module checks) take two clicks: choose, then Check answer, so a slip of the mouse is not an answer.
const qsGraded = () => QS && QS.kind === 'check';
// The draft tag is for trainers; trainees see the questions as they are.
const qsShowDraft = () => typeof signedRole === 'function' && (signedRole() === 'trainer' || signedRole() === 'admin');
function runQuestionSet(opts) {
  if (!opts.questions.length) { showToast('No questions yet for this part of the course.'); return; }
  QS = Object.assign({ i: 0, right: 0, answered: null, sel: null, missed: [] }, opts);
  QS.questions = QS.questions.map(q => Object.assign({}, q, { options: shuffled(q.options) }));
  renderQuestionSet();
}
function renderQuestionSet() {
  if (!QS) return;
  const n = QS.questions.length;
  if (QS.i >= n) {
    const pass = !QS.passMark || QS.right / n >= QS.passMark;
    if (QS.passMark && !pass) {
      // Failed check: say what was missed and where to review it, then offer a new try.
      const review = [];
      QS.missed.forEach(q => qSourceLessons(q).forEach(l => { if (!l.optional && !review.includes(l)) review.push(l); }));
      openModal(QS.title, `<div class="qs">
        <div class="qs-score bad">${QS.right} of ${n} right</div>
        <p class="qs-why">You need ${Math.ceil(n * QS.passMark)} of ${n}. The next try asks different questions.</p>
        <div class="rail-label u-mt8">You missed</div>
        <ul class="rail-list qs-missed">${QS.missed.map(q => `<li>${escHtml(q.stem)}</li>`).join('')}</ul>
        ${review.length ? `<div class="rail-label">Review first</div><div class="lv-toolbar">${review.map(l => `<button class="lv-btn lv-btn-sm" onclick="reviewFromCheck('${escHtml(l.id)}')">Review ${escHtml(l.id)} ${escHtml(l.title)}</button>`).join('')}</div>` : ''}
        <div class="rail-actions u-mt12"><button class="lv-btn lv-btn-primary" id="qs-close" onclick="retryCheckQuiz()">Try again with new questions</button><button class="lv-btn" onclick="finishQuestionSet()">Back to the check</button></div></div>`);
      return;
    }
    openModal(QS.title, `<div class="qs">
      <div class="qs-score ${QS.passMark ? 'ok' : ''}">${QS.right} of ${n} right</div>
      <p class="qs-why">${QS.passMark ? 'Passed. On to the practical.' : (QS.doneText || 'Done. Questions you missed come back in your Daily 5.')}</p>
      <div class="rail-actions"><button class="lv-btn lv-btn-primary" id="qs-close" onclick="finishQuestionSet()">${QS.passMark ? 'Start the practical →' : QS.kind === 'daily' && /micro-task/.test(QS.doneText || '') ? 'Start the micro-task →' : 'Done'}</button></div></div>`);
    return;
  }
  const q = QS.questions[QS.i], a = QS.answered, chosen = a !== null ? q.options[a] : null, graded = qsGraded();
  openModal(QS.title, `<div class="qs" role="group" aria-label="Question ${QS.i + 1} of ${n}">
    <div class="qs-head"><span>Question ${QS.i + 1} of ${n}</span><span class="qs-src">${escHtml(q.source || '')}${q.id.includes('#') || !qsShowDraft() ? '' : ' <span class="draft-tag" title="Drafted for the trainer; the supervisor reviews the question bank">draft</span>'}</span></div>
    <p class="rail-q">${escHtml(q.stem)}</p>
    <div class="rail-options"${graded && a === null ? ' role="radiogroup" aria-label="Answers"' : ''}>${q.options.map((o, i) => `<button class="quiz-opt ${a === null ? (QS.sel === i ? 'selected' : '') : o.correct ? 'right' : a === i ? 'wrong' : ''}" ${graded && a === null ? `role="radio" aria-checked="${QS.sel === i}" onclick="selectQuestion(${i})"` : `onclick="answerQuestion(${i})"`} ${a !== null ? 'disabled' : ''}>${escHtml(o.text)}</button>`).join('')}</div>
    ${graded && a === null ? `<div class="rail-actions"><button class="lv-btn lv-btn-primary" id="qs-check" onclick="answerQuestion(QS.sel)" ${QS.sel === null ? 'disabled' : ''}>Check answer</button><span class="u-muted">One try for each question.</span></div>` : ''}
    ${chosen ? `<div class="rail-feedback" role="status" aria-live="polite">${qsFeedback(q, chosen)}</div>
      <div class="rail-actions"><button class="lv-btn lv-btn-primary" id="qs-next" onclick="nextQuestion()">${QS.i === n - 1 ? 'See my score' : 'Next question →'}</button></div>` : ''}
  </div>`);
}
window.answerQuestion = i => {
  if (!QS || QS.answered !== null) return;
  const q = QS.questions[QS.i], ok = !!q.options[i].correct;
  QS.answered = i; QS.sel = null; if (ok) QS.right++; else QS.missed.push(q);
  recordAnswer(q, ok); emit('question_answered', { id: q.id, ok, set: QS.kind });
  renderQuestionSet();
  const nx = document.getElementById('qs-next'); if (nx) nx.focus();
};
window.selectQuestion = i => { if (!QS || QS.answered !== null) return; QS.sel = i; renderQuestionSet(); const b = document.querySelectorAll('#modal-body .quiz-opt')[i]; if (b) b.focus(); };
window.nextQuestion = () => { if (!QS) return; QS.i++; QS.answered = null; QS.sel = null; renderQuestionSet(); };
// After a failed check: record the try, then open the lesson to review, or start a new quiz.
window.reviewFromCheck = id => { finishQuestionSet(); startLesson(id); };
window.retryCheckQuiz = () => { finishQuestionSet(); startCheckQuiz(); };
window.finishQuestionSet = () => {
  const done = QS; QS = null; closeModal();
  saveState();
  if (done && done.onDone) done.onDone(done.right, done.questions.length);
};

// ---- Module check quiz ----
window.startCheckQuiz = function() {
  if (!L || L.lesson.kind !== 'check') return;
  const lesson = L.lesson, mid = lesson.module.id;
  runQuestionSet({ kind: 'check', title: `${lesson.title}: quiz`, passMark: CHECK_PASS, questions: mid === 'MC' ? COURSE.filter(m => m.lessons && !m.stretch && m.id !== 'MC' && m.id !== 'M0').flatMap(m => pickQuestions(requiredOnly(bankQuestions(m.id)), 2)) : pickQuestions(requiredOnly(bankQuestions(mid)), CHECK_QUESTIONS),   // the capstone asks two from every core module
    onDone: (right, n) => {
      const r = lessonResult(lesson.id), pass = right / n >= CHECK_PASS;
      setResult(lesson.id, { examScore: right / n, examBest: Math.max(r.examBest || 0, right / n), examTries: (r.examTries || 0) + 1, examPassed: !!r.examPassed || pass });
      emit('check_quiz', { id: lesson.id, right, n, pass });
      saveState();
      if (L && L.lesson === lesson) { if (pass) beginTicket(); else renderRail(); }
    } });
};

// ---- Module-intro warm-up: 3 questions from the modules before this one (retrieval practice, not graded) ----
function warmupPool(m) {
  const idx = COURSE.indexOf(m);
  return COURSE.slice(0, idx).filter(x => x.lessons).flatMap(x => bankQuestions(x.id));
}
function warmupButton(m) {
  if (!m.lessons || COURSE.indexOf(m) < 2 || !warmupPool(m).length) return '';
  return `<button class="lv-btn lv-btn-sm warmup-btn" onclick="startWarmup('${m.id}')" title="Three questions from earlier modules, to wake up what you already know. Not graded.">Warm-up · 3 questions</button>`;
}
window.startWarmup = function(mid) {
  const m = COURSE.find(x => x.id === mid); if (!m) return;
  runQuestionSet({ kind: 'warmup', title: `Warm-up for Module ${m.num}`, questions: pickQuestions(warmupPool(m), 3),
    doneText: 'Warmed up. Questions you missed come back in your Daily 5.',
    onDone: (right, n) => { emit('warmup_done', { module: mid, right, n }); } });
};

// ---- Daily 5 (plan §3.5): from modules the student has done work in, weighted to what they missed ----
//   2 quiz items + 1 "what would you check first?" case + 1 glossary card, then 1 register micro-task.
function dailyModules() { return COURSE.filter(m => (m.lessons || []).some(l => lessonDone(l.id))).map(m => m.id); }
function dailyState() { return lessonResult('_daily'); }
function dailyDoneToday() { return dailyState().last === todayIsoDate(); }
function todayIsoDate() { return new Date().toISOString().slice(0, 10); }
function glossaryQuestion(mods) {
  if (typeof GLOSSARY === 'undefined') return null;
  const known = GLOSSARY.filter(g => !g.tag && (!g.module || mods.includes(g.module)));
  const pool = pickQuestions(known.map(g => ({ id: 'g:' + g.term, g })), known.length);
  const pick = pool[0]; if (!pick) return null;
  const others = shuffled(GLOSSARY.filter(g => g !== pick.g && !g.tag)).slice(0, 2);
  return { id: pick.id, module: pick.g.module, type: 'glossary', source: 'Glossary', stem: `What is "${pick.g.term}"?`,
    options: [{ text: pick.g.def, correct: true, why: '' }, ...others.map(o => ({ text: o.def, correct: false, why: `That is ${o.term}.` }))] };
}
function dailyMicroTask() {
  // A done practice lesson with a "try it yourself" part; ones done with help come first.
  const ls = ALL_LESSONS.filter(l => l.kind === 'sim' && l.solo && lessonDone(l.id));
  const help = ls.filter(l => lessonResult(l.id).help);
  return shuffled(help.length ? help : ls)[0] || null;
}
function dailyAvailable() { return !isStaffUser() && dailyModules().length > 0; }
window.startDaily5 = function() {
  const mods = dailyModules(); if (!mods.length) { showToast('Daily 5 starts after your first finished lesson.'); return; }
  const pool = mods.flatMap(m => bankQuestions(m));
  const cases = pickQuestions(pool.filter(q => q.type === 'case'), 1);
  const mcq = pickQuestions(pool.filter(q => q.type !== 'case'), 3 - cases.length);
  const g = glossaryQuestion(mods);
  const qs = [...mcq, ...cases, ...(g ? [g] : [])];
  const task = dailyMicroTask();
  runQuestionSet({ kind: 'daily', title: 'Daily 5', questions: qs,
    doneText: task ? `Last one, number 5: a register micro-task. <strong>${escHtml(task.solo.goal)}</strong>` : 'Done for today. Questions you missed come back on another day.',
    onDone: (right, n) => {
      const d = dailyState(), today = todayIsoDate();
      const yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      setResult('_daily', { last: today, count: (d.count || 0) + 1, streak: d.last === today ? (d.streak || 1) : d.last === yest ? (d.streak || 0) + 1 : 1, lastScore: `${right}/${n}` });
      saveState(); emit('daily5_done', { right, n });
      if (task) startLesson(task.id, 'solo');
      if (typeof renderHomeHero === 'function') renderHomeHero();
    } });
};

// ---- Week-10 refresher: the core module checks again, no hints (plan §3.5) ----
function refresherDue() {
  if (isStaffUser()) return false;
  const started = state.learner && state.learner.startedAt ? new Date(state.learner.startedAt) : null;
  const weeks = started ? (Date.now() - started) / (7 * 864e5) : 0;
  const coreChecks = Object.values(MODULE_CHECKS).map(c => c.id);
  return coreChecks.every(id => lessonDone(id)) || (weeks >= 9 && coreChecks.some(id => lessonDone(id)));
}
window.openRefresher = function() {
  const rows = Object.keys(MODULE_CHECKS).map(mid => { const c = MODULE_CHECKS[mid], r = lessonResult(c.id);
    return `<li style="display:flex; gap:10px; align-items:center; margin:6px 0;"><span style="flex:1;"><strong>${escHtml(c.title)}</strong>: ${escHtml(c.ticket.text.slice(0, 90))}…</span>
      <button class="lv-btn lv-btn-sm" ${r.examPassed ? '' : 'disabled title="Pass this check once first"'} onclick="closeModal(); startLesson('${c.id}')">${r.done ? 'Run again' : 'Not passed yet'}</button></li>`; }).join('');
  openModal('Refresher: the core practicals again', `<p class="u-mt0">Before the stretch modules and the capstone, run each core practical again with no hints and the trainer aids off. Your quiz pass is kept; go straight to the practical.</p><ul style="list-style:none; padding:0; margin:0;">${rows}</ul>`);
};
