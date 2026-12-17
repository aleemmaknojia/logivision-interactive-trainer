// ================== CLASS ACCOUNTS: START-UP SIGN-IN, LIVE PROGRESS, LOCAL ADMIN (docs/class-accounts-plan.md) ==================
// The app opens on a sign-in screen: Student (left) or Trainer (right), username + password only.
// The class server address is fixed per PC: classserver.txt next to the exe (from IT), or set once by this PC's local admin.
// A student's course progress lives on the class server (SQL Server). This PC only keeps a working copy while they are signed in.
// The local admin (one per PC, made the first time the app runs) opens everything without the class server.
// Note: the sign-in screen is a door, not a vault: the protected data is on the server.
const CLASS_SESSION_KEY = 'lv_class_session', CLASS_LOCAL_KEY = 'lv_class_local', CLASS_PORT = 7400, LOCAL_ITER = 100000;
let CLS = null;            // { server, token, username, name, role: student | trainer | admin | local, mustChange }
let clsLocal = { admin: null, server: '', serverFixed: false, served: false };
let clsSync = { status: 'idle', lastSent: '', timer: null };
let clsLive = { accounts: null, now: null, error: '', timer: null };
let gate = { mode: 'signin', side: 'student', msg: {}, temp: '', reach: null };

const SERVED = typeof LV_SERVED_BY_CLASS !== 'undefined';
function saveClassSession() { try { if (CLS) sessionStorage.setItem(CLASS_SESSION_KEY, JSON.stringify(CLS)); else sessionStorage.removeItem(CLASS_SESSION_KEY); } catch (e) {} }
function loadClassSession() { try { return JSON.parse(sessionStorage.getItem(CLASS_SESSION_KEY) || 'null'); } catch (e) { return null; } }
function normServer(s) {
  let t = String(s || '').trim().replace(/\/+$/, '');
  if (!t) return '';
  if (!/^https?:\/\//i.test(t)) t = 'http://' + t;
  if (!/:\d+$/.test(t.replace(/^https?:\/\//i, ''))) t += ':' + CLASS_PORT;
  return t;
}
function classServer() { return SERVED ? location.origin : normServer(clsLocal.server); }
async function classApi(path, method, body, server, token) {
  const base = server || (CLS && CLS.server) || classServer(), tok = token === undefined ? (CLS && CLS.token) : token;
  const headers = {}; if (body) headers['Content-Type'] = 'application/json'; if (tok) headers.Authorization = 'Bearer ' + tok;
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(base + '/class/api/' + path, { method: method || 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
    clearTimeout(to);
    let data = {}; try { data = await r.json(); } catch (e) {}
    return { ok: r.ok && data.ok !== false, status: r.status, data };
  } catch (e) { return { ok: false, status: 0, data: { error: 'Cannot reach the class server. Check that this PC is on the training network, then try again.' } }; }
}
function isStudent() { return !!(CLS && CLS.role === 'student' && !CLS.mustChange); }
function isTrainer() { return !!(CLS && (CLS.role === 'trainer' || CLS.role === 'admin') && !CLS.mustChange); }

// ---------- This PC's settings: local admin + class server address ----------
async function loadLocalSettings() {
  if (SERVED) { clsLocal = { admin: null, server: location.origin, serverFixed: true, served: true }; return; }
  try {
    if (HAS_HOST_API) { const d = await fetch('/api/class/local').then(r => r.json()); clsLocal = { admin: d.admin || null, server: d.server || '', serverFixed: !!d.serverFixed }; }
    else { const d = JSON.parse(localStorage.getItem(CLASS_LOCAL_KEY) || '{}'); clsLocal = { admin: d.admin || null, server: d.server || '', serverFixed: false }; }
  } catch (e) {}
}
async function saveLocalSettings(patch) {
  if (HAS_HOST_API) {
    const d = await fetch('/api/class/local', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) }).then(r => r.json());
    clsLocal = { admin: d.admin || null, server: d.server || '', serverFixed: !!d.serverFixed };
  } else {
    Object.assign(clsLocal, patch);
    localStorage.setItem(CLASS_LOCAL_KEY, JSON.stringify({ admin: clsLocal.admin, server: clsLocal.server }));
  }
}
async function pbkdf2(password, saltB64, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(atob(saltB64), c => c.charCodeAt(0)), iterations: iter, hash: 'SHA-256' }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function makeLocalAdmin(username, password) {
  const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  return { username, salt, iter: LOCAL_ITER, hash: await pbkdf2(password, salt, LOCAL_ITER) };
}

// ---------- Start-up sign-in screen ----------
function gateEl() {
  let el = document.getElementById('lv-gate');
  if (!el) { el = document.createElement('div'); el.id = 'lv-gate'; el.className = 'gate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Sign in'); document.body.appendChild(el); }
  return el;
}
function gateMsg(key) { const m = gate.msg[key]; return m ? `<div class="wz-error gate-msg" role="alert">${escHtml(m)}</div>` : ''; }
// The illustrated store scene beside the card (decorative).
const GATE_SCENE = `<svg viewBox="0 0 420 330" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="gsDesk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="gs-desk-a" stop-color="#e7e5e4"/><stop offset="1" class="gs-desk-b" stop-color="#cfcac6"/></linearGradient>
    <linearGradient id="gsScreen" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#4b5563"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
    <linearGradient id="gsBag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#6d28d9"/></linearGradient>
  </defs>
  <g fill="#ffffff"><path d="M40 92l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M86 52l2 5 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1z"/><path d="M118 104l2.5 6 6 .8-4.4 4 1 6-5.1-2.9-5.2 2.9 1-6-4.3-4 6-.8z"/><circle cx="64" cy="128" r="2.5"/><circle cx="150" cy="64" r="2"/></g>
  <path d="M96 112 q60 -60 150 -40" fill="none" stroke="#a8a29e" stroke-width="2" stroke-dasharray="5 6"/>
  <g transform="translate(244 58) rotate(-18)"><path d="M0 14 L44 0 L30 30 L20 20 Z" fill="#ffffff"/><path d="M20 20 L44 0 L24 26 Z" fill="#e5e7eb"/></g>
  <ellipse cx="210" cy="306" rx="190" ry="14" fill="#000000" opacity=".08"/>
  <rect x="20" y="268" width="380" height="38" rx="6" fill="url(#gsDesk)"/>
  <!-- register: monitor -->
  <rect x="52" y="130" width="150" height="104" rx="10" fill="#9ca3af"/><rect x="60" y="138" width="134" height="88" rx="5" fill="url(#gsScreen)"/>
  <g fill="#9ca3af" opacity=".55"><rect x="70" y="150" width="60" height="6" rx="3"/><rect x="70" y="162" width="84" height="6" rx="3"/><rect x="70" y="174" width="48" height="6" rx="3"/></g>
  <rect x="140" y="196" width="44" height="20" rx="4" fill="#22c55e"/><text x="162" y="210" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff" font-family="Segoe UI, Arial">PAY</text>
  <rect x="118" y="234" width="18" height="16" fill="#9ca3af"/><rect x="92" y="248" width="70" height="8" rx="4" fill="#78716c"/>
  <!-- manuals -->
  <rect x="34" y="250" width="150" height="20" rx="4" fill="#c2410c"/><rect x="40" y="254" width="140" height="12" rx="2" fill="#fed7aa"/>
  <rect x="44" y="232" width="134" height="20" rx="4" fill="#15803d"/><rect x="50" y="236" width="124" height="12" rx="2" fill="#bbf7d0"/>
  <rect x="150" y="232" width="8" height="38" fill="#dc2626"/><path d="M150 270 v12 l4 -4 l4 4 v-12z" fill="#dc2626"/>
  <!-- receipt printer + receipt -->
  <rect x="212" y="226" width="58" height="44" rx="8" fill="#374151"/><rect x="222" y="218" width="38" height="12" rx="3" fill="#1f2937"/>
  <path d="M226 220 v-46 l4 3 4 -3 4 3 4 -3 4 3 4 -3 4 3 4 -3 v46z" fill="#ffffff"/><g fill="#d1d5db"><rect x="230" y="184" width="22" height="3" rx="1.5"/><rect x="230" y="191" width="16" height="3" rx="1.5"/><rect x="230" y="198" width="24" height="3" rx="1.5"/><rect x="230" y="207" width="12" height="4" rx="2" fill="#3d8bfd"/></g>
  <!-- basket -->
  <path d="M286 214 h88 l-10 56 h-68 z" fill="url(#gsBag)"/><path d="M302 214 q28 -46 56 0" fill="none" stroke="#6d28d9" stroke-width="7" stroke-linecap="round"/>
  <g stroke="#c4b5fd" stroke-width="3"><line x1="306" y1="226" x2="312" y2="262"/><line x1="330" y1="226" x2="330" y2="262"/><line x1="354" y1="226" x2="348" y2="262"/></g>
  <rect x="300" y="196" width="22" height="26" rx="4" fill="#facc15"/><rect x="326" y="190" width="18" height="32" rx="4" fill="#fb923c"/><circle cx="356" cy="206" r="12" fill="#ef4444"/><path d="M356 194 q4 -6 9 -5" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round"/>
  <!-- scanner + beam -->
  <g transform="translate(372 150) rotate(28)"><rect x="-10" y="0" width="22" height="44" rx="6" fill="#1f2937"/><path d="M-14 -10 h30 l-4 14 h-22 z" fill="#facc15"/></g>
  <path d="M358 150 L320 196" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 4"/>
  <!-- price tag -->
  <g transform="translate(250 120) rotate(10)"><path d="M0 0 h54 l14 14 -14 14 h-54 z" fill="#ffffff"/><circle cx="58" cy="14" r="3" fill="#d6d3d1"/><text x="26" y="19" text-anchor="middle" font-size="13" font-weight="800" fill="#4f5bf0" font-family="Segoe UI, Arial">$2.99</text></g>
</svg>`;
const GATE_EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
function gatePass(id, auto) {
  return `<span class="gate-pass"><input id="${id}" class="gate-input" type="password" autocomplete="${auto}"/><button type="button" class="gate-eye" onclick="gateTogglePass('${id}', this)" aria-label="Show password" aria-pressed="false">${GATE_EYE}</button></span>`;
}
window.gateTogglePass = function(id, btn) {
  const f = document.getElementById(id), show = f.type === 'password';
  f.type = show ? 'text' : 'password'; btn.setAttribute('aria-pressed', String(show)); btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); f.focus();
};
function gateCard(head, inner, submit) {
  return `<form class="gate-card" onsubmit="event.preventDefault(); ${submit}" autocomplete="on" novalidate>
    <div class="gate-card-bar"><h2>${head}</h2></div><div class="gate-card-body">${inner}</div></form>`;
}
function gateStatusHtml() {
  if (!classServer()) return '<span class="gate-dot warn"></span>This PC is not connected to a class yet. The local admin can set the class server.';
  if (gate.reach === null) return '<span class="gate-dot"></span>Checking the class server…';
  return gate.reach ? '<span class="gate-dot ok"></span>Connected to the class server' : '<span class="gate-dot warn"></span>Cannot reach the class server. Check the network, then reload.';
}
function gateRender() {
  const el = gateEl(); let top = '', card = '', foot = '';
  const side = gate.side || 'student', off = !classServer();
  if (gate.mode === 'setup') {
    card = gateCard('SET UP THIS PC', `<p class="gate-intro">First start on this PC. Create the local admin: it opens everything here, even without the class server. Keep it for yourself.</p>
      <label class="gate-label">Local admin username<input id="g-su-user" class="gate-input" autocomplete="username" autocapitalize="none" value="admin"/></label>
      <label class="gate-label">Password (at least 8 characters)${gatePass('g-su-pass', 'new-password')}</label>
      <label class="gate-label">Password again${gatePass('g-su-pass2', 'new-password')}</label>
      <label class="gate-label">Class server address ${clsLocal.serverFixed ? '(set by IT)' : '(from IT; you can add it later)'}<input id="g-su-server" class="gate-input" value="${escHtml(clsLocal.server)}" placeholder="for example trainingsrv or 192.168.1.20" ${clsLocal.serverFixed ? 'readonly' : ''}/></label>
      ${gateMsg('setup')}<button type="submit" class="gate-go">Save and continue</button>`, 'gateSetup()');
  } else if (gate.mode === 'local') {
    card = gateCard('LOCAL ADMIN', `<p class="gate-intro">Opens everything on this PC without the class server. Nothing is saved to the class.</p>
      <label class="gate-label">Username<input id="g-la-user" class="gate-input" autocomplete="username" autocapitalize="none"/></label>
      <label class="gate-label">Password${gatePass('g-la-pass', 'current-password')}</label>
      ${gateMsg('local')}<button type="submit" class="gate-go">Open as local admin</button>
      <button type="button" class="gate-text-btn" onclick="gateShow('signin')">◄ Back to sign in</button>`, 'gateLocal()');
  } else if (gate.mode === 'change') {
    card = gateCard('NEW PASSWORD', `<p class="gate-intro">Welcome, <strong>${escHtml(CLS.name)}</strong>. You signed in with a temporary password. Choose your own before you continue.</p>
      <input type="text" autocomplete="username" value="${escHtml(CLS.username)}" class="hidden" readonly/>
      <label class="gate-label">New password (at least 8 characters)${gatePass('g-pw-new', 'new-password')}</label>
      <label class="gate-label">New password again${gatePass('g-pw-new2', 'new-password')}</label>
      ${gateMsg('change')}<button type="submit" class="gate-go">Save and continue</button>
      <button type="button" class="gate-text-btn" onclick="gateCancelChange()">Cancel</button>`, 'gateChangePassword()');
  } else if (gate.mode === 'busy') {
    card = `<div class="gate-card"><div class="gate-card-bar"><h2>PLEASE WAIT</h2></div><div class="gate-card-body gate-busy"><div class="gate-spinner" aria-hidden="true"></div><p>${escHtml(gate.busy || 'Loading your progress…')}</p></div></div>`;
  } else {
    top = `<div class="gate-switch" role="group" aria-label="Sign in as">
      <button type="button" class="${side === 'student' ? 'on' : ''}" aria-pressed="${side === 'student'}" onclick="gateSide('student')">Student</button>
      <button type="button" class="${side === 'trainer' ? 'on' : ''}" aria-pressed="${side === 'trainer'}" onclick="gateSide('trainer')">Trainer</button></div>`;
    card = gateCard('LOG IN', `
      <label class="gate-label">Username<input id="g-user" class="gate-input" autocomplete="username" autocapitalize="none" spellcheck="false" ${off ? 'disabled' : ''}/></label>
      <label class="gate-label">Password<span class="gate-pass"><input id="g-pass" class="gate-input" type="password" autocomplete="current-password" ${off ? 'disabled' : ''}/><button type="button" class="gate-eye" onclick="gateTogglePass('g-pass', this)" aria-label="Show password" aria-pressed="false" ${off ? 'disabled' : ''}>${GATE_EYE}</button></span></label>
      <button type="button" class="gate-forgot" onclick="gateForgot()">Forgot password?</button>
      ${gateMsg('signin')}
      <button type="submit" class="gate-go" id="g-go" ${off ? 'disabled' : ''}>Log in as ${side}</button>`, `gateSignIn(gate.side || 'student')`);
    foot = `<div class="gate-foot"><span class="gate-status">${gateStatusHtml()}</span>${SERVED ? '' : '<button type="button" class="gate-text-btn" onclick="gateShow(\'local\')">Local admin</button>'}</div>`;
  }
  el.innerHTML = `<div class="gate-stage">
    <div class="gate-scene"><div class="gate-brand"><span class="gate-word">LogiVision<span class="brand-dot">.</span></span><span class="gate-tag">Training Studio</span></div>${GATE_SCENE}</div>
    <div class="gate-panel">${top}${card}${foot}</div>
  </div><p class="gate-credit">Created by Aleem Maknojia</p>`;
  el.classList.remove('hidden'); document.body.classList.add('gate-open'); setAppInert(true);
  const first = { signin: 'g-user', setup: 'g-su-pass', local: 'g-la-user', change: 'g-pw-new' }[gate.mode];
  setTimeout(() => { const f = document.getElementById(first); if (f && !f.disabled) f.focus(); }, 30);
}
window.gateSide = function(side) {
  const u = document.getElementById('g-user'), p = document.getElementById('g-pass'), keep = [u ? u.value : '', p ? p.value : ''];
  gate.side = side; gate.msg = {}; gateRender();
  const u2 = document.getElementById('g-user'), p2 = document.getElementById('g-pass'); if (u2) { u2.value = keep[0]; p2.value = keep[1]; }
};
window.gateForgot = function() {
  gate.msg = { signin: gate.side === 'trainer' ? 'Ask another trainer (or the setup admin) to reset your password. You get a new temporary password.' : 'Ask your trainer to reset your password. You get a new temporary password.' };
  const u = document.getElementById('g-user'), keep = u ? u.value : ''; gateRender(); const u2 = document.getElementById('g-user'); if (u2) u2.value = keep;
  const m = document.querySelector('#lv-gate .gate-msg'); if (m) m.classList.add('info');
};
window.gateShow = function(mode) { gate.mode = mode; gate.msg = {}; gateRender(); if (mode === 'signin') gateCheckServer(); };
// While the sign-in screen is up, the app behind it cannot be reached by keyboard or screen reader.
function setAppInert(on) { [...document.body.children].forEach(c => { if (c.id !== 'lv-gate' && c.tagName !== 'SCRIPT') c.inert = on; }); }
function gateHide() { const el = document.getElementById('lv-gate'); if (el) { el.classList.add('hidden'); el.innerHTML = ''; } document.body.classList.remove('gate-open'); setAppInert(false); }
async function gateCheckServer() {
  if (!classServer()) return;
  gate.reach = null;
  const r = await classApi('info', 'GET', null, classServer(), null);
  gate.reach = r.ok;
  const s = document.querySelector('#lv-gate .gate-status'); if (s) s.innerHTML = gateStatusHtml();
}
function gateFail(key, text) { gate.msg = { [key]: text }; const keep = {}; ['g-user', 'g-la-user', 'g-su-user', 'g-su-server'].forEach(id => { const f = document.getElementById(id); if (f) keep[id] = f.value; }); gateRender(); Object.keys(keep).forEach(id => { const f = document.getElementById(id); if (f) f.value = keep[id]; }); const p = document.getElementById({ signin: 'g-pass', local: 'g-la-pass', setup: 'g-su-pass', change: 'g-pw-new' }[key]); if (p) setTimeout(() => p.focus(), 40); }

window.gateSetup = async function() {
  const u = document.getElementById('g-su-user').value.trim().toLowerCase(), p1 = document.getElementById('g-su-pass').value, p2 = document.getElementById('g-su-pass2').value, sv = document.getElementById('g-su-server').value;
  if (!/^[a-z0-9._-]{2,32}$/.test(u)) return gateFail('setup', 'Username: 2-32 letters, numbers, dots, dashes or underscores.');
  if (p1.length < 8) return gateFail('setup', 'The password must be at least 8 characters.');
  if (p1 !== p2) return gateFail('setup', 'The two passwords do not match.');
  if (!window.crypto || !crypto.subtle) return gateFail('setup', 'This browser cannot create a local admin. Use the LogiVision Training Studio app.');
  const patch = { admin: await makeLocalAdmin(u, p1) };
  if (!clsLocal.serverFixed) patch.server = normServer(sv);
  try { await saveLocalSettings(patch); } catch (e) { return gateFail('setup', 'Could not save the settings on this PC.'); }
  CLS = { server: '', token: '', username: u, name: 'Local admin', role: 'local', mustChange: false }; saveClassSession();
  await enterApp();
  showToast('This PC is set up. Students and trainers can now sign in.');
};
window.gateLocal = async function() {
  const u = document.getElementById('g-la-user').value.trim().toLowerCase(), p = document.getElementById('g-la-pass').value, a = clsLocal.admin;
  if (!a || !window.crypto || !crypto.subtle) return gateFail('local', 'No local admin is set up on this PC.');
  const ok = u === a.username && await pbkdf2(p, a.salt, a.iter) === a.hash;
  if (!ok) { await new Promise(r => setTimeout(r, 800)); return gateFail('local', 'Wrong username or password.'); }
  CLS = { server: '', token: '', username: u, name: 'Local admin', role: 'local', mustChange: false }; saveClassSession();
  await enterApp();
};
window.gateSignIn = async function(panel) {
  const username = document.getElementById('g-user').value.trim().toLowerCase(), password = document.getElementById('g-pass').value;
  if (!username || !password) return gateFail('signin', 'Enter your username and password.');
  const btn = document.getElementById('g-go'); if (btn) { btn.disabled = true; btn.textContent = 'Logging in…'; }
  const server = classServer(), r = await classApi('login', 'POST', { username, password }, server, null);
  if (btn) { btn.disabled = false; btn.textContent = `Log in as ${panel}`; }
  if (!r.ok) return gateFail('signin', r.data.error || 'Sign-in failed.');
  const role = r.data.role, isStudentAcct = role === 'student';
  if ((panel === 'student') !== isStudentAcct) {
    classApi('logout', 'POST', null, server, r.data.token);
    gate.side = isStudentAcct ? 'student' : 'trainer';   // switch the tab for them; the fields are kept
    gateFail('signin', isStudentAcct ? 'This is a student account. Switched to Student: press Log in again.' : 'This is a trainer account. Switched to Trainer: press Log in again.');
    const pp = document.getElementById('g-pass'); if (pp) pp.value = password;
    return;
  }
  CLS = { server, token: r.data.token, username: r.data.username, name: r.data.name, role, mustChange: !!r.data.mustChange };
  saveClassSession();
  if (CLS.mustChange) { gate.temp = password; return gateShow('change'); }
  await enterApp();
};
window.gateChangePassword = async function() {
  const n = document.getElementById('g-pw-new').value, n2 = document.getElementById('g-pw-new2').value;
  if (n.length < 8) return gateFail('change', 'The new password must be at least 8 characters.');
  if (n !== n2) return gateFail('change', 'The two new passwords do not match.');
  const r = await classApi('password', 'POST', { old: gate.temp, new: n });
  if (!r.ok) return gateFail('change', r.data.error || 'Could not change the password.');
  gate.temp = ''; CLS.mustChange = false; saveClassSession();
  await enterApp();
};
window.gateCancelChange = function() { classApi('logout', 'POST'); CLS = null; saveClassSession(); gate.temp = ''; gateShow('signin'); };

// ---------- Entering the app ----------
function todayIso() { return new Date().toISOString().slice(0, 10); }
const RANK = r => !r ? 0 : r.done ? (r.help ? 3 : 4) : r.guided ? 2 : r.started ? 1 : 0;
function mergeResults(a, b) {
  const out = Object.assign({}, a);
  Object.keys(b || {}).forEach(k => {
    const x = out[k], y = b[k];
    if (!x || RANK(y) > RANK(x)) out[k] = Object.assign({}, x || {}, y);
    else if (x && y) out[k] = Object.assign({}, x, { hints: Math.max(x.hints || 0, y.hints || 0), attempts: Math.max(x.attempts || 0, y.attempts || 0) });
  });
  return out;
}
// Work that could not reach the server (offline, or the app closed first) waits here, per student, until they sign in on this PC again.
function stashUnsent() {
  if (state.classOwner && state.classDirty && !String(state.classOwner).startsWith('@')) {
    state.classPending = state.classPending || {};
    state.classPending[state.classOwner] = { results: state.learning.results, missionsDone: state.missionsDone, store: storeSnapshot(), at: new Date().toISOString() };
  }
  state.classDirty = false;
}
// ---------- The practice store belongs to the person signed in ----------
// Everything in state except course progress and class bookkeeping is "the store" (register, back office, settings).
// A student's store is saved on the class server with their progress; everyone else starts from a fresh store at each sign-in.
const POS_FRESH = JSON.stringify(pos);
// The loaded store catalog (catalogOn, catalogRef) is a trainer aid that belongs to the PC, so it stays when the owner changes.
const NON_STORE_KEYS = ['learner', 'learning', 'missionsDone', 'tourDone', 'classOwner', 'classDirty', 'classPending', 'catalogOn', 'catalogRef'];
function storeSnapshot() {
  saveStateFields();
  const all = JSON.parse(JSON.stringify(state, typeof catalogSaveReplacer === 'function' ? catalogSaveReplacer : undefined));
  NON_STORE_KEYS.forEach(k => { delete all[k]; });
  return all;
}
function saveStateFields() { state.heldSales = pos.heldSales; state.holdSeq = pos.holdSeq; }
function applyStore(snap) {
  const keep = {}; NON_STORE_KEYS.forEach(k => { keep[k] = state[k]; });
  state = migrateState(Object.assign(createInitialState(), snap && typeof snap === 'object' ? snap : {}, keep));
  if (typeof rehydrateDeltas === 'function') rehydrateDeltas();
  restorePosFromState();
  Object.assign(pos, JSON.parse(POS_FRESH), { heldSales: pos.heldSales, holdSeq: pos.holdSeq });   // no open sale or signed-in cashier carries over
  try { renderPosButtons(); renderLposAll(); } catch (e) {}
  try { if (typeof refreshCatalogUi === 'function') refreshCatalogUi(); } catch (e) {}
}
function clearCourseState(owner, name, track) {
  state.learning = { current: null, results: {} }; state.missionsDone = {};
  state.learner = { name, track: track || 'core', theme: (state.learner && state.learner.theme) || 'dark', startedAt: todayIso(), lastVisit: todayIso() };
  state.classOwner = owner;
}
async function enterApp() {
  await (window.LV_STATE_READY || Promise.resolve());
  if (CLS.role === 'student') {
    gate.mode = 'busy'; gate.busy = 'Loading your progress…'; gateRender();
    const r = await classApi('me/progress', 'GET');
    if (!r.ok) { const why = r.data.error || 'Could not load your progress.'; CLS = null; saveClassSession(); gate.mode = 'signin'; return gateFail('student', why); }
    const srv = r.data.data || {};
    if (state.classOwner !== CLS.username) stashUnsent();
    const sameOwner = state.classOwner === CLS.username, local = sameOwner && state.classDirty ? { results: state.learning.results, missionsDone: state.missionsDone, store: storeSnapshot() } : null;
    const pending = state.classPending && state.classPending[CLS.username];
    const sl = srv.learner || {};
    clearCourseState(CLS.username, CLS.name, sl.track);
    state.learner.startedAt = sl.startedAt || todayIso();
    state.learning.results = srv.results || {};
    state.missionsDone = Object.assign({}, srv.missionsDone || {});
    state.tourDone = !!srv.tourDone;
    [local, pending].forEach(x => { if (x) { state.learning.results = mergeResults(state.learning.results, x.results); Object.assign(state.missionsDone, x.missionsDone || {}); } });
    // The store: unsent work on this PC wins, then the server copy, then (first sign-in after the update) this PC's store if it was already theirs.
    const storeSrc = (local && local.store) || (pending && pending.store) || srv.store || (sameOwner ? storeSnapshot() : null);
    applyStore(storeSrc);
    if (pending) delete state.classPending[CLS.username];
    state.classDirty = !!(local || pending);
  } else {
    // Trainers and the local admin try lessons on this PC only; that is never saved to the class.
    const owner = '@' + CLS.role + ':' + CLS.username;
    if (state.classOwner !== owner) { stashUnsent(); clearCourseState(owner, CLS.name); applyStore(null); }
  }
  clsSync = { status: 'idle', lastSent: '', timer: null };
  _saveStateLocal();
  gateHide(); applyRoleUi(); refreshClassChip();
  if (typeof renderCourseMap === 'function') renderCourseMap();
  if (typeof refreshGlobalChrome === 'function') refreshGlobalChrome();
  if (CLS.role === 'student') {
    if (state.classDirty) classSyncNow();
    showToast(`Signed in as ${CLS.name}. Your progress is saved to the class as you work.`);
    if (!state.tourDone && typeof startGuidedTour === 'function') setTimeout(() => startGuidedTour(0), 300);
  } else if (CLS.role === 'trainer' || CLS.role === 'admin') { openClassResults(); showToast(`Signed in as ${CLS.name}.`); }
  else showToast('Opened as local admin. Nothing is saved to the class.');
}
function applyRoleUi() { document.body.dataset.role = CLS ? CLS.role : ''; }

// ---------- Sidebar chip and account menu ----------
function classChipHtml() {
  const chev = '<svg class="pc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="8 9 12 5 16 9"/><polyline points="8 15 12 19 16 15"/></svg>';
  const card = (cls, initials, name, sub, warn) => `<span class="pc-avatar ${cls}" aria-hidden="true">${escHtml(initials)}</span><span class="pc-txt"><span class="pc-name">${escHtml(name)}</span><span class="pc-sub${warn ? ' warn' : ''}">${sub}</span></span>${chev}`;
  if (!CLS) return card('none', '?', 'Sign in', 'Student or trainer');
  const name = CLS.name || CLS.username, initials = String(name).trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  if (CLS.role === 'local') return card('local', 'LA', 'Local admin', 'This PC only');
  if (CLS.role === 'admin') return card('admin', initials, name, 'Setup admin');
  if (CLS.role === 'trainer') return card('trainer', initials, name, 'Trainer');
  const st = { ok: '✓ Progress saved', offline: '⚠ Offline, will retry', signin: '⚠ Sign in again', sending: 'Saving…', idle: 'Student' }[clsSync.status] || 'Student';
  return card('student', initials, name, st, clsSync.status === 'offline' || clsSync.status === 'signin');
}
function refreshClassChip() { const el = document.getElementById('btn-class'); if (el) el.innerHTML = classChipHtml(); if (typeof refreshGreeting === 'function') refreshGreeting(); }
window.openClassMenu = function() {
  if (!CLS) return gateShow('signin');
  const local = CLS.role === 'local';
  const intro = local ? `<p style="margin-top:0;">Opened as the <strong>local admin</strong> (${escHtml(CLS.username)}). Everything works on this PC; nothing is saved to the class.</p>`
    : `<p style="margin-top:0;">Signed in as <strong>${escHtml(CLS.name)}</strong> (${escHtml(CLS.username)}, ${CLS.role}).</p>${CLS.role === 'student' ? '<p style="font-size:12.5px; color:var(--muted);">Your course progress is saved to the class server as you work, so your instructor can see it and you can continue on any PC in the class.</p>' : ''}`;
  openModal(local ? 'Local admin' : 'Your account', `${intro}
    <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
      ${CLS.role === 'trainer' || CLS.role === 'admin' ? '<button class="lv-btn lv-btn-primary" onclick="closeModal(); openClassResults()">Open class dashboard</button>' : ''}
      ${local ? '<button class="lv-btn" onclick="openLocalSettings()">This PC\'s class settings</button>' : '<button class="lv-btn" onclick="openChangePassword()">Change password</button>'}
      <button class="lv-btn lv-btn-danger" onclick="classSignOut()">Sign out</button></div>`);
};
window.openChangePassword = function() {
  openModal('Change password', `<form onsubmit="event.preventDefault(); classChangePassword()" style="display:flex; flex-direction:column; gap:10px;">
    <input type="text" autocomplete="username" value="${escHtml(CLS.username)}" class="hidden" readonly/>
    <label class="field-label">Current password<input id="pw-old" class="lv-input" type="password" autocomplete="current-password"/></label>
    <label class="field-label">New password (at least 8 characters)<input id="pw-new" class="lv-input" type="password" autocomplete="new-password"/></label>
    <label class="field-label">New password again<input id="pw-new2" class="lv-input" type="password" autocomplete="new-password"/></label>
    <div id="cls-msg" role="alert"></div>
    <div style="display:flex; gap:8px; justify-content:flex-end;"><button type="button" class="lv-btn" onclick="closeModal()">Cancel</button><button type="submit" class="lv-btn lv-btn-primary">Save new password</button></div></form>`);
  setTimeout(() => { const f = document.getElementById('pw-old'); if (f) f.focus(); }, 50);
};
function clsMsg(t) { const m = document.getElementById('cls-msg'); if (m) { m.className = 'wz-error'; m.textContent = t; } }
window.classChangePassword = async function() {
  const o = document.getElementById('pw-old').value, n = document.getElementById('pw-new').value, n2 = document.getElementById('pw-new2').value;
  if (n.length < 8) return clsMsg('The new password must be at least 8 characters.');
  if (n !== n2) return clsMsg('The two new passwords do not match.');
  const r = await classApi('password', 'POST', { old: o, new: n });
  if (!r.ok) return clsMsg(r.data.error || 'Could not change the password.');
  closeModal(); showToast('Password changed.');
};
window.openLocalSettings = function() {
  openModal("This PC's class settings", `<form onsubmit="event.preventDefault(); saveLocalPcSettings()" style="display:flex; flex-direction:column; gap:10px;">
    <label class="field-label">Class server address${clsLocal.serverFixed ? ' (set by IT in classserver.txt next to the app)' : ''}<input id="ls-server" class="lv-input" value="${escHtml(clsLocal.server)}" placeholder="for example trainingsrv or 192.168.1.20" ${clsLocal.serverFixed ? 'readonly' : ''}/></label>
    <fieldset style="border:1px solid var(--border); border-radius:8px; padding:8px 12px; display:flex; flex-direction:column; gap:8px;"><legend style="font-size:12.5px; font-weight:700; padding:0 4px;">New local admin password (leave empty to keep it)</legend>
      <input type="text" autocomplete="username" value="${escHtml(CLS.username)}" class="hidden" readonly/>
      <label class="field-label">New password<input id="ls-pass" class="lv-input" type="password" autocomplete="new-password"/></label>
      <label class="field-label">New password again<input id="ls-pass2" class="lv-input" type="password" autocomplete="new-password"/></label></fieldset>
    <div id="cls-msg" role="alert"></div>
    <div style="display:flex; gap:8px; justify-content:space-between; flex-wrap:wrap;"><button type="button" class="lv-btn lv-btn-sm" onclick="testClassServer()">Test connection</button>
      <span style="display:flex; gap:8px;"><button type="button" class="lv-btn" onclick="closeModal()">Cancel</button><button type="submit" class="lv-btn lv-btn-primary">Save</button></span></div></form>`);
};
window.testClassServer = async function() {
  const sv = normServer(document.getElementById('ls-server').value);
  if (!sv) return clsMsg('Enter the class server address first.');
  const r = await classApi('info', 'GET', null, sv, null), m = document.getElementById('cls-msg');
  if (r.ok && r.data.app) { m.className = 'wz-tip'; m.textContent = '✓ The class server answered at ' + sv + '.'; } else clsMsg('No class server answered at ' + sv + '.');
};
window.saveLocalPcSettings = async function() {
  const p1 = document.getElementById('ls-pass').value, p2 = document.getElementById('ls-pass2').value, patch = {};
  if (p1 || p2) { if (p1.length < 8) return clsMsg('The password must be at least 8 characters.'); if (p1 !== p2) return clsMsg('The two passwords do not match.'); patch.admin = await makeLocalAdmin(CLS.username, p1); }
  if (!clsLocal.serverFixed) patch.server = normServer(document.getElementById('ls-server').value);
  try { await saveLocalSettings(patch); } catch (e) { return clsMsg('Could not save the settings on this PC.'); }
  closeModal(); showToast('Settings saved.');
};

// ---------- Sync (students) ----------
function classPayload() {
  const l = state.learner || {};
  return { results: state.learning.results, missionsDone: state.missionsDone, tourDone: !!state.tourDone, learner: { name: CLS.name, track: l.track || '', startedAt: l.startedAt || '', lastVisit: l.lastVisit || '' }, store: storeSnapshot(), summary: buildResults() };
}
function classQueueSync() {
  if (!isStudent() || state.classOwner !== CLS.username) return;
  clearTimeout(clsSync.timer);
  clsSync.timer = setTimeout(classSyncNow, 3000);
}
async function classSyncNow() {
  if (!isStudent() || state.classOwner !== CLS.username) return;
  const p = classPayload(), key = JSON.stringify([p.results, p.missionsDone, p.tourDone, p.store]);
  if (key === clsSync.lastSent && clsSync.status === 'ok' && !state.classDirty) return;
  clsSync.status = 'sending'; refreshClassChip();
  const r = await classApi('me/progress', 'PUT', p);
  if (r.ok) { clsSync.lastSent = key; clsSync.status = 'ok'; if (state.classDirty && JSON.stringify([state.learning.results, state.missionsDone, !!state.tourDone, storeSnapshot()]) === key) { state.classDirty = false; _saveStateLocal(); } }
  else if (r.status === 401 || r.status === 403) clsSync.status = 'signin';
  else clsSync.status = 'offline';
  refreshClassChip();
}
const _saveStateLocal = saveState;
saveState = function() {
  if (isStudent() && state.classOwner === CLS.username) state.classDirty = true;
  _saveStateLocal.apply(this, arguments); classQueueSync();
};
setInterval(() => {
  if (!isStudent()) return;
  if (clsSync.status === 'offline' || clsSync.status === 'idle' || state.classDirty) classSyncNow();
  else classApi('me/seen', 'POST').then(r => { if (r.status === 0) { clsSync.status = 'offline'; refreshClassChip(); } else if (r.status === 401) { clsSync.status = 'signin'; refreshClassChip(); } });
}, 60000);

// ---------- Sign out: back to the sign-in screen ----------
window.classSignOut = async function(force) {
  if (!CLS) return;
  if (CLS.role === 'student' && !force) {
    await classSyncNow();
    if (state.classDirty) return openModal('Sign out?', `<p style="margin-top:0;">Your last changes could not be saved to the class server yet (${clsSync.status === 'offline' ? 'no connection' : 'sign-in expired'}). If you sign out now, they wait on this PC and are sent the next time you sign in here.</p>
      <div style="display:flex; gap:8px; justify-content:flex-end;"><button class="lv-btn" onclick="closeModal()">Stay signed in</button><button class="lv-btn lv-btn-danger" onclick="classSignOut(true)">Sign out anyway</button></div>`);
  }
  if (CLS.token) classApi('logout', 'POST');
  const tc = document.getElementById('tour-card');   // close an open orientation without marking it done for this student
  if (tc && !tc.classList.contains('hidden')) { if (typeof clearTourSpotlight === 'function') clearTourSpotlight(); try { tourIdx = -1; } catch (e) {} tc.classList.add('hidden'); }
  stashUnsent();
  clearCourseState(null, '', 'core'); state.learner = null; state.tourDone = true; applyStore(null);
  CLS = null; saveClassSession(); clsSync = { status: 'idle', lastSent: '', timer: null }; stopLive();
  closeModal(); _saveStateLocal(); applyRoleUi(); refreshClassChip();
  if (typeof renderCourseMap === 'function') renderCourseMap();
  if (typeof switchView === 'function') switchView('home');
  gateShow('signin');
};

// ---------- Trainer and admin: live dashboard ----------
function stopLive() { clearInterval(clsLive.timer); clsLive.timer = null; }
async function loadLive() {
  if (!isTrainer()) return;
  const r = await classApi('accounts', 'GET');
  if (r.ok) { clsLive.accounts = r.data.accounts; clsLive.now = r.data.now; clsLive.error = ''; }
  else clsLive.error = r.status === 401 ? 'Your sign-in expired. Sign out, then sign in again.' : (r.data.error || 'Could not load the class.');
  if (currentView === 'results') renderClassResults();
}
function startLive() { if (clsLive.timer) return; loadLive(); clsLive.timer = setInterval(() => { if (currentView !== 'results') return stopLive(); loadLive(); }, 15000); }
function ago(iso, nowIso) {
  if (!iso) return 'never';
  const s = Math.max(0, (new Date(nowIso || Date.now()) - new Date(iso)) / 1000);
  return s < 150 ? 'online' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(iso).toISOString().slice(0, 10);
}
function liveEntries() { return (clsLive.accounts || []).filter(a => a.role === 'student' && a.summary && a.summary.modules).map(a => ({ file: '(class)', r: Object.assign({}, a.summary, { learner: Object.assign({}, a.summary.learner || {}, { name: a.name }) }), ok: true })); }
function liveSectionHtml() {
  if (!isTrainer()) return '';
  startLive();
  const admin = CLS.role === 'admin', accts = clsLive.accounts, mods = COURSE.filter(m => (m.lessons || []).length);
  const actions = a => a.username === CLS.username || a.role === 'admin' ? '' : `<button class="lv-btn lv-btn-sm" onclick="classReset('${escHtml(a.username)}')">Reset password</button> <button class="lv-btn lv-btn-sm lv-btn-danger" onclick="classRemoveAsk('${escHtml(a.username)}')">Remove</button>`;
  const status = a => a.mustChange ? (a.lastSeen ? 'must change password' : 'not signed in yet') : a.role === 'student' ? ago(a.lastSeen, clsLive.now) : '';
  let head, rows;
  if (admin) {
    head = '<th>Account</th><th>Role</th><th>Status</th><th></th>';
    rows = (accts || []).map(a => `<tr><td><strong>${escHtml(a.name)}</strong><div class="wz-tip">${escHtml(a.username)}</div></td><td>${a.role === 'admin' ? '🛡 Admin' : '🎓 Trainer'}</td><td><span class="cls-status">${escHtml(status(a))}</span></td><td style="white-space:nowrap;">${actions(a)}</td></tr>`).join('');
  } else {
    head = `<th>Account</th><th>Status</th><th>Done</th><th>★</th>${mods.map(m => `<th title="${escHtml(m.title)}">M${escHtml(m.num)}</th>`).join('')}<th>Needs a look</th><th></th>`;
    rows = (accts || []).map(a => {
      const s = a.summary, t = s && s.modules ? countFrom(s) : null, st = status(a);
      const cells = a.role !== 'student' ? `<td colspan="${mods.length + 3}" class="wz-tip">Trainer</td>` : s && s.modules
        ? `<td>${t.done} / ${t.lessons}</td><td>${t.stars}</td>${s.modules.map(m => { const d = m.lessons.filter(x => x.status === 'star' || x.status === 'help').length, n = m.lessons.length; return `<td class="cls-cell ${d === n && n ? 'full' : d ? 'part' : ''}">${d}/${n}</td>`; }).join('')}<td>${escHtml(s.modules.flatMap(m => m.lessons).filter(x => x.status === 'progress' || x.hints >= 3 || x.quizMisses >= 2).slice(0, 3).map(x => x.id).join(', '))}</td>`
        : `<td colspan="${mods.length + 3}" class="wz-tip">No progress yet</td>`;
      return `<tr><td>${a.role === 'student' ? '' : '🎓 '}<strong>${escHtml(a.name)}</strong><div class="wz-tip">${escHtml(a.username)}</div></td><td><span class="cls-status ${st === 'online' ? 'on' : ''}">${escHtml(st)}</span></td>${cells}<td style="white-space:nowrap;">${actions(a)}</td></tr>`;
    }).join('');
  }
  const empty = admin ? (accts && !accts.some(a => a.role === 'trainer') ? '<p class="wz-tip">No trainer accounts yet. Click <strong>+ Add trainer</strong>, then send the trainer their login slip. Trainers add the students.</p>' : '')
    : (accts && !accts.some(a => a.role === 'student') ? '<p class="wz-tip">No students yet. Click <strong>+ Add account</strong> for each student, then send them their login slip.</p>' : '');
  return `<div class="cls-live"><div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;"><h3 style="margin:0;">${admin ? 'Trainer accounts' : 'Live class'} <span class="wz-tip">· refreshes every 15 s</span></h3>
      <span style="display:flex; gap:6px;"><button class="lv-btn lv-btn-sm lv-btn-primary" onclick="openAddAccount()">${admin ? '+ Add trainer' : '+ Add account'}</button><button class="lv-btn lv-btn-sm" onclick="loadLive()">Refresh</button></span></div>
    ${admin ? '<p class="wz-tip" style="margin:4px 0 8px;">The admin account is for setup: it creates trainer accounts. Trainers then add students and other trainers.</p>' : ''}
    ${clsLive.error ? `<div class="wz-error" role="alert">${escHtml(clsLive.error)}</div>` : ''}
    ${accts === null ? '<p class="wz-tip">Loading…</p>' : empty}
    ${accts && accts.length ? `<div style="overflow-x:auto;"><table class="wz-table cls-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>` : ''}</div>`;
}
window.openAddAccount = function() {
  const admin = CLS.role === 'admin';
  openModal(admin ? 'Add a trainer' : 'Add an account', `<form onsubmit="event.preventDefault(); classAddAccount()" style="display:flex; flex-direction:column; gap:10px;">
    <label class="field-label">Full name<input id="acc-name" class="lv-input" placeholder="First and last name"/></label>
    <label class="field-label">Username (letters, numbers, dots, dashes)<input id="acc-user" class="lv-input" autocapitalize="none" placeholder="for example jsmith"/></label>
    ${admin ? '<input type="hidden" id="acc-role" value="trainer"/>' : '<label class="field-label">Role<select id="acc-role" class="lv-select"><option value="student">Student</option><option value="trainer">Trainer (can manage accounts and see everyone)</option></select></label>'}
    <div id="cls-msg" role="alert"></div>
    <div style="display:flex; gap:8px; justify-content:flex-end;"><button type="button" class="lv-btn" onclick="closeModal()">Cancel</button><button type="submit" class="lv-btn lv-btn-primary">Create account</button></div></form>`);
  setTimeout(() => { const f = document.getElementById('acc-name'); if (f) f.focus(); }, 50);
  document.getElementById('acc-name').addEventListener('input', e => { const u = document.getElementById('acc-user'); if (!u.dataset.touched) u.value = e.target.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 32); });
  document.getElementById('acc-user').addEventListener('input', e => { e.target.dataset.touched = '1'; });
};
window.classAddAccount = async function() {
  const name = document.getElementById('acc-name').value.trim(), username = document.getElementById('acc-user').value.trim().toLowerCase(), role = document.getElementById('acc-role').value;
  if (!name || !username) return clsMsg('Fill in the full name and a username.');
  const r = await classApi('accounts', 'POST', { name, username, role });
  if (!r.ok) return clsMsg(r.data.error || 'Could not create the account.');
  loginSlip(r.data, 'Account created'); loadLive();
};
window.classReset = async function(username) {
  const r = await classApi('accounts/reset', 'POST', { username });
  if (!r.ok) return showToast(r.data.error || 'Could not reset the password.');
  loginSlip(r.data, 'Password reset'); loadLive();
};
window.classRemoveAsk = function(username) {
  const a = (clsLive.accounts || []).find(x => x.username === username) || { name: username };
  openModal('Remove account?', `<p style="margin-top:0;">Remove <strong>${escHtml(a.name)}</strong> (${escHtml(username)})${a.role === 'student' ? ' and delete their saved progress from the class' : ''}? This cannot be undone.${a.role === 'student' ? ' Save a class summary first if you need a record.' : ''}</p>
    <div style="display:flex; gap:8px; justify-content:flex-end;"><button class="lv-btn" onclick="closeModal()">Cancel</button><button class="lv-btn lv-btn-danger" onclick="classRemove('${escHtml(username)}')">Remove account</button></div>`);
};
window.classRemove = async function(username) {
  const r = await classApi('accounts/remove', 'POST', { username });
  closeModal(); showToast(r.ok ? 'Account removed.' : (r.data.error || 'Could not remove the account.')); loadLive();
};
// Login slip: the trainer sends it (copy, or their own mail program). The app never sends email itself.
let slipText = '';
function loginSlip(d, title) {
  const side = d.role === 'student' ? 'Student' : 'Trainer', web = CLS && CLS.server && !/127\.0\.0\.1|localhost/.test(CLS.server) ? CLS.server : '';
  slipText = `LogiVision Training Studio: your ${side.toLowerCase()} account\r\n\r\nName: ${d.name}\r\nUsername: ${d.username}\r\nTemporary password: ${d.tempPassword}\r\n\r\nOpen LogiVision Training Studio and sign in on the ${side} side with the details above.\r\nYou will be asked to choose your own password the first time.\r\nYou must be on the training network to sign in.` + (web ? `\r\nNo app on your PC? Open ${web} in Edge or Chrome.` : '');
  openModal(title, `<p style="margin-top:0;">Send these login details to <strong>${escHtml(d.name)}</strong>. The temporary password is shown only now; if it is lost, use <strong>Reset password</strong>.</p>
    <pre class="cls-slip">${escHtml(slipText)}</pre>
    <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;"><button class="lv-btn" onclick="classCopySlip()">Copy</button><a class="lv-btn" href="mailto:?subject=${encodeURIComponent('Your LogiVision account')}&body=${encodeURIComponent(slipText)}">Email…</a><button class="lv-btn lv-btn-primary" onclick="closeModal()">Done</button></div>`);
}
window.classCopySlip = async function() {
  try { await navigator.clipboard.writeText(slipText); showToast('Login details copied.'); }
  catch (e) { const r = document.createRange(), pre = document.querySelector('.cls-slip'); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); showToast('Press Ctrl+C to copy the selected text.'); }
};

// ---------- Start-up (called by 20-startup.js) ----------
window.classGateStart = async function() {
  await loadLocalSettings();
  const saved = loadClassSession();   // a page reload keeps the sign-in; a new start of the app does not
  if (saved && saved.role === 'local') { CLS = saved; return enterApp(); }
  if (saved && saved.token && !saved.mustChange) {
    const r = await classApi('me/progress', 'GET', null, saved.server, saved.token);
    if (r.ok) { CLS = saved; return enterApp(); }
  }
  CLS = null; saveClassSession();
  gateShow(!SERVED && !clsLocal.admin ? 'setup' : 'signin');
};
