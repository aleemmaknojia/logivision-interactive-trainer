// ================== SOFT UNLOCK LEVELS (plan §4.2, §4.3) ==================
// In free practice (no lesson running) the store opens up as the student moves through the course.
//   Guided register: only the keys taught so far are active, with plain captions; L-BOSS is look-don't-change
//                    until Module 3; screens covered later are dimmed and say which module teaches them.
//   Full register:   everything active, authentic labels only. Always one click away in the store bar.
// Lessons keep their own focus keys and are not affected. Trainers and the admin always get Full.

// Which module opens each L-BOSS screen and Tools tab (plan §4.3; 6 and 7 are the stretch modules).
const LBOSS_SCREEN_MODULE = { maint: 1, ej: 1, viewlog: 2, batches: 3, impexp: 3, tasks: 3, entry: 4, report: 4, formmgr: 7 };
const TOOL_TAB_MODULE = { possetup: 6, scanner: 6, filemaint: 7, fixsil: 7, keyrdr: 7 };

function isStaffUser() { const r = signedRole(); return r === 'trainer' || r === 'admin'; }
// The furthest module the student has started (at least 1).
function studentStage() {
  if (isStaffUser()) return 9;
  let stage = 1;
  COURSE.forEach(m => {
    const n = parseInt(m.num, 10); if (!(n > stage) || !m.lessons) return;
    if (m.lessons.some(l => { const r = lessonResult(l.id); return r.done || r.startedAt || r.guided; })) stage = n;
  });
  const cur = state.learning.current && state.learning.current.id;
  if (cur) COURSE.forEach(m => { const n = parseInt(m.num, 10); if (n > stage && (m.lessons || []).some(l => l.id === cur)) stage = n; });
  return stage;
}
// Guided until the student reaches Module 3 (plan §4.2), unless they picked a mode themselves.
function registerMode() {
  if (isStaffUser()) return 'full';
  return (state.registerModes || {})[state.classOwner || ''] || (studentStage() <= 2 ? 'guided' : 'full');
}
function softLocksOn() { return !L && registerMode() === 'guided'; }

function stageKeySet() {
  const stage = studentStage(), set = new Set();
  Object.keys(KEY_MODULE).forEach(k => { if (KEY_MODULE[k] <= stage) set.add(k); });
  return set;
}
// Free practice: set the register's active keys and captions for the current mode.
function applyFreePractice() {
  if (L) return;
  const guided = softLocksOn();
  focusKeys = guided ? stageKeySet() : null;
  focusCaptions = guided;
  if (typeof renderPosButtons === 'function') renderPosButtons();
  markSoftLocks();
}
function lbossReadOnlyNow() { return softLocksOn() && studentStage() < 3; }

// Dim the L-BOSS screens and Tools tabs that a later module covers (Guided only).
function markSoftLocks() {
  const on = softLocksOn(), stage = studentStage();
  const mark = (el, n) => {
    const locked = on && n > stage;
    el.classList.toggle('soft-locked', locked);
    if (locked) { el.title = `Trainer: covered ${n >= 6 ? 'in a stretch module' : 'in Module ' + n}. Switch the register to Full to explore it now.`; el.setAttribute('aria-disabled', 'true'); }
    else { el.removeAttribute('title'); el.removeAttribute('aria-disabled'); }
  };
  document.querySelectorAll('#view-lboss [data-lboss]').forEach(b => mark(b, LBOSS_SCREEN_MODULE[b.dataset.lboss] || 1));
  document.querySelectorAll('#tool-tabs [data-tool]').forEach(b => mark(b, TOOL_TAB_MODULE[b.dataset.tool] || 1));
  if (typeof setReadOnlyBanner === 'function' && !L) setReadOnlyBanner(lbossReadOnlyNow(), 'free');
  const tv = document.getElementById('view-tools');
  if (tv) {
    const lockAll = on && Object.values(TOOL_TAB_MODULE).every(n => n > stage);
    let b = document.getElementById('tools-locked-banner');
    if (!b && lockAll) {
      b = document.createElement('div'); b.id = 'tools-locked-banner'; b.className = 'trainer-note';
      b.innerHTML = '<span class="trainer-tag">Trainer</span><span>PosSetup &amp; Tools are covered in the stretch modules (6 and 7). Look around if you like; to use them now, switch the register to <button class="lv-btn lv-btn-sm" onclick="setRegisterMode(\'full\')">Full</button></span>';
      tv.insertBefore(b, tv.children[1] || null);
    }
    if (b) b.classList.toggle('hidden', !lockAll);
    tv.classList.toggle('tools-soft-locked', lockAll);
  }
}
function softLockAlert(what, n) {
  emit('soft_locked', { what, module: n });
  posAlert('Trainer: not yet', `<strong>${escHtml(what)}</strong> is covered ${n >= 6 ? 'in a stretch module' : 'in Module ' + n}. You can still explore it: switch the register to <strong>Full</strong>.
    <div style="margin-top:12px;"><button class="lv-btn lv-btn-primary lv-btn-sm" onclick="closeModal(); setRegisterMode('full')">Switch to Full</button></div>`);
}
window.setRegisterMode = function(mode) {
  if (L) { showToast('Trainer: the lesson decides which keys are active. Leave it to switch.'); return; }
  const m = mode === 'full' ? 'full' : 'guided';
  state.registerModes = Object.assign({}, state.registerModes, { [state.classOwner || '']: m });
  saveState(); applyFreePractice(); renderStoreBar();
  emit('register_mode', { mode: m });
  showToast(m === 'full' ? 'Full register: every key and screen is active.' : 'Guided register: the keys you have learnt, with captions.');
};
function registerModeToggle() {
  if (isStaffUser()) return '';
  const m = registerMode(), dis = L ? ' disabled' : '';
  const t = L ? 'The lesson decides which keys are active' : 'Guided: the keys you have learnt so far, with captions. Full: everything, as on a real lane.';
  return `<span class="sb-mode" role="group" aria-label="Register mode" title="${t}">
    <button class="sb-chip${m === 'guided' ? ' on' : ''}" aria-pressed="${m === 'guided'}" onclick="setRegisterMode('guided')"${dis}>Guided</button><button class="sb-chip${m === 'full' ? ' on' : ''}" aria-pressed="${m === 'full'}" onclick="setRegisterMode('full')"${dis}>Full</button></span>`;
}

// Hook the screen switches and keep the locks current when the view or progress changes.
function guardSoftLocks() {
  const origSub = window.lbossSub;
  window.lbossSub = function(sub) {
    const n = LBOSS_SCREEN_MODULE[sub] || 1;
    if (softLocksOn() && n > studentStage()) { softLockAlert(({ maint: 'Maintenance', batches: 'Price Batches', report: 'Report & SQL Editor', entry: 'Entry', impexp: 'Import / Export', tasks: 'Tasks / Deploy', viewlog: 'View Log', ej: 'Journal', formmgr: 'Form Manager' })[sub] || sub, n); return; }
    return origSub.apply(this, arguments);
  };
  const origTab = window.toolTab;
  window.toolTab = function(t) {
    const n = TOOL_TAB_MODULE[t] || 1;
    if (softLocksOn() && n > studentStage()) { softLockAlert(({ possetup: 'Pos-Setup', scanner: 'Scanner Definition Table', filemaint: 'FileMaint', fixsil: 'FixSIL', keyrdr: 'KeyRdr' })[t] || t, n); return; }
    return origTab.apply(this, arguments);
  };
  const origSwitch = window.switchView;
  window.switchView = function() { const r = origSwitch.apply(this, arguments); if (!L) markSoftLocks(); return r; };
  applyFreePractice();
}
