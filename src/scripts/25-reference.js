// ================== REFERENCE: glossary, how-to cards, synonym search (plan P3.7) ==================
// Tags: Legacy (old versions or procedures), Paradox only (the old Paradox database tools),
//       US only (US store profile), Demo only (demo and training installs, never a customer site).
// "aka" lists the words people actually say, so a search for "void" finds Error Correc.
const GLOSSARY = [
  { term: 'L-POS', aka: ['register', 'lane program', 'front end', 'till'], module: 'M1', def: 'The register program on each lane. It sells from its own copy of the items, so it keeps selling when the office is down.' },
  { term: 'L-BOSS', aka: ['back office', 'office PC', 'BOSS'], module: 'M1', def: 'The back-office program. Items, prices, cashiers and reports are kept here and sent to the lanes.' },
  { term: 'Lane', aka: ['terminal', 'register 001', 'POS 1'], module: 'M0', def: 'One checkout: a PC running L-POS with its scanner, printer and drawer. The trainer store has Lane 001.' },
  { term: 'PLU', aka: ['item number', 'product code', 'price look-up'], module: 'M1', def: 'The number of an item in the item file. Type the number, then press [PLU] to ring it.' },
  { term: 'Department key', aka: ['dept', 'open department', 'Grocery key', 'Produce key'], module: 'M1', def: 'Rings an amount straight into a department, with no item record. Used for items without a PLU.' },
  { term: 'Split pricing', aka: ['@/for', 'multi-buy', '3 for $1', 'quantity pricing'], module: 'M1', def: 'Selling part of a deal: 2 @/for 3 @/for 1.00 rings 2 items of a "3 for $1.00" deal, and the lane divides the price.' },
  { term: 'Error Correc', aka: ['void', 'void a line', 'line void', 'delete item'], module: 'M1', def: 'Voids one line of the current sale. The void shows on the journal under the cashier.' },
  { term: 'Cancel Sale', aka: ['void sale', 'cancel transaction', 'abort sale'], module: 'M1', def: 'Voids the whole current sale.' },
  { term: 'Clear', aka: ['clear entry', 'backspace'], module: 'M1', def: 'Empties what is being typed. It does not touch lines already rung.' },
  { term: 'Tender', aka: ['payment', 'pay', 'media'], module: 'M1', def: 'How the customer pays: cash, cheque, MC/Visa, debit and so on. Only cash gives change.' },
  { term: 'Journal (EJ)', aka: ['electronic journal', 'transaction log', 'EJ'], module: 'M1', def: 'The record of every sale. The lane keeps its own; L-BOSS shows the copy polling has collected.' },
  { term: 'Hold & Recall', aka: ['suspend', 'park a sale', 'resume'], module: 'M2', def: 'Parks the current sale so you can serve someone else, then brings it back.' },
  { term: 'Refund', aka: ['return', 'money back'], module: 'M2', def: 'Press [Refund] first, then ring the item: it becomes a return line and the customer is paid back.' },
  { term: 'Price Modify', aka: ['price override', 'change price at the till'], module: 'M2', def: 'Changes the price of the current entry only (the usual setting). A store can program it to update the back office too.' },
  { term: 'Training mode', aka: ['practice mode', 'training'], module: 'M2', def: 'Sales ring and print but are not saved to the sales files. Always check the lane is back in normal mode.' },
  { term: 'Pickup', aka: ['cash drop', 'skim', 'pick-up'], module: 'M2', def: 'Takes extra cash out of the drawer to the office. Amount first, then the key.' },
  { term: 'Loan', aka: ['change fund', 'add float', 'paid in'], module: 'M2', def: 'Adds change to the drawer. Amount first, then the key.' },
  { term: 'Float', aka: ['opening cash', 'starting cash', 'bank'], module: 'M4', def: 'The cash the drawer starts the day with. It is part of the cash expected at close.' },
  { term: 'Register Outbox', aka: ['lane outbox', 'sales waiting', 'outbox'], module: 'M0', def: 'Where the lane keeps finished sales until polling collects them for the office.' },
  { term: 'Register Inbox', aka: ['lane inbox', 'inbox'], module: 'M3', def: 'Where changes from the office wait on the lane until L-POS is running and reads them.' },
  { term: 'Local Outbox', aka: ['L-BOSS outbox', 'office outbox', 'changes waiting'], module: 'M3', def: 'Where L-BOSS keeps changes for a lane it cannot reach. Polling delivers them when the lane is back.' },
  { term: 'Polling', aka: ['communication', 'comms', 'polling cycle'], module: 'M0', def: 'The regular exchange between L-BOSS and the lanes: it collects sales and delivers waiting changes.' },
  { term: 'Communicate Now', aka: ['poll now', 'force polling'], module: 'M4', def: 'In File: View Polling Status, runs a polling cycle straight away instead of waiting.' },
  { term: 'Post', aka: ['save', 'post a change'], module: 'M3', def: 'Saves a change in L-BOSS. The lane does not have it until it is sent.' },
  { term: 'Send to register (Satellite)', aka: ['satellite', 'send', 'send one item', 'single deploy'], module: 'M3', def: 'Sends the item, cashier or account you changed to the lane. The icon turns green when something posted is waiting.' },
  { term: 'Deploy all changes', aka: ['deploy', 'full deploy', 'send everything'], module: 'M3', def: 'Events/Tasks: sends everything waiting, including price batches and PosSetup changes.' },
  { term: 'Price batch', aka: ['promotion', 'promo', 'sale price', 'batch'], module: 'M3', def: 'A set of temporary prices with dates. Batches only reach the lane with Deploy all changes.' },
  { term: 'Operator', aka: ['cashier', 'cashier number', 'user'], module: 'M3', def: 'A cashier record: number, name, password and security level. Set up in Maintenance → Operators, then sent to the lane.' },
  { term: 'Security level', aka: ['access level', 'permissions'], module: 'M3', def: 'Decides which keys and screens an operator may use.' },
  { term: 'View Log', aka: ['logs', 'status screen', 'U S N Ck Lo'], module: 'M2', def: 'L-BOSS log tabs: U urgent messages, S status (what is waiting where), N normal messages, Ck sales check, Lo file exchanges.' },
  { term: 'Urgent message', aka: ['U tab', 'red message', 'alert'], module: 'M2', def: 'A problem L-BOSS wants someone to act on, such as an import error or a demo limit. The store routine: log it (write it in the ticket), take action, then delete it in View Log → U.' },
  { term: 'Cashier report', aka: ['operator report', 'Alt-F2'], module: 'M4', def: 'The lane report for the cashier signed on: sales, tax, tenders and the drawer.' },
  { term: 'Terminal report', aka: ['lane report', 'register report'], module: 'M4', def: 'The lane report for everything rung on that lane today. Like every lane report, it needs the link to L-BOSS (PG p.19).' },
  { term: 'Floating cashier report', aka: ['all lanes cashier report'], module: 'M4', def: 'A cashier report for a cashier who works on more than one lane. It needs the network to the office.' },
  { term: 'Media declaration', aka: ['drawer count', 'cash count', 'declaration', 'cash up'], module: 'M4', def: 'L-BOSS Entry → Pick-up / Media Declaration: the counted drawer is entered and L-BOSS shows over or short.' },
  { term: 'Over / short', aka: ['shortage', 'overage', 'difference'], module: 'M4', def: 'Counted minus expected. Less cash than expected is short; more is over.' },
  { term: 'Tax 1 / Tax 2', aka: ['GST', 'RST', 'PST', 'HST', 'QST', 'sales tax'], module: 'M1', def: 'The two tax keys of L-POS. The trainer captions them with your province\'s tax names.' },
  { term: 'Hardware key (KeyRdr)', aka: ['licence', 'license', 'dongle', 'PT600', 'KeyRdr'], module: 'M5a', def: 'The licence key. KeyRdr shows whether it is present. Without it the install runs as a demo with a $100 sales limit.' },
  { term: 'Demo limit', aka: ['demo mode', '$100 limit', 'DEMO LIMIT'], tag: 'Demo only', module: 'M5a', def: 'A demo install stops processing sales after $100. On a customer site, escalate: it is a licensing question.' },
  { term: 'Report_Blank.sql', aka: ['demo reset', 'blank reports'], tag: 'Demo only', module: 'M7', def: 'Clears the sales of a demo or training install. Never run it on a customer site.' },
  { term: 'PosSetup', aka: ['pos setup', 'buttons', 'keyboard layout'], module: 'M6', def: 'The tool that sets up keys, buttons and tender options. Changes go to the lane with Deploy all changes.' },
  { term: 'Scanner Definition Table', aka: ['barcode prefix', 'scanner table'], module: 'M6', def: 'Rules that strip or change barcode prefixes (like A0) before the lane looks the item up.' },
  { term: 'FileMaint', aka: ['file maintenance', 'Paradox tool'], tag: 'Paradox only', module: 'M7', def: 'Repairs and maintains the old Paradox data files.' },
  { term: 'FixSIL', aka: ['repair duplicates', 'SIL repair'], tag: 'Paradox only', module: 'M7', def: 'Finds and repairs duplicate records in SIL item files.' },
  { term: '.hdr header file', aka: ['header', 'import header', 'hdr'], tag: 'Legacy', module: 'M7', def: 'The small file that tells the import what a data file holds. Covered in the stretch modules.' },
  { term: 'Archive bit', aka: ['archive flag'], tag: 'Legacy', module: 'M7', def: 'A Windows file flag. In the 2007 guide, L-BOSS ignores a file in its Inbox until the archive bit is cleared. Newer versions may differ, and no import screen is documented. File builders handle it; trainees escalate a file stuck in the Inbox.' },
  { term: 'Food Stamp / WIC', aka: ['EBT', 'food stamps'], tag: 'US only', module: 'M7', def: 'US tender keys. They only appear in the US store profile.' },
  { term: 'Staging', aka: ['set up a store', 'install', 'staging lab'], module: '', def: 'Preparing a new store\'s PCs before they go to site: names, shares, network and the first deploy.' }
];
const HOWTO = [
  { title: 'Sign on to a lane', module: 'M1', steps: ['Type the cashier number.', 'Press [Cshr ID #].', 'To sign off, press [Cshr ID #] again with nothing typed.'] },
  { title: 'Ring an item by number', module: 'M1', steps: ['Type the PLU number.', 'Press [PLU].', 'For several: type the quantity, press [@/for] first.'] },
  { title: 'Void one line', module: 'M1', steps: ['Select the line with [Up] / [Down].', 'Press [Error Correc].'] },
  { title: 'Take a split payment', module: 'M1', steps: ['Press [Sub Total].', 'Type the cash amount, press [Cash].', 'Press [Debit] or [MC Visa] for the exact balance: cards give no change.'] },
  { title: 'Refund an item', module: 'M2', steps: ['Press [Refund].', 'Ring the item.', 'Sub Total and pay the customer back.'] },
  { title: 'Pick up cash from the drawer', module: 'M2', steps: ['Type the amount.', 'Open [Tender Menu], press [Pickup].', 'Press [Cash], then [Pickup] again to finish.'] },
  { title: 'Change a price and send it', module: 'M3', steps: ['L-BOSS → Maintenance → PLU: open the item.', 'Type the new price and post it.', 'Click Send to register (Satellite), or Events/Tasks → Deploy all changes.', 'On the lane: type the PLU, press [Price Check].'] },
  { title: 'Add a cashier', module: 'M3', steps: ['L-BOSS → Maintenance → Register > Operators.', 'Add the number, name and level; post it.', 'Click Send to register.', 'Sign the cashier on at the lane to prove it.'] },
  { title: 'Find what is waiting, and where', module: 'M5a', steps: ['L-BOSS → View Log → Status (S).', 'Local Outbox: changes the office could not deliver.', 'Register Outbox: sales the office has not collected.', 'Lane not reachable? Check the cable, switch and that the lane PC is on.'] },
  { title: 'Collect the latest figures now', module: 'M4', steps: ['L-BOSS → File: View Polling Status.', 'Click Communicate Now.'] },
  { title: 'Post the drawer count', module: 'M4', steps: ['Communicate Now first, so the figures are current.', 'L-BOSS → Entry → Pick-up / Media Declaration.', 'Type the counted cash (and any other media), then Post Declaration.'] },
  { title: 'Print the lane reports', module: 'M4', steps: ['[Option Menu] → Reports (Ctrl-F5).', 'Cashier, terminal or floating cashier report (Alt-F2 prints the cashier report).'] }
];
const TAG_CLASS = { 'Legacy': 'tag-legacy', 'Paradox only': 'tag-paradox', 'US only': 'tag-us', 'Demo only': 'tag-demo' };
const tagHtml = t => t ? `<span class="ref-tag ${TAG_CLASS[t] || ''}">${escHtml(t)}</span>` : '';
function moduleLabel(mid) { const m = COURSE.find(x => x.id === mid); return m ? `Module ${m.num}` : ''; }
function refMatches(q, words) { const ql = q.toLowerCase(); return !ql || words.some(w => String(w).toLowerCase().includes(ql)); }

let refTab = 'glossary', refShowAdvanced = false;
window.setRefTab = function(t) { refTab = t; renderReference(); if (t === 'manual') renderGuide(); };
function renderReference() {
  const box = document.getElementById('ref-panel'); if (!box) return;
  document.querySelectorAll('#ref-tabs [data-ref]').forEach(b => { const on = b.dataset.ref === refTab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
  const q = ((document.getElementById('guide-search') || {}).value || '').trim();
  const manual = document.getElementById('guide-manual');
  if (manual) manual.classList.toggle('hidden', refTab !== 'manual');
  box.classList.toggle('hidden', refTab === 'manual');
  if (refTab === 'glossary') {
    // Design review F19: Legacy words and the Module 7 stretch words stay out of the A to Z until asked for; a search finds them all.
    const advanced = g => g.tag === 'Legacy' || g.module === 'M7';
    const nAdv = GLOSSARY.filter(advanced).length;
    const rows = GLOSSARY.filter(g => refMatches(q, [g.term, g.def, g.tag || '', ...g.aka]) && (q || refShowAdvanced || !advanced(g)))
      .sort((a, b) => a.term.replace(/^\W+/, '').localeCompare(b.term.replace(/^\W+/, '')));
    const toggle = q ? '' : `<label class="lv-check-line ref-adv"><input type="checkbox" ${refShowAdvanced ? 'checked' : ''} onchange="refShowAdvanced = this.checked; renderReference();"/> Also show legacy and Module 7 words (${nAdv})</label>`;
    box.innerHTML = toggle + (rows.length ? `<dl class="ref-gloss">${rows.map(g => `<div class="ref-item"><dt>${escHtml(g.term)} ${tagHtml(g.tag)} <span class="ref-mod">${moduleLabel(g.module)}</span></dt>
      <dd>${escHtml(g.def)}${g.aka.length ? `<div class="ref-aka">Also called: ${g.aka.map(escHtml).join(', ')}</div>` : ''}</dd></div>`).join('')}</dl>`
      : `<p class="card-desc">No glossary words match "<strong>${escHtml(q)}</strong>". Try the How-to cards or the Manual tab.</p>`);
  } else if (refTab === 'howto') {
    const rows = HOWTO.filter(h => refMatches(q, [h.title, ...h.steps]));
    box.innerHTML = rows.length ? `<div class="ref-howto">${rows.map(h => `<div class="ref-card"><div class="ref-card-head"><strong>${escHtml(h.title)}</strong><span class="ref-mod">${moduleLabel(h.module)}</span></div>
      <ol>${h.steps.map(s => `<li>${escHtml(s)}</li>`).join('')}</ol></div>`).join('')}</div>`
      : `<p class="card-desc">No how-to cards match "<strong>${escHtml(q)}</strong>".</p>`;
  }
  const count = document.getElementById('guide-match-count');
  if (count && refTab !== 'manual') count.textContent = q ? `Searching "${q}", including the words people use for each term.` : (refTab === 'glossary' ? `${refShowAdvanced ? GLOSSARY.length : GLOSSARY.filter(g => g.tag !== 'Legacy' && g.module !== 'M7').length} words, A to Z.` : `${HOWTO.length} how-to cards.`);
}
// The one search box serves all three tabs; synonyms find the glossary term.
(function hookGuideSearch() {
  const orig = window.filterGuide;
  window.filterGuide = function() { if (refTab === 'manual') return orig.apply(this, arguments); renderReference(); };
})();
window.openGlossaryTerm = function(term) {
  refTab = 'glossary'; switchView('guide');
  const box = document.getElementById('guide-search'); if (box) box.value = term;
  renderReference();
};
