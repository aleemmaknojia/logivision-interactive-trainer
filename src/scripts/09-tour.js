// ================== BEGINNER INTERACTIVE SOFTWARE TOUR ==================
// Three-stop orientation shown after the Welcome screen. It stays on Home and only points at things.
const ORIENTATION_STEPS = [
  { title: '1. Your next step', view: 'home', target: '#home-continue', body: 'This card always shows what to do next. Press <strong>Continue</strong> to open the right screen for your current mission.' },
  { title: '2. The store you practise on', view: 'home', target: '#nav-simulators', body: '<strong>L-POS</strong> is the register (front end). <strong>L-BOSS</strong> is the back office. <strong>PosSetup &amp; Tools</strong> configures them. They are one store: changes in L-BOSS reach the register when you send them.' },
  { title: '3. Stuck?', view: 'home', target: '.sidebar-footer', body: '<strong>Guide</strong> has demo logins and every key explained. <strong>Settings</strong> has the province, theme and <strong>Reset store</strong>, which puts the store back to normal without losing your progress.' }
];
let tourSteps = null;
const TOUR_STEPS = [
  {
    title: '1. Left Navigation Sidebar',
    view: 'home', target: '#sidebar',
    body: 'Everything is grouped by how stores work:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>Start Here:</strong> Overview &amp; beginner button map.</li><li><strong>Complete Guide:</strong> Search anything across all 3 manuals.</li><li><strong>L-POS Register:</strong> Front-end cashier checkout terminal.</li><li><strong>L-BOSS Back Office:</strong> Server database, reports, batches &amp; logs.</li><li><strong>PosSetup &amp; Tools / Staging Lab / Missions:</strong> Config, store staging &amp; auto-graded exercises.</li></ul>'
  },
  {
    title: '2. Trainer Tools (Network, Licence, Faults)',
    view: 'home', target: '#btn-trainer',
    body: 'The dashed <strong>Trainer</strong> button opens switches that create real-world problems: take the network down, switch to a demo licence ($100 limit until you run <code>Report_Blank.sql</code> + Deploy all changes), close L-BOSS, or inject an import error. They do not exist in LogiVision; each one names the real cause.'
  },
  {
    title: '3. Barcode Reader & Visual Barcode Shelf',
    view: 'lpos', target: '.scanner-bar',
    body: 'Scan products just like a real store terminal:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>USB Scanner Box:</strong> Plug in a USB scanner (or type any UPC/PLU) and press <code>Enter</code>.</li><li><strong>Beep ON/OFF:</strong> Plays an authentic POS scan tone or error buzz.</li><li><strong>Visual Barcode Shelf:</strong> Shows scannable barcode cards synced live from L-BOSS.</li><li><strong>Unknown Barcodes:</strong> Scanning an unknown UPC gives you a button to create it in L-BOSS immediately!</li></ul>'
  },
  {
    title: '4. L-POS Left Screen (Top Bar, Receipt, Totals & Entry)',
    view: 'lpos', target: '.lpos-left',
    body: 'Authentic 1024&times;768 register display:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>Blue "L-POS" Top Bar Button:</strong> Click it to open PosSetup directly from the lane (changes apply on the next sale).</li><li><strong>Navy Blue Receipt Area:</strong> Shows rung items. Click any line to select it for <strong>Error Correc</strong> or <strong>Item Dsc%</strong>.</li><li><strong>Totals &amp; Customer Boxes:</strong> Live Food Stamp, WIC, Tax 1/2, Balance &amp; Credit Limit.</li></ul>'
  },
  {
    title: '5. L-POS Touchscreen Keypad & Tender Menu',
    view: 'lpos', target: '.lpos-right',
    body: 'Essential register keys for daily checkout:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>Sign On:</strong> Type <code>6</code> then tap <strong>Cshr ID #</strong>.</li><li><strong>@/for:</strong> Quantity or split-price (<code>5 [@/for] 3 [@/for] 1.00 [Produce]</code> = $1.67).</li><li><strong>Sub Total:</strong> Switches keypad to the <strong>Tender Menu</strong> (Cash, MC Visa, WIC, Pickup, Loan, Media Swap).</li><li><strong>Hold &amp; Recall / Price Check:</strong> Suspend baskets with a slip or verify item prices.</li></ul>'
  },
  {
    title: '6. Authentic L-BOSS Menu Toolbar (Back Office 001-901)',
    view: 'lboss', sub: 'maint', target: '#lboss-top-toolbar',
    body: 'This is the classic Windows L-BOSS server interface:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>File: Login/Out:</strong> Switch security levels (0 = Locked to 7 = Programmer).</li><li><strong>Execute Command File:</strong> Run <code>Report_Blank.sql</code> to clear the $100 Demo Limit.</li><li><strong>View Internal Process / Polling:</strong> Watch live Mailslots &amp; lane sync traffic.</li><li><strong>Pending Deploy:</strong> Shows edits queued for L-POS Inbox.</li></ul>'
  },
  {
    title: '7. PLU Maintenance, + New PLU & Green Satellite',
    view: 'lboss', sub: 'maint', target: '#lboss-workspace',
    body: 'How back-office changes reach the lanes:<br/><ul class="tour-list" style="margin-top:6px;"><li>Click any PLU on the left or click <strong>+ New PLU / Barcode</strong> to create a product.</li><li>Click <strong>Post Changes</strong> to stage the edit.</li><li>Click the <strong>Green Satellite button</strong> to push updates live into L-POS Inbox immediately!</li></ul>'
  },
  {
    title: '8. Real-Time Store Sync (Outbox ⇄ Polling ⇄ L-BOSS)',
    view: 'lboss', sub: 'polling', target: '#comms-pill',
    body: 'Frontend and backend stay connected continuously:<br/><ul class="tour-list" style="margin-top:6px;"><li>Every L-POS sale drops a <code>.sil</code> file into Register 001\'s <code>Outbox</code>.</li><li><strong>Polling.exe</strong> automatically absorbs those sales into L-BOSS EJ receipts, End-of-Day Reports, SQL (<code>RPT_ITM_S</code>), and Item Stock/Sold counts.</li><li>The <strong>bell</strong> at the top right shows the store sync: a number means files are waiting.</li></ul>'
  },
  {
    title: '9. PosSetup & Store Utilities',
    view: 'tools', tool: 'scanner', target: '#view-tools',
    body: 'Configure terminals and repair Paradox files:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>Pos-Setup:</strong> Turn on Compulsory Cash or split <code>Scanner.001</code> out of <code>PAL</code>.</li><li><strong>Scanner Definition Table:</strong> Strip raw prefixes (e.g. <code>1-Key</code> A0 + <code>2-PLU</code> 6489057600 + <code>4-EXTEND</code>).</li><li><strong>FileMaint.exe / FixSIL / KeyRdr:</strong> Close L-BOSS before Re-Indexing Paradox tables!</li></ul>'
  },
  {
    title: '10. Staging Lab, Complete Guide & 12 Missions',
    view: 'home', target: '#home-continue',
    body: 'You are ready to practice:<br/><ul class="tour-list" style="margin-top:6px;"><li><strong>Staging Lab:</strong> Test <code>BackOffice</code> / <code>POS</code> / <code>Training123</code> / <code>LANE1</code> + complete the install checklist.</li><li><strong>Complete Guide:</strong> Search any command, database table, or keyboard shortcut.</li><li><strong>12 Missions:</strong> Click <strong>Missions (0/12)</strong> in the top bar anytime—every step auto-grades as you practice!</li></ul>'
  }
];

let tourIdx = -1;
function clearTourSpotlight() {
  document.querySelectorAll('.tour-spotlight').forEach(el => el.classList.remove('tour-spotlight'));
}
window.startGuidedTour = function(stepIndex, which) {
  tourSteps = which === 'full' ? TOUR_STEPS : ORIENTATION_STEPS;
  tourIdx = typeof stepIndex === 'number' ? stepIndex : 0;
  renderTourStep();
};
window.stepGuidedTour = function(delta) {
  const next = tourIdx + delta;
  if (next >= tourSteps.length) { closeGuidedTour(true); return; }
  if (next < 0) return;
  tourIdx = next;
  renderTourStep();
};
window.closeGuidedTour = function(completed) {
  clearTourSpotlight();
  tourIdx = -1;
  document.getElementById('tour-card').classList.add('hidden');
  state.tourDone = true;
  saveState();
  if (completed) showToast(tourSteps === TOUR_STEPS ? 'Tour complete.' : 'You are ready. Press Continue to start.');
  if (tourSteps !== TOUR_STEPS) { onOrientationDone(); switchView('home'); }
};
function renderTourStep() {
  clearTourSpotlight();
  const s = tourSteps[tourIdx];
  if (!s) return;
  switchView(s.view);
  if (s.view === 'lboss' && s.sub) lbossSub(s.sub);
  if (s.view === 'tools' && s.tool) toolTab(s.tool);

  document.getElementById('tour-step-badge').textContent = `Step ${tourIdx + 1} / ${tourSteps.length}`;
  document.getElementById('tour-title').textContent = s.title;
  document.getElementById('tour-body').innerHTML = s.body;
  document.getElementById('tour-prev-btn').disabled = tourIdx === 0;
  document.getElementById('tour-next-btn').textContent = tourIdx === tourSteps.length - 1 ? 'Finish ✓' : 'Next →';
  document.getElementById('tour-card').classList.remove('hidden');

  setTimeout(() => {
    const el = s.target ? document.querySelector(s.target) : null;
    if (el) {
      el.classList.add('tour-spotlight');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 60);
}
