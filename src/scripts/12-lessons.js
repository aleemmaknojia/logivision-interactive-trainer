// ================== LESSON PLAYER ==================
// Why → Show me → Guided practice (Focus mode, auto-ticking steps, hints) → Try it yourself → Debrief (plan §2.3, §3).
const ALL_LESSONS = [];
COURSE.forEach(m => (m.lessons || []).forEach(l => { l.module = m; ALL_LESSONS.push(l); }));
function lessonById(id) { return ALL_LESSONS.find(l => l.id === id); }
function lessonResult(id) { return state.learning.results[id] || {}; }
function lessonDone(id) { return !!lessonResult(id).done; }
// ○ not started, ◐ in progress, ● done with help, ★ done without help (plan §3.5)
function lessonMark(id) {
  const r = lessonResult(id);
  if (r.done) return r.help ? { sym: '●', cls: 'done', label: 'Done with help' } : { sym: '★', cls: 'star', label: 'Done' };
  if (r.started) return { sym: '◐', cls: 'progress', label: 'In progress' };
  return { sym: '○', cls: 'new', label: 'Not started' };
}
// Core lessons count towards the course; stretch modules (5b, 6, 7) come after them and are not required.
function coreLesson(l) { return !l.optional && !(l.module && l.module.stretch); }
function nextLesson() { return ALL_LESSONS.find(l => coreLesson(l) && !lessonDone(l.id)) || ALL_LESSONS.find(l => !l.optional && !lessonDone(l.id)) || null; }
// Every change stamps the lesson (at); the first start also sets startedAt. The trainer's Class page uses them ("on it 14 min").
function setResult(id, patch) {
  const now = new Date().toISOString(), old = lessonResult(id), extra = { at: now };
  if (patch.started && !old.startedAt) extra.startedAt = now;
  state.learning.results[id] = Object.assign({}, old, patch, extra);
}

// ---------- Scenario presets: every lesson starts from a known store (plan §2.4) ----------
function presetStore(opts) {
  opts = opts || {};
  closeModal();
  // Settings that change how every lane works go back to the store's defaults (Modules 6–7 change them).
  state.cashCompulsoryTender = false; state.posDb.cashCompulsoryTender = false; state.pendingPosSetupDeploy = false;
  state.refundPriceConfirm = false; state.couponMultiplier = 2;
  state.securityRules = { Maintenance: { access: 2, modify: 0, addDel: 0 }, Items: { access: 3, modify: 5, addDel: 5 }, Department: { access: 2, modify: 4, addDel: 4 }, Client: { access: 2, modify: 5, addDel: 0 } };
  state.lbossLevel = 7; state.lbossUser = 'Programmer';
  if (typeof resetVipView === 'function') resetVipView();
  resetOtherLanes();         // every lesson starts at Lane 001, with Lane 002 a clean copy of it
  catalogSuspended = true;   // lessons always use the demo items (catalog design §2.10)
  Object.assign(pos, { screen: 'main', buffer: '', cashier: null, lockedBy: null, managerOverride: null, trainingMode: false, receipt: [], selectedLineId: null,
    pendingQty: null, pendingFor: null, shifts: { tax1: false, tax2: false, fs: false }, taxExempt: false, customer: null, drawerMode: null, mode: null, modeData: {} });
  state.networkDown = false; state.demoMode = false; state.lbossOpen = true; state.pollingStopped = false; state.autoPoll = true;
  if (opts.signedIn) pos.cashier = state.posDb.ops.find(o => o.id === '6');
  (opts.items || []).forEach(p => { const it = findPlu(p); if (it) addItemToReceipt(it, 1, null, false); });
  saveState(); renderPosButtons(); renderLposAll(); updateItemDetailCard(pos.receipt.length ? pos.receipt[pos.receipt.length - 1] : null);
}

// ---------- Session ----------
let L = null;           // the running lesson: { lesson, phase, steps, idx, wrong, hintLevel, help, feedback, page, quiz }
let spotKey = null;     // register key label to outline (re-applied whenever keys redraw)
let idleTimer = null, checking = false;

function startLesson(id, phase) {
  const lesson = lessonById(id); if (!lesson) return;
  if (L) exitLessonMode(true);
  setResult(id, { started: true, openedAt: new Date().toISOString() });
  state.learning.current = { id, phase: phase || 'guided' };
  if (lesson.kind === 'tour') { saveState(); startGuidedTour(0); return; }
  L = { lesson, phase: lesson.kind === 'read' ? 'read' : (lesson.kind === 'ticket' || lesson.kind === 'check') ? 'brief' : (phase === 'solo' ? 'solo' : 'guided'), done: [], idx: 0, wrong: 0, hintLevel: 0, help: false, feedback: '', page: 0, quiz: 0, quizMiss: 0, answered: null };
  document.body.classList.add('lesson-active');
  document.body.classList.toggle('lesson-scan', lessonUsesScanner(lesson));
  focusKeys = lesson.keys ? new Set(lesson.keys) : null;
  if (L.phase === 'brief') { switchView((lesson.views || ['lpos'])[0]); renderRail(); }
  else if (L.phase === 'solo') beginSolo(); else beginGuided();
  saveState();
}
window.startLesson = startLesson;
// Compact lesson mode: the scanner bar above the register shows only in lessons that scan, or when asked for,
// so the register itself has more room. The register and its keys are never hidden.
function lessonUsesScanner(lesson) { return /\bscan|barcode|product shelf/i.test(JSON.stringify(lesson, (k, v) => k === 'module' ? undefined : v)); }
window.toggleLessonScanner = () => { if (!L) return; document.body.classList.toggle('lesson-scan'); renderRail(); };

// ---------- Tickets (plan §3.3): a brief, every goal visible and done in any order, then "What was wrong?" ----------
function beginTicket() {
  const lesson = L.lesson;
  L.phase = 'setup'; focusCaptions = false;            // goals are not watched while the broken store is being built
  (lesson.solo.setup || lesson.setup || (() => {}))();
  L.phase = 'solo'; L.steps = lesson.solo.steps; L.startedAt = Date.now(); L.done = []; L.idx = 0; L.hintLevel = 0; L.feedback = ''; L.revealed = [];
  document.body.classList.toggle('aids-hidden', (lesson.fade || 0) >= 3 || lesson.kind === 'check');
  state.learning.current = { id: lesson.id, phase: 'solo' };
  switchView((lesson.views || ['lpos'])[0]);
  renderPosButtons(); afterStepChange(); saveState();
}
const isTicket = () => !!(L && (L.lesson.kind === 'ticket' || L.lesson.kind === 'check'));
const isCheck = () => !!(L && L.lesson.kind === 'check');
function ticketNext() { return L.steps.findIndex((s, i) => !L.done.includes(i)); }
function ticketTick(i) {
  L.done.push(i); L.idx = L.done.length; L.hintLevel = 0;
  L.feedback = `✓ ${L.steps[i].text}`;
  if (L.done.length >= L.steps.length) {
    clearTimeout(idleTimer); clearLessonSpotlight();
    if (L.lesson.quiz && L.lesson.quiz.length) { L.phase = 'quiz'; L.quiz = 0; L.answered = null; L.quizMiss = 0; saveState(); renderRail(); }
    else phaseDone();
    return;
  }
  renderRail(); armIdle();
}
function ticketCheck(e) {
  L.steps.forEach((st, i) => { if (!L || L.phase !== 'solo' || L.done.includes(i)) return; if ((e && st.on && st.on(e)) || (!e && st.done && st.done())) ticketTick(i); });
}

function beginGuided() {
  const lesson = L.lesson;
  L.phase = lesson.kind === 'read' ? 'read' : 'guided'; L.steps = lesson.steps || []; L.idx = 0; L.wrong = 0; L.hintLevel = 0;
  L.feedback = '';
  focusCaptions = L.phase === 'guided';
  if (lesson.setup) lesson.setup();
  switchView((lesson.views || [lesson.kind === 'read' ? 'home' : 'lpos'])[0]);
  renderPosButtons();
  afterStepChange();
}
function beginSolo() {
  const lesson = L.lesson;
  L.phase = 'solo'; L.steps = lesson.solo.steps; L.idx = 0; L.wrong = 0; L.hintLevel = 0; L.feedback = '';
  state.learning.current = { id: lesson.id, phase: 'solo' };
  focusCaptions = false;
  (lesson.solo.setup || lesson.setup || (() => {}))();
  switchView((lesson.views || ['lpos'])[0]);
  renderPosButtons();
  afterStepChange(); saveState();
}
window.restartLessonPhase = (sure) => {
  if (!L) return;
  // Starting again wipes the steps done so far: ask first when there is something to lose.
  if (!sure && ((L.done && L.done.length) || L.idx > 0)) {
    openModal('Start this part again?', '<p class="u-mt0">The store goes back to the start and your ticked steps are cleared.</p><div class="lv-actions"><button class="lv-btn" onclick="closeModal()">Keep going</button><button class="lv-btn lv-btn-primary" onclick="closeModal(); restartLessonPhase(true)">Start again</button></div>');
    return;
  }
  if (isTicket()) beginTicket(); else L.phase === 'solo' ? beginSolo() : beginGuided();
};

function exitLessonMode(silent) {
  clearLessonSpotlight(); clearTimeout(idleTimer);
  L = null; focusKeys = null; focusCaptions = false; spotKey = null; catalogSuspended = false;
  document.body.classList.remove('lesson-active', 'aids-hidden', 'lesson-scan');
  setReadOnlyBanner(false); renderReadStage();
  if (typeof renderStoreTabs === 'function') renderStoreTabs();
  if (typeof applyFreePractice === 'function') applyFreePractice(); else renderPosButtons();
  if (!silent) { switchView('learn'); }
}
window.leaveLesson = () => { const t = L && L.lesson ? L.lesson.id : ''; exitLessonMode(false); saveState(); if (t) showToast(`Saved. Continue ${t} from Home or the Course page.`); };

function currentStep() { return L && L.steps ? L.steps[L.idx] : null; }

function afterStepChange() {
  clearLessonSpotlight();
  const st = currentStep();
  spotKey = null;
  if (st && (L.phase === 'guided' || L.hintLevel >= 1) && st.target) {
    if (st.target.startsWith('key:')) spotKey = st.target.slice(4);
  }
  renderPosButtons();
  setReadOnlyBanner(!!(L && L.lesson.lbossReadOnly));
  renderRail();
  applyLessonSpotlight(true);
  armIdle();
}

function advanceStep() {
  const st = currentStep(); if (!st) return;
  L.feedback = L.phase === 'guided' ? (st.tick ? `✓ ${st.tick}` : '✓ Done.') : `✓ ${st.text}`;
  L.idx++; L.wrong = 0; L.hintLevel = 0;
  if (L.idx >= L.steps.length) { phaseDone(); return; }
  afterStepChange();
}

function phaseDone() {
  clearLessonSpotlight(); clearTimeout(idleTimer); spotKey = null;
  const id = L.lesson.id;
  if (L.phase === 'guided' && !L.lesson.solo) setResult(id, { guided: true });   // no "try it yourself" part: straight to the check or the debrief
  if (L.phase === 'guided' && L.lesson.solo) {
    setResult(id, { guided: true });
    L.phase = 'between';
    state.learning.current = { id, phase: 'solo' };
  } else {
    const prevHelp = !!lessonResult(id).help;
    if (L.lesson.quiz && L.lesson.quiz.length) {
      // A practice lesson with a quick check: the check comes after the solo part, and the lesson is done after it.
      setResult(id, { solo: true, help: prevHelp || L.help, attempts: (lessonResult(id).attempts || 0) + 1 });
      L.phase = 'quiz'; L.quiz = 0; L.answered = null; L.quizMiss = 0;
    } else {
      setResult(id, { solo: true, done: true, doneAt: new Date().toISOString().slice(0, 10), help: prevHelp || L.help, attempts: (lessonResult(id).attempts || 0) + 1 });
      if (id === 'CAP') setResult(id, { capMinutes: Math.max(1, Math.round((Date.now() - (L.startedAt || Date.now())) / 60000)), capTrack: (state.learner || {}).track || 'core' });
      L.phase = 'debrief';
      state.learning.current = null;
    }
  }
  focusCaptions = false; renderPosButtons();
  saveState(); renderRail();
  emit('lesson_phase_done', { id, phase: L.phase });
}

// ---------- Event handling: steps tick from events or from store state ----------
const DIGIT_KEYS = new Set(['0','1','2','3','4','5','6','7','8','9','.','00','Clear']);
function stepAllows(st, label) {
  if (DIGIT_KEYS.has(label)) return true;
  if (st.target && st.target === 'key:' + label) return true;
  if (st.allow && st.allow.includes(label)) return true;
  if (st.show && st.show.includes('key:' + label)) return true;
  return false;
}
onEvent(e => {
  if (!L || !['guided', 'solo'].includes(L.phase)) return;
  if (e.type === 'lesson_phase_done') return;
  armIdle();
  if (isTicket()) { ticketCheck(e); return; }
  const st = currentStep(); if (!st) return;
  if (st.on && st.on(e)) { advanceStep(); return; }
  if (L.phase === 'guided' && e.type === 'key' && !stepAllows(st, e.label)) {
    L.wrong++;
    const cap = KEY_CAPTIONS[e.label];
    L.feedback = `That was [${escHtml(e.label)}]${cap ? ` (${cap})` : ''}. Now: ${st.text}`;
    if (L.wrong >= 3 && L.hintLevel < 1) showHint(true); else renderRail();
  }
});
// Called after every register redraw (observePos) and after store changes.
function lessonCheckState() {
  if (checking || !L || !['guided', 'solo'].includes(L.phase)) return;
  checking = true;
  try {
    if (isTicket()) { ticketCheck(null); return; }
    const st = currentStep();
    if (st && st.done && st.done()) advanceStep();
    else applyLessonSpotlight(false);
  } finally { checking = false; }
}
function armIdle() {
  clearTimeout(idleTimer);
  if (!L || !['guided', 'solo'].includes(L.phase)) return;
  const idx = L.idx;
  idleTimer = setTimeout(() => {
    if (!L || L.idx !== idx || L.hintLevel > 0) return;
    if (isCheck()) return;
    if (isTicket()) { L.feedback = 'Stuck? Press Hint. A real tech would start with View Log.'; renderRail(); return; }
    const st = currentStep(); if (!st) return;
    L.feedback = `Need a hand? ${L.phase === 'guided' ? (st.hint || 'Look for the key with the yellow outline.') : 'Press Hint to see the next part of the goal.'}`;
    renderRail();
  }, 45000);
}

// ---------- Hint ladder: 0 nudge (idle), 1 hint (button or 3 wrong), 2 Show me ----------
function showHint(auto) {
  if (!L || isCheck()) return;
  if (isTicket()) {
    const ni = ticketNext(), st = L.steps[ni]; if (!st) return;
    L.hintLevel++; L.help = true; if (L.revealed && !L.revealed.includes(ni)) L.revealed.push(ni);
    setResult(L.lesson.id, { hints: (lessonResult(L.lesson.id).hints || 0) + 1 });
    L.feedback = `💡 ${L.hintLevel === 1 ? 'Next: <strong>' + st.text + '</strong>' : (st.hint || st.text)}`;
    renderRail(); return;
  }
  const st = currentStep(); if (!st) return;
  L.hintLevel = Math.max(L.hintLevel, 1);
  setResult(L.lesson.id, { hints: (lessonResult(L.lesson.id).hints || 0) + 1 });
  if (L.phase === 'solo') {
    const g = L.lesson.steps && L.lesson.steps.length ? '' : '';
    L.feedback = `💡 Next part of the goal: <strong>${st.text}</strong>.${g}`;
  } else {
    L.feedback = `💡 ${auto ? 'A hint after three tries: ' : ''}${st.hint || st.text}`;
    if (st.target && st.target.startsWith('key:')) spotKey = st.target.slice(4);
    renderPosButtons();
  }
  renderRail(); applyLessonSpotlight(true);
}
window.lessonHint = () => showHint(false);

function resolveTarget(sel) {
  if (!sel) return null;
  if (sel.startsWith('key:')) { const k = sel.slice(4); return [...document.querySelectorAll('.pos-btn')].find(b => b.dataset.key === k) || null; }
  return document.querySelector(sel);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let showing = false;
window.lessonShowMe = async function() {
  if (!L || L.phase !== 'guided' || showing) return;
  const st = currentStep(); if (!st) return;
  const seq = L.lesson.keyboardOnly ? [] : (st.show || (st.target ? [st.target] : []));
  if (!seq.length) { L.help = true; L.hintLevel = 1; showHint(false); return; }
  showing = true; L.help = true; L.hintLevel = 2;
  L.feedback = '👀 Watch the pointer. The lesson is marked "with help"; you can earn the star by redoing it later.'; renderRail();
  const ghost = document.getElementById('ghost-cursor');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    for (const sel of seq) {
      if (!L) break;
      // 'fill:#field=value' types into a form field (L-BOSS steps); anything else is clicked.
      const fill = sel.startsWith('fill:') ? sel.slice(5).match(/^([^=]+)=(.*)$/) : null;
      const el = resolveTarget(fill ? fill[1] : sel); if (!el) continue;
      // A step can happen inside a dialog (Option Menu → Reports); any other dialog is closed first.
      const modal = document.getElementById('sim-modal'); if (!modal.classList.contains('hidden') && !modal.contains(el)) closeModal();
      el.scrollIntoView({ block: 'nearest' });
      const r = el.getBoundingClientRect();
      ghost.classList.remove('hidden');
      ghost.style.left = (r.left + r.width / 2) + 'px'; ghost.style.top = (r.top + r.height / 2) + 'px';
      await sleep(reduce ? 150 : 650);
      ghost.classList.add('ghost-press');
      if (fill) { el.focus(); el.value = fill[2]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } else el.click();
      await sleep(250); ghost.classList.remove('ghost-press');
      await sleep(reduce ? 100 : 300);
    }
  } finally { ghost.classList.add('hidden'); showing = false; }
};
window.lessonConfirm = () => emit('lesson_confirm');
window.lessonScreen = v => { switchView(v); if (L) { renderRail(); applyLessonSpotlight(true); } };

// ---------- Spotlight ----------
function clearLessonSpotlight() { document.querySelectorAll('.lesson-spot').forEach(el => el.classList.remove('lesson-spot', 'tour-spotlight')); }
function applyLessonSpotlight(scroll) {
  if (!L) return;
  const st = currentStep();
  const want = st && st.target && (L.phase === 'guided' || L.hintLevel >= 1) ? resolveTarget(st.target) : null;
  document.querySelectorAll('.lesson-spot').forEach(el => { if (el !== want) el.classList.remove('lesson-spot', 'tour-spotlight'); });
  if (want && !want.classList.contains('lesson-spot')) { want.classList.add('lesson-spot', 'tour-spotlight'); if (scroll) want.scrollIntoView({ block: 'nearest' }); }
}

// ---------- Read lessons: pages, then a short check with feedback on every option ----------
window.readPage = d => { if (!L) return; const n = L.lesson.pages.length; L.page = Math.max(0, L.page + d); if (L.page >= n) { L.phase = 'quiz'; L.quiz = 0; L.answered = null; } renderRail(); };
window.answerQuiz = i => {
  if (!L) return;
  const q = L.lesson.quiz[L.quiz]; const opt = q.options[i];
  L.answered = i; if (!opt.ok) { L.quizMiss++; setResult(L.lesson.id, { quizMisses: Math.max(L.quizMiss, lessonResult(L.lesson.id).done ? (lessonResult(L.lesson.id).quizMisses || 0) : 0) }); saveState(); }
  renderRail();
};
window.nextQuiz = () => {
  if (!L) return;
  L.quiz++; L.answered = null;
  if (L.quiz >= L.lesson.quiz.length) {
    const tk = L.lesson.kind === 'ticket', sim = L.lesson.kind === 'sim', patch = { done: true, quizMisses: L.quizMiss, help: L.quizMiss > 0 || (tk && L.help) || (sim && !!lessonResult(L.lesson.id).help), doneAt: new Date().toISOString().slice(0, 10) };
    if (tk) patch.attempts = (lessonResult(L.lesson.id).attempts || 0) + 1;
    setResult(L.lesson.id, patch);
    state.learning.current = null; L.phase = 'debrief'; saveState();
  }
  renderRail();
};
// The orientation tour is lesson 0.2.
function onOrientationDone() {
  setResult('0.2', { started: true, done: true, doneAt: new Date().toISOString().slice(0, 10) });
  if (state.learning.current && state.learning.current.id === '0.2') state.learning.current = null;
  saveState(); evaluateMissions();
}

// ---------- L-BOSS look-don't-change mode (plan §4.3, review Q3) ----------
const LBOSS_EDIT_ACTIONS = ['openNewPluForm','saveNewPluRecord','postPluChange','deploySingleSatellite','addClientRecord','addOperatorRecord','addPriceBatch','applyBatchBestPrice',
  'stageImportCsv','toggleImportArchiveBit','runInboxImport','executeSqlFile','deployAllChanges','reprocessUnproc','setSecRule','postInventoryEntry','saveFormObj','editFormObj',
  'toggleTermGroup','linkTlzr','communicateNow','togglePolling','reprocessDay','vipFreezeToggle','setLbossLogin','toggleLbossOpen','runSqlTest'];
// Called from 20-startup.js, after every script has defined its actions.
function guardLbossActions() { LBOSS_EDIT_ACTIONS.forEach(name => {
  const orig = window[name]; if (typeof orig !== 'function') return;
  window[name] = function() {
    const free = !L && typeof lbossReadOnlyNow === 'function' && lbossReadOnlyNow();
    if (((L && L.lesson.lbossReadOnly) || free) && currentView === 'lboss') {
      posAlert('Trainer: look, don\'t change', free
        ? 'In the Guided register L-BOSS is read-only until you reach <strong>Module 3</strong>. <div class="u-mt12"><button class="lv-btn lv-btn-primary lv-btn-sm" onclick="closeModal(); setRegisterMode(\'full\')">Switch to Full</button></div>'
        : 'In this lesson L-BOSS is read-only. Changing items and settings is covered in <strong>Module 3</strong>.');
      emit('readonly_blocked', { action: name }); return;
    }
    emit('lboss_action', { action: name });
    return orig.apply(this, arguments);
  };
}); }
function setReadOnlyBanner(on, mode) {
  let b = document.getElementById('lboss-readonly-banner');
  if (!b) {
    const view = document.getElementById('view-lboss'); if (!view) return;
    b = document.createElement('div'); b.id = 'lboss-readonly-banner'; b.className = 'trainer-note';
    b.innerHTML = '<span class="trainer-tag">Training aid</span><span>Look, don\'t change: in this lesson L-BOSS is read-only. Editing is covered in Module 3.</span>';
    view.insertBefore(b, view.firstElementChild);   // above the L-BOSS window
  }
  b.lastElementChild.innerHTML = mode === 'free'
    ? 'Look, don\'t change: in the Guided register L-BOSS is read-only until Module 3. Choose <strong>Full</strong> at the top of the page to change things now.'
    : 'Look, don\'t change: in this lesson L-BOSS is read-only. Editing is covered in Module 3.';
  b.classList.toggle('hidden', !on);
}

// ---------- Rail ----------
function stripTags(h) { return String(h).replace(/<[^>]+>/g, ''); }
// Reading lessons (0.1, 0.3): the page text sits in the main area in a reading panel, instead of a dimmed Home page
// with a "Continue" card for the lesson you are already in (design fix, 17 Dec). During the quick check the panel
// shows every page, so the trainee can look back while answering in the rail.
function renderReadStage() {
  const on = !!(L && L.lesson.kind === 'read' && (L.phase === 'read' || L.phase === 'quiz'));
  document.body.classList.toggle('read-stage-on', on);
  let st = document.getElementById('read-stage');
  if (!on) { if (st) st.innerHTML = ''; return; }
  if (!st) { const host = document.querySelector('.view-container'); if (!host) return; st = document.createElement('section'); st.id = 'read-stage'; st.className = 'read-stage'; st.setAttribute('aria-live', 'polite'); host.prepend(st); }
  const { lesson } = L, mod = lesson.module, n = lesson.pages.length, quiz = L.phase === 'quiz';
  const kicker = `${mod.label ? escHtml(mod.label) : 'Module ' + escHtml(String(mod.num))} · Lesson ${escHtml(lesson.id)}`;
  st.innerHTML = `<div class="rs-kicker">${kicker} · ${quiz ? 'Quick check' : `Page ${L.page + 1} of ${n}`}</div>
    <h2 class="rs-title">${escHtml(lesson.title)}</h2>
    ${quiz ? `<p class="rs-note">Answer the quick check on the left. The pages are here if you want to look back.</p>
      <div class="rs-body">${lesson.pages.join('<hr class="rs-sep">')}</div>`
    : `<div class="rs-body">${lesson.pages[L.page]}</div>
      <div class="rs-actions"><button class="lv-btn" onclick="readPage(-1)" ${L.page === 0 ? 'disabled' : ''}>← Back</button><button class="lv-btn lv-btn-primary" onclick="readPage(1)">${L.page === n - 1 ? 'Quick check →' : 'Next →'}</button></div>`}`;
}
function renderRail() {
  renderReadStage();
  const rail = document.getElementById('lesson-rail'); if (!rail) return;
  if (!L) { rail.innerHTML = ''; return; }
  const { lesson } = L, mod = lesson.module, mLessons = mod.lessons;
  const pos_ = mLessons.indexOf(lesson);
  const dots = mLessons.map(l => `<span class="rail-dot ${lessonMark(l.id).cls}${l === lesson ? ' current' : ''}" title="${escHtml(l.id + ' ' + l.title)}"></span>`).join('');
  let body = '';
  const screens = '';   // the program tabs above the store replace the old rail screen buttons
  const fb = L.feedback ? `<div class="rail-feedback" role="status" aria-live="polite">${L.feedback}</div>` : `<div class="rail-feedback empty" role="status" aria-live="polite"></div>`;

  const t = lesson.ticket;
  const ticketCard = t ? `<div class="ticket-card"><div class="ticket-head"><span class="ticket-no">${lesson.kind === 'check' ? 'Practical' : 'Ticket'} ${escHtml(lesson.id)}</span><span class="badge">${escHtml(t.priority || 'Normal')}</span></div>
      <div class="ticket-from">From: ${escHtml(t.from)}</div><div class="ticket-text">“${escHtml(t.text)}”</div></div>` : '';
  const hiddenGoals = (lesson.fade || 0) >= 2;
  if (L.phase === 'brief' && isCheck()) {
    const cap = lesson.id === 'CAP', r = lessonResult(lesson.id), n = cap ? COURSE.filter(m => m.lessons && !m.stretch && m.id !== 'MC' && m.id !== 'M0').length * 2 : CHECK_QUESTIONS, need = Math.ceil(n * CHECK_PASS);
    const sc = typeof r.examScore === 'number' ? `${Math.round(r.examScore * n)} of ${n}` : '';
    body = `<div class="rail-phase solo">${cap ? 'Capstone' : 'Module check'}</div>
      <p class="rail-why">${cap ? `Two parts. Pass both to finish the course. ${capstoneSupport() ? 'You are on the core + support track, so the practical has a second lane to rescue.' : 'You are on the core track.'}` : 'Two parts. Pass both to finish the module.'}</p>
      <ol class="rail-steps">
        <li class="${r.examPassed ? 'done' : 'current'}">${r.examPassed ? '<span class="rail-tick" aria-label="done">✓</span>' : ''}<span><strong>Quiz:</strong> ${n} questions${cap ? ', two from every core module' : ''}, one try each. You need ${need} right.${sc ? ` Last try: ${sc}.` : ''}</span></li>
        <li class="${r.examPassed ? 'current' : ''}"><span><strong>Practical:</strong> a job in the store with <strong>no hints</strong> and the Trainer store chips off (the ⚙ Trainer switches stay)${cap ? ', from staging the office PC to closing the lane' : lesson.module.num >= 2 || lesson.module.id === 'M5a' ? ', and something in the store is broken, as on a real call' : ''}.</span></li>
      </ol>
      ${r.examPassed ? `${ticketCard}` : ''}
      <div class="rail-actions">${r.examPassed
        ? `<button class="lv-btn lv-btn-primary" id="ticket-start" onclick="if (L) beginTicket()">Start the practical</button><button class="lv-btn lv-btn-sm" onclick="startCheckQuiz()">Retake the quiz</button>`
        : `<button class="lv-btn lv-btn-primary" id="check-quiz" onclick="startCheckQuiz()">${sc ? 'Try the quiz again' : 'Start the quiz'}</button>`}</div>
      ${sc && !r.examPassed ? `<p class="rail-why u-text-sm">Each try draws different questions. Review the module's lessons first if you like.</p>` : ''}`;
  } else if (L.phase === 'brief') {
    body = `<div class="rail-phase solo">New ticket</div>${ticketCard}
      <p class="rail-why">${escHtml(lesson.why)}</p>
      <div class="rail-label">To close this ticket</div><ul class="rail-steps ticket">${lesson.solo.steps.map(s => `<li><span class="rail-tick">☐</span><span>${hiddenGoals ? '<em>Hidden goal</em>' : s.text}</span></li>`).join('')}</ul>
      <p class="rail-why u-text-sm">${hiddenGoals ? `This time the goals are hidden, as on a real call: work it out from the ticket. Each goal appears when you reach it; <strong>Hint</strong> reveals the next one (and counts as help).${lesson.fade >= 3 ? ' The Trainer store chips are off too (the ⚙ Trainer switches stay): use View Log, as on site.' : ''}` : 'No highlights: find your own way, in any order. Hints are there if you need them.'}</p>
      <div class="rail-actions"><button class="lv-btn lv-btn-primary" id="ticket-start" onclick="if (L) beginTicket()">Take the ticket</button></div>`;
  } else if (L.phase === 'solo' && t) {
    body = `<div class="rail-phase solo">${isCheck() ? 'Module check · practical' : 'Working the ticket'}</div>${ticketCard}
      ${screens}<div class="rail-label">${L.done.length} of ${L.steps.length} done</div>
      <ul class="rail-steps ticket">${L.steps.map((s, i) => { const d = L.done.includes(i); const hid = hiddenGoals && !d && !(L.revealed || []).includes(i); return `<li class="${d ? 'done' : ''}"><span class="rail-tick" aria-label="${d ? 'done' : 'not done'}">${d ? '✓' : '☐'}</span><span>${hid ? '<em>Hidden goal</em>' : s.text}${!d && s.confirm ? `<br><button class="lv-btn lv-btn-sm lv-btn-primary u-mt6" id="lesson-confirm" onclick="lessonConfirm()">${escHtml(s.confirm)}</button>` : ''}</span></li>`; }).join('')}</ul>
      ${fb}
      ${isCheck() ? '<p class="rail-why u-text-sm">No hints in a check. Stuck? Restart, or leave and review the lessons.</p>' : ''}
      <div class="rail-actions">${isCheck() ? '' : '<button class="lv-btn lv-btn-sm" onclick="lessonHint()">Hint</button>'}<button class="lv-btn lv-btn-sm" onclick="restartLessonPhase()" title="Start again from the same store">Restart</button></div>`;
  } else if (L.phase === 'guided' || L.phase === 'solo') {
    const guided = L.phase === 'guided';
    const list = guided
      ? `<ol class="rail-steps">${L.steps.map((s, i) => `<li class="${i < L.idx ? 'done' : i === L.idx ? 'current' : ''}">${i < L.idx ? '<span class="rail-tick" aria-label="done">✓</span>' : i === L.idx ? '<span class="rail-tick" aria-label="current">▶</span>' : '<span class="rail-tick"></span>'}<span>${s.text}${i === L.idx && s.confirm ? `<br><button class="lv-btn lv-btn-sm lv-btn-primary u-mt6" id="lesson-confirm" onclick="lessonConfirm()">${escHtml(s.confirm)}</button>` : ''}</span></li>`).join('')}</ol>`
      : `<div class="rail-goal"><div class="rail-label">Your goal</div>${escHtml(lesson.solo.goal)}</div>
         <div class="rail-label u-mt10">${L.idx} of ${L.steps.length} done</div>
         <ul class="rail-steps solo">${L.steps.slice(0, L.idx).map(s => `<li class="done"><span class="rail-tick">✓</span><span>${escHtml(s.text)}</span></li>`).join('')}</ul>`;
    body = `<div class="rail-phase ${guided ? '' : 'solo'}">${guided ? 'Guided practice' : 'Try it yourself'}</div>
      ${guided ? `<p class="rail-why">${escHtml(lesson.why)}</p>` : ''}
      ${screens}${list}${fb}
      <div class="rail-actions">
        <button class="lv-btn lv-btn-sm" onclick="lessonHint()">Hint</button>
        ${guided ? `<button class="lv-btn lv-btn-sm" onclick="lessonShowMe()">Show me</button>` : ''}
        <button class="lv-btn lv-btn-sm" onclick="restartLessonPhase()" title="Start this part again from a fresh store">Restart</button>
      </div>`;
  } else if (L.phase === 'between') {
    body = `<div class="rail-phase">Guided practice done ✓</div>
      <p class="rail-why">Now do the same job with no steps and no highlights. Hints are still there if you need them.</p>
      <div class="rail-goal"><div class="rail-label">Your goal</div>${escHtml(lesson.solo.goal)}</div>
      <div class="rail-actions"><button class="lv-btn lv-btn-primary" onclick="if (L) beginSolo()">Start: Try it yourself</button></div>`;
  } else if (L.phase === 'read') {
    const n = lesson.pages.length;
    body = `<div class="rail-phase">Read · ${L.page + 1} of ${n}</div><p class="rail-why">${escHtml(lesson.why)}</p>
      <p class="rail-why">The page is in the main area. Use Next when you have read it.</p>
      <div class="rail-actions"><button class="lv-btn lv-btn-sm" onclick="readPage(-1)" ${L.page === 0 ? 'disabled' : ''}>← Back</button><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="readPage(1)">${L.page === n - 1 ? 'Quick check →' : 'Next →'}</button></div>`;
  } else if (L.phase === 'quiz') {
    const q = lesson.quiz[L.quiz], a = L.answered;
    const chosen = a !== null ? q.options[a] : null;
    body = `<div class="rail-phase">${t ? 'What was wrong?' : 'Quick check'} · ${L.quiz + 1} of ${lesson.quiz.length}</div>
      <p class="rail-q">${escHtml(q.q)}</p>
      <div class="rail-options">${q.options.map((o, i) => `<button class="quiz-opt ${a === i ? (o.ok ? 'right' : 'wrong') : ''}" onclick="answerQuiz(${i})" ${chosen && chosen.ok ? 'disabled' : ''}>${escHtml(o.t)}</button>`).join('')}</div>
      ${chosen ? `<div class="rail-feedback" role="status" aria-live="polite">${chosen.ok ? '✓ ' : '✗ '}${escHtml(chosen.why)}${chosen.ok ? '' : ' Try another answer.'}</div>` : ''}
      ${chosen && chosen.ok ? `<div class="rail-actions"><button class="lv-btn lv-btn-primary" onclick="nextQuiz()">${L.quiz === lesson.quiz.length - 1 ? 'Finish' : 'Next question →'}</button></div>` : ''}`;
  } else if (L.phase === 'debrief') {
    const r = lessonResult(lesson.id), nx = nextLesson();
    const d = lesson.debrief || {};
    const cap = lesson.id === 'CAP' && typeof capstoneRubric === 'function' ? capstoneRubric() : null;
    body = `<div class="rail-phase done">${cap ? '★ Capstone passed: ' + cap.grade : isCheck() ? '★ Module check passed' : t ? (r.help ? '● Ticket closed (with help)' : '★ Ticket closed') : (r.help ? '● Lesson done (with help)' : '★ Lesson done')}</div>
      <div class="rail-label">You just…</div><ul class="rail-list">${(d.did || []).map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
      ${cap ? `<div class="rail-label">Rubric</div><ul class="rail-list">${cap.rows.map(x => `<li>${x.ok ? '✓' : '○'} ${escHtml(x.label)}</li>`).join('')}${cap.minutes ? `<li>Time: ${cap.minutes} min (recorded for the report, not graded)</li>` : ''}</ul><div class="rail-actions"><button class="lv-btn lv-btn-sm" onclick="printCertificate()">Print my certificate</button></div>` : ''}
      ${d.matters ? `<div class="rail-label">On a real site this matters because…</div><p class="rail-why">${escHtml(d.matters)}</p>` : ''}
      ${d.mistake ? `<div class="rail-label">Common mistake <span class="draft-tag" title="Drafted for the trainer; the supervisor will replace it with real support experience">draft</span></div><p class="rail-why">${escHtml(d.mistake)}</p>` : ''}
      ${d.real ? `<div class="rail-label">On a real site</div><p class="rail-why">${escHtml(d.real)}</p>` : ''}
      ${r.help ? `<p class="rail-why u-text-sm">Redo the lesson without Show me (or without wrong answers) to earn the ★.</p>` : ''}
      <div class="rail-actions">
        ${nx ? `<button class="lv-btn lv-btn-primary" onclick="startLesson('${nx.id}')">Next: ${escHtml(nx.id)} ${escHtml(nx.title)} →</button>` : ''}
        <button class="lv-btn lv-btn-sm" onclick="startLesson('${lesson.id}')">Practise again</button>
        <button class="lv-btn lv-btn-sm" onclick="leaveLesson()">Back to course</button>
      </div>`;
  }
  rail.innerHTML = `<div class="rail-head">
      <div class="rail-top"><button class="rail-back" onclick="leaveLesson()" title="Back to the course map (your place is kept)">◄ Course</button>${(lesson.views || []).includes('lpos') ? `<button class="rail-back rail-scan" onclick="toggleLessonScanner()" aria-pressed="${document.body.classList.contains('lesson-scan')}">${document.body.classList.contains('lesson-scan') ? 'Hide scanner' : 'Show scanner'}</button>` : ''}</div>
      <div class="rail-module">${mod.label ? escHtml(mod.label) : 'Module ' + escHtml(String(mod.num))} · ${escHtml(mod.title)}</div>
      <h2 class="rail-title">${escHtml(lesson.id)} ${escHtml(lesson.title)}</h2>
      <div class="rail-dots" aria-label="Lesson ${pos_ + 1} of ${mLessons.length}">${dots}<span class="rail-count">Lesson ${pos_ + 1} of ${mLessons.length}</span></div>
    </div><div class="rail-body">${body}</div>`;
}

// ---------- Course map (Learn) ----------
function moduleProgress(m) { const ls = (m.lessons || []).filter(l => !l.optional); return { done: ls.filter(l => lessonDone(l.id)).length, total: ls.length }; }
function missionChip(id) {
  const m = MISSIONS.find(x => x.id === id); if (!m) return '';
  const ok = !!state.missionsDone[id], [gv, gs] = m.go;
  return `<button class="mission-chip ${ok ? 'done' : ''}" onclick="jumpToMissionTarget('${gv}', ${gs ? `'${gs}'` : 'null'})" title="${escHtml(stripTags(m.desc))}">${ok ? '✓' : '○'} ${escHtml(m.title.replace(/^\d+\.\s*/, ''))}</button>`;
}
// Which module cards are open. Starts with the module of the next lesson; the trainee's own clicks are kept.
let openModules = null, lastNextModule = null;
window.toggleModule = (id, open) => { if (!openModules) return; open ? openModules.add(id) : openModules.delete(id); };
function moduleState(m, p) { return p.total && p.done >= p.total ? ['Done', 'badge-ok'] : p.done || m.lessons.some(l => lessonResult(l.id).started) ? ['In progress', 'badge-blue'] : ['Not started', 'badge']; }
function renderCourseNext(cur, nx) {
  const box = document.getElementById('course-next'); if (!box) return;
  const req = ALL_LESSONS.filter(coreLesson), doneN = req.filter(l => lessonDone(l.id)).length;
  const resuming = !!(cur && lessonById(cur.id));
  box.innerHTML = nx ? `<div class="cn-text"><div class="cn-label">${resuming ? 'Continue where you left off' : doneN ? 'Up next' : 'Start here'} · Module ${escHtml(String(nx.module.num))}</div>
      <h2 class="card-title">${escHtml(nx.id)} ${escHtml(nx.title)}</h2>
      <p class="card-desc">${escHtml(nx.why || '')} About ${nx.minutes} min.</p></div>
    <div class="cn-actions"><button class="lv-btn lv-btn-primary" onclick="continueLearning()">${resuming ? 'Continue' : 'Start lesson'}</button>
      <span class="u-muted-sm">${doneN} of ${req.length} required done · <button class="link-btn" onclick="switchView('progress')">Results and report</button></span></div>`
    : `<div class="cn-text"><h2 class="card-title">All required lessons done</h2><p class="card-desc">Print your report from the Progress page, or try the stretch modules and challenges below.</p></div>
    <div class="cn-actions"><button class="lv-btn lv-btn-primary" onclick="switchView('progress')">Open Progress</button></div>`;
}
function renderCourseMap() {
  const box = document.getElementById('course-map'); if (!box) return;
  const cur = state.learning.current;
  const nx = (cur && lessonById(cur.id)) || nextLesson();
  if (!openModules) openModules = new Set();
  // When the next lesson moves on to a new module, open that module too.
  if (nx && nx.module.id !== lastNextModule) { openModules.add(nx.module.id); lastNextModule = nx.module.id; }
  renderCourseNext(cur, nx);
  const card = m => {
    if (!m.lessons) return `<div class="module-card soon ${m.stretch ? 'stretch' : ''}">
        <div class="module-head"><span class="module-num">Module ${escHtml(String(m.num))}</span><span class="badge">Lessons in ${escHtml(m.soon)}</span></div>
        <div class="module-title">${escHtml(m.title)}</div><div class="module-blurb">${escHtml(m.blurb)}</div>
        ${m.missions.length ? `<div class="rail-label u-mt8">Practise now</div><div class="mission-chips">${m.missions.map(missionChip).join('')}</div>` : ''}
      </div>`;
    const p = moduleProgress(m), [stTxt, stCls] = moduleState(m, p);
    return `<details class="module-card" ${openModules.has(m.id) ? 'open' : ''} ontoggle="toggleModule('${m.id}', this.open)">
      <summary><span class="module-sum">
        <span class="module-head"><span class="module-num">${m.label ? escHtml(m.label) : 'Module ' + escHtml(String(m.num))}</span><span class="module-badges"><span class="badge ${stCls}">${stTxt}</span><span class="badge">${p.done} / ${p.total}</span></span></span>
        <span class="module-title">${escHtml(m.title)}</span><span class="module-blurb">${escHtml(m.blurb)}</span></span></summary>
      ${typeof warmupButton === 'function' ? warmupButton(m) : ''}
      <ul class="lesson-list">${m.lessons.map(l => {
        const mk = lessonMark(l.id), resume = cur && cur.id === l.id, isNext = nx && nx.id === l.id;
        return `<li class="${isNext ? 'is-next' : ''}"><span class="lesson-pill ${mk.cls}" title="${mk.label}" aria-label="${mk.label}">${mk.sym}</span>
          <span class="lesson-name">${l.kind === 'ticket' ? '<span class="badge badge-warn">ticket</span> ' : l.kind === 'check' ? '<span class="badge badge-blue">check</span> ' : ''}${escHtml(l.id)} ${escHtml(l.title)}${l.optional ? ' <span class="badge">optional</span>' : ''}${isNext ? ' <span class="next-tag">Up next</span>' : ''}</span>
          <span class="lesson-min">${l.minutes} min</span>
          <button class="lv-btn lv-btn-sm ${isNext ? 'lv-btn-primary' : ''}" onclick="startLesson('${l.id}'${resume ? `, '${cur.phase}'` : ''})">${resume ? 'Continue' : lessonDone(l.id) ? 'Review' : 'Start'}</button></li>`;
      }).join('')}</ul></details>`;
  };
  const core = COURSE.filter(m => !m.stretch), stretch = COURSE.filter(m => m.stretch);
  box.innerHTML = `<div class="course-grid">
      <div class="course-core">${core.map(card).join('')}</div>
      <aside class="course-side">
        <div class="rail-label">Side quest · any time after Module 0</div>
        ${SIDE_QUESTS.map(s => `<div class="module-card side"><div class="module-title">${escHtml(s.title)}</div><div class="module-blurb">${escHtml(s.blurb)}</div>
          <div class="mission-chips">${s.missions.map(missionChip).join('')}</div>
          <button class="lv-btn lv-btn-sm u-mt8" onclick="switchView('${s.view}')">Open ${escHtml(s.title)}</button></div>`).join('')}
      </aside>
    </div>
    <div class="course-divider"><span>Stretch (optional)</span></div>
    <div class="course-core stretch-row">${stretch.map(card).join('')}</div>`;
}

// ---------- Home Continue card + topbar pill ----------
function renderHomeContinue() {
  const box = document.getElementById('home-continue'); if (!box) return;
  const who = state.learner && state.learner.name ? `, ${escHtml(state.learner.name)}` : '';
  const cur = state.learning.current && lessonById(state.learning.current.id);
  const nx = cur || nextLesson();
  const req = ALL_LESSONS.filter(coreLesson), doneN = req.filter(l => lessonDone(l.id)).length;
  const missionsDone = MISSIONS.filter(m => state.missionsDone[m.id]).length;
  const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setText('home-mission-progress', `${doneN} / ${req.length} lessons · ${missionsDone} / ${MISSIONS.length} challenges`);
  const bar = document.getElementById('home-progress-bar'); if (bar) bar.style.width = Math.round(doneN / req.length * 100) + '%';
  setText('next-mission-txt', nx ? `Next: ${nx.id} ${nx.title}` : 'All lessons done');
  if (typeof renderHomeDash === 'function') renderHomeDash();
  if (typeof refreshGreeting === 'function') refreshGreeting();
  if (typeof renderHomeHero !== 'function') return;
  if (!nx) {
    renderHomeHero({ kicker: `All available lessons done${who}`, title: 'More modules arrive in the next phases.', text: 'Keep practising with the challenges on the Course page.', actions: `<button class="hero-btn" onclick="switchView('learn')">Open the course</button>` });
    return;
  }
  const resuming = !!cur, phase = resuming && state.learning.current.phase === 'solo' ? ' · Try it yourself' : '';
  renderHomeHero({
    kicker: `${doneN === 0 && !resuming ? 'Start here' : 'Up next'} · Module ${escHtml(String(nx.module.num))}: ${escHtml(nx.module.title)}`,
    title: `${resuming ? 'Continue ' : ''}${escHtml(nx.id)} ${escHtml(nx.title)}${phase}`,
    text: `${escHtml(nx.why)} About ${nx.minutes} min.`,
    actions: `<button class="hero-btn" onclick="continueLearning()">${resuming ? 'Continue' : 'Start lesson'}</button><button class="hero-link" onclick="switchView('learn')">See the course</button>`
  });
}
window.continueLearning = function() {
  const cur = state.learning.current;
  if (cur && lessonById(cur.id)) { startLesson(cur.id, cur.phase); return; }
  const nx = nextLesson(); if (nx) startLesson(nx.id); else switchView('learn');
};
