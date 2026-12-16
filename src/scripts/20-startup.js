// ================== STARTUP (always the last script): Welcome (first run) then a 3-stop orientation ==================
guardLbossActions();
function isWelcomeOpen() { return !document.getElementById('sim-modal').classList.contains('hidden') && document.getElementById('modal-title').textContent === 'Welcome'; }
window.showWelcome = function() {
  openModal('Welcome', `<div style="display:flex; flex-direction:column; gap:12px;">
    <p style="margin:0; font-size:14px; line-height:1.5;">This trainer helps you become familiar with <strong>LogiVision</strong>: the <strong>L-POS</strong> register (front end) and the <strong>L-BOSS</strong> back office. Plan on about one module a week during your practicum.</p>
    <label class="field-label">Your name (shown on your progress report)<input id="wel-name" class="lv-input" placeholder="First and last name" onkeydown="if(event.key==='Enter'){event.preventDefault();finishWelcome();}"/></label>
    <fieldset style="border:1px solid var(--border); border-radius:8px; padding:8px 12px;"><legend style="font-size:12.5px; font-weight:700; padding:0 4px;">Track</legend>
      <label style="display:block; font-size:13px; margin:4px 0;"><input type="radio" name="wel-track" value="core" checked/> Core: register, back office, staging and basic troubleshooting</label>
      <label style="display:block; font-size:13px; margin:4px 0;"><input type="radio" name="wel-track" value="core+support"/> Core + support stretch: adds communication and log troubleshooting</label>
    </fieldset>
    <div style="font-size:12.5px; color:var(--muted);">Store taxes are set for <strong>Manitoba</strong> (GST 5% + RST 7%). You can change this later in Settings.</div>
    <div style="display:flex; justify-content:flex-end; gap:8px;"><button class="lv-btn lv-btn-primary" onclick="finishWelcome()">Start →</button></div>
  </div>`);
};
window.finishWelcome = function() {
  const track = (document.querySelector('input[name="wel-track"]:checked') || {}).value || 'core';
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
// Every start opens on the sign-in screen (Student / Trainer, or the local admin); see 19-class.js.
classGateStart();
