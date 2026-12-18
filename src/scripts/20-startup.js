// ================== STARTUP (always the last script): Welcome (first run) then a 3-stop orientation ==================
guardLbossActions();
guardSoftLocks();
function isWelcomeOpen() { return !document.getElementById('sim-modal').classList.contains('hidden') && document.getElementById('modal-title').textContent === 'Welcome'; }
// Design review F23: the name comes from the class account when there is one; Core is the default and "stretch" is explained.
window.showWelcome = function() {
  const known = (typeof CLS !== 'undefined' && CLS && CLS.name) || '';
  openModal('Welcome', `<div class="lv-stack-lg">
    <p style="margin:0; line-height:1.5;">This trainer helps you become familiar with <strong>LogiVision</strong>: the <strong>L-POS</strong> register (front end) and the <strong>L-BOSS</strong> back office. Plan on about one module a week during your practicum.</p>
    <label class="field-label">Your name (shown on your progress report)<input id="wel-name" class="lv-input" placeholder="First and last name" value="${escHtml(known)}" onkeydown="if(event.key==='Enter'){event.preventDefault();finishWelcome();}"/></label>
    ${trackField('core')}
    <div class="u-muted">Store taxes are set for <strong>Manitoba</strong> (GST 5% + PST 7%, on every item). You can change this later in Settings.</div>
    <div style="display:flex; justify-content:flex-end; gap:8px;"><button class="lv-btn lv-btn-primary" onclick="finishWelcome()">Start →</button></div>
  </div>`);
};
window.finishWelcome = function() {
  const track = (document.getElementById('set-track') || {}).value || 'core';
  state.learner = { name: document.getElementById('wel-name').value.trim(), track, theme: 'dark', startedAt: new Date().toISOString().slice(0, 10) };
  closeModal(); saveState(); evaluateMissions();
  startGuidedTour(0);
};
// Called when the desktop wrapper's saved progress arrives after startup.
function refreshLearnerUi() {
  applyTheme();
  if (state.learner && isWelcomeOpen()) closeModal();
  if (state.learner) { const l = state.learner; l.lastVisit = new Date().toISOString().slice(0, 10); }
}
renderPosButtons();
renderLposAll();
evaluateMissions();
applyTheme();
// Every start opens on the sign-in screen (Student / Trainer); see 19-class.js.
classGateStart();
