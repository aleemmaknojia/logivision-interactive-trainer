// ================== DASHBOARD: greeting, search, store-sync bell, Home cards and activity chart ==================

// ---------- Greeting (Home only) ----------
function firstName() {
  const n = (typeof CLS !== 'undefined' && CLS && CLS.name) || (state.learner && state.learner.name) || '';
  return String(n).trim().split(/\s+/)[0] || '';
}
function refreshGreeting() {
  const g = document.getElementById('page-greeting'); if (!g) return;
  g.textContent = currentView === 'home' || currentView === 'tclass' || currentView === 'admin' ? `Hi ${firstName() || 'there'},` : '';
}

// ---------- Search: lessons, practice challenges and pages ----------
const searchUi = { items: [], idx: -1 };
function searchIndex() {
  const out = [], role = signedRole(), staff = role === 'trainer' || role === 'admin';
  if (role === 'admin') return [{ kind: 'Page', label: VIEW_META.admin[0], sub: VIEW_META.admin[1], go: () => switchView('admin') }];
  // Trainers: a lesson opens its answer key in Preview course; challenges belong to the student course.
  ALL_LESSONS.forEach(l => out.push({ kind: 'Lesson', label: `${l.id} ${l.title}`, sub: `Module ${l.module.num}: ${l.module.title}`, go: () => staff ? previewLesson(l.id) : startLesson(l.id) }));
  if (!staff) MISSIONS.forEach(m => out.push({ kind: 'Challenge', label: m.title.replace(/^\d+\.\s*/, ''), sub: 'Practice challenge', go: () => jumpToMissionTarget(m.go[0], m.go[1]) }));
  if (typeof GLOSSARY !== 'undefined') GLOSSARY.forEach(g => out.push({ kind: 'Word', label: g.term, sub: g.def.split('. ')[0], extra: g.aka.join(' '), go: () => openGlossaryTerm(g.term) }));
  Object.keys(VIEW_META).forEach(v => {
    if (allowedView(v) !== v || (staff && PREVIEW_VIEWS.includes(v)) || (staff && v === 'results')) return;
    out.push({ kind: 'Page', label: v === 'home' ? 'Home' : VIEW_META[v][0], sub: VIEW_META[v][1], go: () => switchView(v) });
  });
  return out;
}
function renderSearch(q) {
  const box = document.getElementById('search-results'), input = document.getElementById('global-search');
  q = q.trim().toLowerCase();
  if (!q) { box.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); searchUi.items = []; return; }
  const words = q.split(/\s+/);
  searchUi.items = searchIndex().filter(it => { const t = (it.label + ' ' + it.sub + ' ' + (it.extra || '')).toLowerCase(); return words.every(w => t.includes(w)); }).slice(0, 8);
  searchUi.idx = searchUi.items.length ? 0 : -1;
  box.innerHTML = searchUi.items.length ? searchUi.items.map((it, i) => `<button type="button" class="search-item${i === searchUi.idx ? ' active' : ''}" role="option" aria-selected="${i === searchUi.idx}" data-i="${i}">
      <span class="search-kind">${it.kind}</span><span class="search-label">${escHtml(it.label)}</span><span class="search-sub">${escHtml(it.sub)}</span></button>`).join('')
    : '<div class="search-empty">Nothing found. Try a lesson number or a key name.</div>';
  box.classList.remove('hidden'); input.setAttribute('aria-expanded', 'true');
}
function pickSearch(i) {
  const it = searchUi.items[i]; if (!it) return;
  const input = document.getElementById('global-search'); input.value = ''; renderSearch(''); input.blur();
  it.go();
}
(function wireSearch() {
  const input = document.getElementById('global-search'), box = document.getElementById('search-results');
  if (!input) return;
  input.addEventListener('input', () => renderSearch(input.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { input.value = ''; renderSearch(''); return; }
    if (!searchUi.items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      searchUi.idx = (searchUi.idx + (e.key === 'ArrowDown' ? 1 : -1) + searchUi.items.length) % searchUi.items.length;
      box.querySelectorAll('.search-item').forEach((b, i) => { b.classList.toggle('active', i === searchUi.idx); b.setAttribute('aria-selected', i === searchUi.idx); });
    } else if (e.key === 'Enter') { e.preventDefault(); pickSearch(Math.max(0, searchUi.idx)); }
  });
  box.addEventListener('mousedown', e => { const b = e.target.closest('.search-item'); if (b) { e.preventDefault(); pickSearch(+b.dataset.i); } });
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) box.classList.add('hidden'); }, 120));
})();

// ---------- Store-sync bell ----------
function renderSyncPanel(onlyIfOpen) {
  const p = document.getElementById('sync-panel'); if (!p || (onlyIfOpen && p.classList.contains('hidden'))) return;
  const out = state.posOutbox.length, inn = typeof changesWaiting === 'function' ? changesWaiting() : 0;
  const status = state.networkDown ? ['dot-err', 'The network is down: sales wait in the lane\'s Outbox.'] : state.pollingStopped ? ['dot-err', 'Polling is paused: nothing moves until it is started.'] : (out || inn) ? ['dot-warn', 'Files are waiting to move between the lane and the back office.'] : ['dot-ok', 'The lane and the back office are in sync.'];
  p.innerHTML = `<div class="sync-head"><span class="dot ${status[0]}" aria-hidden="true"></span><strong>Store sync</strong></div>
    <p class="sync-text">${status[1]}</p>
    <div class="sync-row"><span>Outbox (sales from register 001)</span><strong>${out}</strong></div>
    <div class="sync-row"><span>Inbox (changes for the lane)</span><strong>${inn}</strong></div>
    <div class="sync-actions"><button class="lv-btn lv-btn-sm" onclick="closeSyncPanel(); switchView('lpos')">Register</button><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="closeSyncPanel(); switchView('lboss'); lbossSub('polling')">Open Polling</button></div>`;
}
window.toggleSyncPanel = function() {
  const p = document.getElementById('sync-panel'), b = document.getElementById('comms-pill');
  const open = p.classList.contains('hidden');
  p.classList.toggle('hidden', !open); b.setAttribute('aria-expanded', String(open));
  if (open) renderSyncPanel();
};
window.closeSyncPanel = function() { const p = document.getElementById('sync-panel'); if (p) p.classList.add('hidden'); const b = document.getElementById('comms-pill'); if (b) b.setAttribute('aria-expanded', 'false'); };
document.addEventListener('mousedown', e => { if (!e.target.closest('#sync-panel, #comms-pill')) closeSyncPanel(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSyncPanel(); });

// ---------- Home: hero card (three slides) ----------
let heroIdx = 0, heroData = null;
const HERO_ART = `<svg viewBox="0 0 260 210" role="img" aria-label="A store register with a scanner, receipt and price tags">
  <ellipse cx="130" cy="196" rx="112" ry="10" fill="#1e40af" opacity=".35"/>
  <rect x="26" y="120" width="208" height="16" rx="4" fill="#fb923c"/>
  <rect x="38" y="136" width="64" height="58" rx="4" fill="#f97316"/><rect x="46" y="146" width="48" height="8" rx="2" fill="#fdba74"/><rect x="46" y="160" width="48" height="8" rx="2" fill="#fdba74"/>
  <rect x="160" y="136" width="62" height="58" rx="4" fill="#60a5fa"/><g fill="#93c5fd"><rect x="168" y="144" width="46" height="4" rx="2"/><rect x="168" y="153" width="46" height="4" rx="2"/><rect x="168" y="162" width="46" height="4" rx="2"/><rect x="168" y="171" width="46" height="4" rx="2"/></g>
  <rect x="98" y="58" width="78" height="54" rx="6" fill="#0f172a"/><rect x="103" y="63" width="68" height="44" rx="3" fill="#2563eb"/>
  <g fill="#bfdbfe"><rect x="109" y="69" width="34" height="4" rx="2"/><rect x="109" y="77" width="44" height="4" rx="2"/><rect x="109" y="85" width="28" height="4" rx="2"/></g><rect x="145" y="91" width="20" height="10" rx="2" fill="#22c55e"/>
  <rect x="131" y="112" width="12" height="8" fill="#334155"/><rect x="116" y="117" width="42" height="5" rx="2" fill="#475569"/>
  <path d="M188 78 l18 -14 a6 6 0 0 1 8 2 l2 3 a6 6 0 0 1 -2 8 l-18 12 z" fill="#facc15"/><path d="M190 80 L168 116" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3"/>
  <rect x="56" y="92" width="28" height="28" rx="3" fill="#f8fafc"/><path d="M60 98h20M60 104h16M60 110h20" stroke="#94a3b8" stroke-width="2"/>
  <path d="M196 106 h22 l-6 14 h-16 z" fill="#2563eb" opacity=".0"/>
  <rect x="200" y="96" width="30" height="24" rx="4" fill="#1d4ed8"/><path d="M206 96 v-6 a9 9 0 0 1 18 0 v6" fill="none" stroke="#1d4ed8" stroke-width="3"/>
  <g transform="translate(14 26) rotate(-6)"><rect width="70" height="26" rx="6" fill="#ffffff"/><circle cx="13" cy="13" r="7" fill="#f97316"/><rect x="25" y="7" width="36" height="4" rx="2" fill="#cbd5e1"/><g fill="#facc15"><circle cx="28" cy="18" r="2.2"/><circle cx="35" cy="18" r="2.2"/><circle cx="42" cy="18" r="2.2"/><circle cx="49" cy="18" r="2.2"/></g></g>
  <g transform="translate(184 18) rotate(5)"><rect width="66" height="26" rx="6" fill="#ffffff"/><path d="M10 7h4v12h-4zM16 7h2v12h-2zM20 7h4v12h-4zM26 7h2v12h-2zM30 7h3v12h-3z" fill="#0f172a"/><rect x="38" y="8" width="20" height="4" rx="2" fill="#cbd5e1"/><rect x="38" y="15" width="14" height="4" rx="2" fill="#22c55e"/></g>
</svg>`;
function heroSlides() {
  const d = heroData || {};
  const flow = { kicker: 'How the store fits together', title: 'One store, two places', text: 'The L-POS lane sells from its own copy of the items. Finished sales wait in its Outbox; price changes from the L-BOSS back office arrive in its Inbox.', actions: `<button class="hero-btn" onclick="switchView('lpos')">Open the register</button><button class="hero-link" onclick="switchView('lboss')">Back office</button>` };
  const nm = MISSIONS.find(m => !state.missionsDone[m.id]);
  const challenge = nm ? { kicker: 'Practice challenge', title: nm.title.replace(/^\d+\.\s*/, ''), text: nm.desc, actions: `<button class="hero-btn" onclick="jumpToMissionTarget('${nm.go[0]}', ${nm.go[1] ? `'${nm.go[1]}'` : 'null'})">Try it</button><button class="hero-link" onclick="switchView('learn')">All challenges</button>` }
    : { kicker: 'Practice challenges', title: 'All challenges done', text: 'Every practice challenge is complete. Try them again any time from the Course page.', actions: `<button class="hero-btn" onclick="switchView('learn')">Open the course</button>` };
  const out = [d];
  if (typeof dailyAvailable === 'function' && dailyAvailable()) {
    const ds = dailyState(), done = dailyDoneToday();
    out.push({ kicker: 'Daily 5', title: done ? 'Done for today ✓' : 'Five minutes to keep it fresh',
      text: done ? `Today: ${escHtml(ds.lastScore || '')} right${ds.streak > 1 ? ` · ${ds.streak} days in a row` : ''}. Come back tomorrow: what you miss comes back.` : 'Two quiz questions, one "what would you check first?", one glossary card and one register task, from what you have already learnt.',
      actions: `<button class="hero-btn" onclick="startDaily5()">${done ? 'Do another' : 'Start Daily 5'}</button>${refresherDue() ? '<button class="hero-link" onclick="openRefresher()">Redo the practicals</button>' : ''}` });
  }
  out.push(flow, challenge);
  return out;
}
function renderHomeHero(data) {
  if (data) heroData = data;
  const box = document.getElementById('home-continue'); if (!box || !heroData) return;
  const slides = heroSlides(), s = slides[heroIdx] || slides[0];
  // Daily 5 and the refresher stay one click away on the first card, not only behind the dots.
  const daily = heroIdx === 0 && typeof dailyAvailable === 'function' && dailyAvailable()
    ? `<button class="hero-link" onclick="startDaily5()">${dailyDoneToday() ? 'Daily 5 done ✓' : 'Daily 5 (5 min)'}</button>${refresherDue() ? '<button class="hero-link" onclick="openRefresher()">Redo the practicals</button>' : ''}` : '';
  box.innerHTML = `<div class="hero-art" aria-hidden="${heroIdx ? 'true' : 'false'}">${HERO_ART}</div>
    <div class="hero-body">
      <div class="hero-kicker">${s.kicker}</div>
      <h2 class="hero-title">${s.title}</h2>
      <p class="hero-text">${s.text}</p>
      <div class="hero-actions">${s.actions}${daily}</div>
      <div class="hero-dots" role="group" aria-label="Cards">${slides.map((x, i) => `<button type="button" class="hero-dot${i === heroIdx ? ' active' : ''}" aria-label="${escHtml(String(x.kicker || 'Next lesson').replace(/<[^>]+>/g, ''))}" aria-pressed="${i === heroIdx}" onclick="setHero(${i})"></button>`).join('')}</div>
    </div>`;
}
window.setHero = function(i) { heroIdx = i; renderHomeHero(); const d = document.querySelectorAll('.hero-dot')[i]; if (d) d.focus(); };

// ---------- Home: modules, practice areas, activity chart ----------
const MODULE_ICONS = [
  ['#fde2e4', '#e11d48', '<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>'],
  ['#ffedd5', '#ea580c', '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/>'],
  ['#dbeafe', '#2563eb', '<rect x="2" y="7" width="20" height="12" rx="2"/><path d="M6 7V5h12v2"/><line x1="2" y1="12" x2="22" y2="12"/>'],
  ['#dcfce7', '#16a34a', '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'],
  ['#ede9fe', '#7c3aed', '<polygon points="12 2 15 9 22 9 16.5 13.5 18.5 21 12 16.5 5.5 21 7.5 13.5 2 9 9 9"/>']
];
const PATHS = [
  { view: 'lpos', title: 'L-POS Register', blurb: 'Ring sales, tenders, refunds and the drawer.', views: ['lpos'] },
  { view: 'lboss', title: 'L-BOSS Back Office', blurb: 'Items, prices, batches, polling and security.', views: ['lboss'] },
  { view: 'tools', title: 'PosSetup & Staging Lab', blurb: 'PosSetup & Tools, scanner rules and the Staging Lab.', views: ['tools', 'staging'] }
];
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15 9 22 9 16.5 13.5 18.5 21 12 16.5 5.5 21 7.5 13.5 2 9 9 9"/></svg>';
function renderHomeDash() {
  const mods = document.getElementById('home-modules');
  if (mods) mods.innerHTML = COURSE.filter(m => !m.stretch).slice(0, 4).map((m, i) => {
    const p = moduleProgress(m), ic = MODULE_ICONS[i % MODULE_ICONS.length], pct = p.total ? Math.round(p.done / p.total * 100) : 0;
    return `<button class="module-row" onclick="switchView('learn')" aria-label="Module ${m.num}: ${escHtml(m.title)}, ${p.done} of ${p.total} lessons done">
      <span class="module-ico" style="background:${ic[0]}; color:${ic[1]};"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${ic[2]}</svg></span>
      <span class="module-txt"><span class="module-name">${escHtml(m.title)}</span><span class="module-sub">Module ${m.num} · ${p.done} / ${p.total} ${p.total === 1 ? 'lesson' : 'lessons'}</span>
        <span class="module-bar"><span style="width:${pct}%"></span></span></span>
      <svg class="module-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>`;
  }).join('');
  const path = document.getElementById('home-path');
  if (path) path.innerHTML = PATHS.map(pa => {
    const ms = MISSIONS.filter(m => pa.views.includes(m.go[0])), done = ms.filter(m => state.missionsDone[m.id]).length;
    return `<button class="path-card" onclick="switchView('${pa.view}')">
      <span class="path-title">${escHtml(pa.title)}</span><span class="path-blurb">${escHtml(pa.blurb)}</span>
      <span class="path-foot"><span class="path-count">${done} / ${ms.length} challenges</span><span class="path-star${done && done === ms.length ? ' on' : ''}" title="${done === ms.length ? 'All done' : done + ' done'}">${STAR}</span></span>
      <span class="path-bar"><span style="width:${ms.length ? Math.round(done / ms.length * 100) : 0}%"></span></span></button>`;
  }).join('');
  renderActivityChart();
}
function isoDay(d) { return d.toISOString().slice(0, 10); }
function renderActivityChart() {
  const box = document.getElementById('home-chart'); if (!box) return;
  const DAYS = 14, today = new Date(), days = [];
  for (let i = DAYS - 1; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); days.push(isoDay(d)); }
  // Core lessons only, the same count as the 'n / N lessons' bar above the chart.
  const dates = ALL_LESSONS.filter(coreLesson).map(l => lessonResult(l.id)).filter(r => r.done).map(r => r.doneAt || days[DAYS - 1]);
  const vals = days.map(day => dates.filter(x => x <= day).length);
  const W = 320, H = 130, L = 26, R = 10, T = 26, B = 22, max = Math.max(4, Math.ceil(Math.max(...vals) / 4) * 4);
  const X = i => L + i * (W - L - R) / (DAYS - 1), Y = v => T + (H - T - B) * (1 - v / max);
  const pts = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  // A running total never goes down: keep each curve segment's control points between its two ends, so the line cannot dip.
  const between = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
  for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p2 = pts[i], p3 = pts[i + 1] || p2; d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${between(p1[1] + (p2[1] - p0[1]) / 6, p1[1], p2[1])} ${p2[0] - (p3[0] - p1[0]) / 6},${between(p2[1] - (p3[1] - p1[1]) / 6, p1[1], p2[1])} ${p2[0]},${p2[1]}`; }
  const last = pts[pts.length - 1], label = vals[vals.length - 1];
  const fmt = s => new Date(s + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const grid = [0, max / 2, max].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="ch-grid"/><text x="${L - 6}" y="${Y(v) + 3}" class="ch-y">${v}</text>`).join('');
  const xs = [0, 4, 9, 13].map(i => `<text x="${X(i)}" y="${H - 4}" class="ch-x" text-anchor="${i === 0 ? 'start' : i === DAYS - 1 ? 'end' : 'middle'}">${fmt(days[i])}</text>`).join('');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lessons completed over the last ${DAYS} days: ${label} in total">
    <defs><linearGradient id="chFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>
    ${grid}${xs}
    <path d="${d} L${last[0]},${Y(0)} L${pts[0][0]},${Y(0)} Z" fill="url(#chFill)"/>
    <path d="${d}" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="${last[0]}" x2="${last[0]}" y1="${last[1]}" y2="${Y(0)}" class="ch-drop"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="#ffffff" stroke="#6d5bd0" stroke-width="2"/>
    <g transform="translate(${Math.min(last[0], W - R - 18) - 18} ${Math.max(2, last[1] - 26)})"><rect width="36" height="18" rx="5" fill="#ffffff"/><text x="18" y="12.5" class="ch-tip">${label}</text></g>
  </svg><div class="points-cap">Lessons completed, last ${DAYS} days</div>`;
}
