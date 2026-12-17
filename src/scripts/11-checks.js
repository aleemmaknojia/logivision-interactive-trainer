// ================== QUESTION BANK + MODULE CHECKS (plan §3.5, P3.4) ==================
// Question bank format (plan §3.5): { id, module, type, stem, options: [{ text, correct, why }], source }.
// Drafted for the trainer from the course content; the supervisor reviews it (marked "draft" in the player).
// Every lesson's own quick-check questions join the bank too (see bankQuestions()).
const QUESTION_BANK = [
  // ---- Module 1: Register basics ----
  { id: 'q1.1', module: 'M1', type: 'mcq', stem: 'How do you ring PLU 20 on L-POS?', source: 'Lesson 1.2', options: [
    { text: 'Type 20, then press [PLU].', correct: true, why: 'L-POS is number first, then the key.' },
    { text: 'Press [PLU], then type 20.', correct: false, why: 'The number comes first. Pressing [PLU] with nothing typed does nothing useful.' },
    { text: 'Type 20, then press [Sub Total].', correct: false, why: '[Sub Total] moves the sale to payment; it does not ring an item.' } ] },
  { id: 'q1.2', module: 'M1', type: 'mcq', stem: 'The customer does not want one item that is already rung. The rest of the sale is fine. Which key?', source: 'Lesson 1.4', options: [
    { text: '[Error Correc] on that line.', correct: true, why: 'It voids one line and keeps the rest of the sale.' },
    { text: '[Cancel Sale].', correct: false, why: 'That voids the whole sale, not one line.' },
    { text: '[Clear].', correct: false, why: '[Clear] only empties what you are typing. It does not touch lines already rung.' } ] },
  { id: 'q1.3', module: 'M1', type: 'mcq', stem: 'The total is $4.17 and the customer pays with MC/Visa. How much goes on the card?', source: 'Lesson 1.5', options: [
    { text: 'Exactly $4.17: card payments give no change.', correct: true, why: 'Right. Only cash gives change.' },
    { text: '$5.00, and the lane gives $0.83 change.', correct: false, why: 'Giving cash change on a card payment is a common mistake: the drawer comes up short.' },
    { text: 'Any amount: the lane fixes it at close.', correct: false, why: 'The tender decides what ends up in the drawer and the reports.' } ] },
  { id: 'q1.4', module: 'M1', type: 'mcq', stem: 'A customer buys 4 of PLU 5. What is the best way to ring it?', source: 'Lesson 1.3', options: [
    { text: 'Type 4, press [@/for], then type 5 and press [PLU].', correct: true, why: 'One line, quantity 4. The quantity applies to the next item you ring.' },
    { text: 'Ring PLU 5 four times.', correct: false, why: 'It works, but four lines are slower and harder to correct.' },
    { text: 'Type 5, press [PLU], then type 4 and press [@/for].', correct: false, why: 'The quantity comes before the item.' } ] },
  { id: 'q1.5', module: 'M1', type: 'mcq', stem: 'You need to step away from the lane for a minute. What do you do?', source: 'Lesson 1.1', options: [
    { text: 'Press [Lock Keybd]; only you (or a manager) can unlock it.', correct: true, why: 'Lanes left open are a common store complaint.' },
    { text: 'Leave it: nobody will touch it.', correct: false, why: 'Every sale is recorded under the cashier signed on.' },
    { text: 'Press [Cancel Sale].', correct: false, why: 'That voids a sale; it does not protect the lane.' } ] },
  { id: 'q1.6', module: 'M1', type: 'mcq', stem: 'A sale rung two minutes ago is not in the L-BOSS Journal yet. What is most likely?', source: 'Lesson 1.6', options: [
    { text: 'It is still in the lane\'s Outbox, waiting for polling to collect it.', correct: true, why: 'Right. Polling brings sales to the office on its next cycle.' },
    { text: 'The sale was lost.', correct: false, why: 'The lane saves every sale in its Outbox first, so nothing is lost.' },
    { text: 'The cashier must ring it again.', correct: false, why: 'That would count the sale twice.' } ] },

  // ---- Module 2: Exceptions and the drawer ----
  { id: 'q2.1', module: 'M2', type: 'mcq', stem: 'A customer forgot the milk, and there is a line behind them. What do you do with their sale?', source: 'Lesson 2.1', options: [
    { text: 'Press [Hold & Recall] to park it, serve the next customer, then recall it.', correct: true, why: 'The held sale waits; nothing is lost.' },
    { text: 'Cancel the sale and ring it again later.', correct: false, why: 'Cancelling makes the cashier ring everything twice and puts a void on the journal.' },
    { text: 'Leave the sale open and make the line wait.', correct: false, why: 'Hold & Recall exists so one slow customer does not block everyone.' } ] },
  { id: 'q2.2', module: 'M2', type: 'mcq', stem: 'A customer returns PLU 5. In which order do you ring it?', source: 'Lesson 2.2', options: [
    { text: '[Refund] first, then the item.', correct: true, why: 'Refund marks the next item as a return line.' },
    { text: 'The item first, then [Refund].', correct: false, why: 'That sells the item. Refund comes first.' },
    { text: 'Pay the customer from the drawer by hand.', correct: false, why: 'Refunds must be rung so the drawer count matches at the end of the day.' } ] },
  { id: 'q2.3', module: 'M2', type: 'mcq', stem: 'With the usual setting, what does [Price Modify] change?', source: 'Lesson 2.3', options: [
    { text: 'The price of this entry only.', correct: true, why: 'The item file is not touched (DG §2.2).' },
    { text: 'The item price on every lane.', correct: false, why: 'Only if the store programmed the key to update the back office too.' },
    { text: 'The price in the L-BOSS Journal.', correct: false, why: 'The journal records what happened; it is not edited from the lane.' } ] },
  { id: 'q2.4', module: 'M2', type: 'mcq', stem: 'A lane was left in Training mode all morning. What happened to its sales?', source: 'Lesson 2.4', options: [
    { text: 'They rang and printed but were not saved to the sales files.', correct: true, why: 'That is what Training mode does (PG §16.1). Always check the status line.' },
    { text: 'They were saved as normal.', correct: false, why: 'Training sales are not counted.' },
    { text: 'They are in the Outbox, waiting.', correct: false, why: 'Training sales never go to the sales files at all.' } ] },
  { id: 'q2.5', module: 'M2', type: 'mcq', stem: 'The drawer has too much cash and the manager takes $200 to the office. Which key?', source: 'Lesson 2.5', options: [
    { text: '[Pickup], with the amount typed first.', correct: true, why: 'A pickup takes cash out; amount first, then the key.' },
    { text: '[Loan].', correct: false, why: 'A loan adds change to the drawer.' },
    { text: '[No Sale], then take the cash.', correct: false, why: 'Then the drawer count at close will be $200 short.' } ] },

  // ---- Module 3: Items and prices ----
  { id: 'q3.1', module: 'M3', type: 'mcq', stem: 'You posted a new price in L-BOSS, but the lane still rings the old one. What do you check first?', source: 'Lesson 3.1', options: [
    { text: 'Whether the change was sent (Send to register / Deploy all changes).', correct: true, why: 'Posting saves it in the office; sending takes it to the lane.' },
    { text: 'Whether the lane needs a new item file from a USB stick.', correct: false, why: 'Changes travel over the network when they are sent.' },
    { text: 'Whether the cashier keyed it with [Price Modify].', correct: false, why: 'Price Modify changes one sale, not the item price.' } ] },
  { id: 'q3.2', module: 'M3', type: 'mcq', stem: 'Which one sends everything waiting, including price batches?', source: 'Lesson 3.4', options: [
    { text: 'Tasks / Deploy → Deploy all changes.', correct: true, why: 'Promotions (batches) only go with Deploy all changes.' },
    { text: 'The Send to register (Satellite) button.', correct: false, why: 'Satellite sends the item, cashier or account you changed, not batches.' },
    { text: 'File: View Polling Status.', correct: false, why: 'Polling collects sales and delivers waiting files; it does not create them.' } ] },
  { id: 'q3.3', module: 'M3', type: 'mcq', stem: 'You sent a price while Lane 1 was unreachable. Where does the change wait?', source: 'Ticket T5', options: [
    { text: 'In the L-BOSS Local Outbox, until polling reaches the lane.', correct: true, why: 'Right (PG §13.1.1).' },
    { text: 'In the register Inbox.', correct: false, why: 'The register Inbox is used when the lane is reachable but L-POS is not running.' },
    { text: 'Nowhere: it is lost and must be sent again.', correct: false, why: 'Nothing is lost; it waits in the Local Outbox.' } ] },
  { id: 'q3.4', module: 'M3', type: 'mcq', stem: 'The lane is reachable but the L-POS program is not running. Where does a sent change wait?', source: 'Ticket T6', options: [
    { text: 'In the register Inbox; L-POS reads it when it starts.', correct: true, why: 'Right (PG §13.1.1).' },
    { text: 'In the L-BOSS Local Outbox.', correct: false, why: 'The lane is reachable, so the file was copied to the lane.' },
    { text: 'In the register Outbox.', correct: false, why: 'The Outbox holds sales going to the office, not changes coming in.' } ] },
  { id: 'q3.5', module: 'M3', type: 'mcq', stem: 'A new cashier gets "Unknown Operator" at the lane. What does that tell you?', source: 'Ticket T4', options: [
    { text: 'The lane has no record of that cashier: it was not sent, or has not arrived.', correct: true, why: 'Check L-BOSS, then where the change is waiting.' },
    { text: 'The cashier typed the wrong password.', correct: false, why: 'The lane does not know the cashier number at all.' },
    { text: 'The security level is too low.', correct: false, why: 'A level problem would block a key, not the sign-on.' } ] },

  // ---- Module 4: End of day ----
  { id: 'q4.1', module: 'M4', type: 'mcq', stem: 'Where do you post the cashier\'s drawer count in L-BOSS?', source: 'Lesson 4.2', options: [
    { text: 'Entry → Pick-up / Media Declaration.', correct: true, why: 'L-BOSS then shows over or short (DG §5.3).' },
    { text: 'Maintenance → Operators.', correct: false, why: 'That is where cashiers are set up, not counted.' },
    { text: 'On the lane, with [Pickup].', correct: false, why: 'A pickup moves cash to the office during the day; the count is entered in L-BOSS.' } ] },
  { id: 'q4.2', module: 'M4', type: 'mcq', stem: 'L-BOSS warns that its drawer totals are from this morning. What do you do before posting the count?', source: 'Lesson 4.2', options: [
    { text: 'Communicate Now (File: View Polling Status) to collect the latest totals.', correct: true, why: 'L-BOSS only knows what polling has collected.' },
    { text: 'Post it anyway; it will fix itself.', correct: false, why: 'Over/short would be worked out against old figures.' },
    { text: 'Ask the cashier to count again.', correct: false, why: 'The count is fine; the office figures are old.' } ] },
  { id: 'q4.3', module: 'M4', type: 'mcq', stem: 'L-BOSS expects $112.35 cash and the cashier counted $102.35. What does the declaration show?', source: 'Lesson 4.2', options: [
    { text: 'Short $10.00.', correct: true, why: 'Counted less than expected is short.' },
    { text: 'Over $10.00.', correct: false, why: 'Over means more cash than expected.' },
    { text: 'Balanced.', correct: false, why: 'Balanced means the count matches exactly.' } ] },
  { id: 'q4.4', module: 'M4', type: 'mcq', stem: 'On the lane, how do you open the reports?', source: 'Lesson 4.1', options: [
    { text: '[Option Menu] → Reports (or Ctrl-F5 on the keyboard).', correct: true, why: 'Alt-F2 prints the cashier report directly.' },
    { text: '[Sub Total] → Reports.', correct: false, why: 'Sub Total goes to payment.' },
    { text: 'Reports are only in L-BOSS.', correct: false, why: 'The lane prints its own cashier and terminal reports.' } ] },

  // ---- Module 5a: Basic troubleshooting ----
  { id: 'q5.1', module: 'M5a', type: 'case', stem: 'The lane and the office show different prices for the same item. What do you look for first?', source: 'Tickets T3, 5a.2', options: [
    { text: 'A change that was posted in L-BOSS but not sent.', correct: true, why: 'It is the most common cause, and the quickest to check.' },
    { text: 'A broken item file on the lane.', correct: false, why: 'Rare; check the simple thing first.' },
    { text: 'A cashier using [Price Modify].', correct: false, why: 'That changes one sale, not the item price on the lane.' } ] },
  { id: 'q5.2', module: 'M5a', type: 'case', stem: 'Where do you see whether Lane 1 is reachable and what is waiting for it?', source: 'Tickets T1, T5', options: [
    { text: 'L-BOSS → View Log → S (Status).', correct: true, why: 'It lists the Local Outbox and the register Outbox.' },
    { text: 'L-BOSS → Journal.', correct: false, why: 'The Journal shows sales already collected.' },
    { text: 'The lane\'s receipt printer.', correct: false, why: 'The lane does not report the office link there.' } ] },
  { id: 'q5.3', module: 'M5a', type: 'case', stem: 'After a power cut, what do you check?', source: 'Ticket 5a.3', options: [
    { text: 'The network gear, and that L-POS was started on each lane.', correct: true, why: 'Either one stops changes and sales moving.' },
    { text: 'Only the printers.', correct: false, why: 'Printers do not stop changes reaching the lane.' },
    { text: 'Nothing: everything restarts by itself.', correct: false, why: 'Switches and programs often do not come back on their own.' } ] },
  { id: 'q5.4', module: 'M5a', type: 'case', stem: 'Reports stopped moving, the network is fine, and View Log → U says "DEMO LIMIT exceeded". What do you do?', source: 'Tickets T2, 5a.4', options: [
    { text: 'Escalate to your supervisor: it is a licensing question.', correct: true, why: 'The demo reset is for training installs only.' },
    { text: 'Run Report_Blank.sql to clear it.', correct: false, why: 'Never on a customer site (Module 7).' },
    { text: 'Restart the lane.', correct: false, why: 'The urgent message names the cause; restarting changes nothing.' } ] },
  { id: 'q5.5', module: 'M5a', type: 'case', stem: 'The store says "our sales are lost". What do you check before agreeing?', source: 'Ticket T1', options: [
    { text: 'View Log → Status: the sales are probably waiting in the register Outbox.', correct: true, why: 'Lanes keep selling offline and keep every sale.' },
    { text: 'Nothing; tell them to ring the sales again.', correct: false, why: 'That would count every sale twice once polling collects them.' },
    { text: 'The L-BOSS Journal only.', correct: false, why: 'The Journal shows what was collected, not what is waiting.' } ] }
];

// Lesson quick checks join the bank, in the same format.
function bankQuestions(moduleId) {
  const out = QUESTION_BANK.filter(q => !moduleId || q.module === moduleId);
  COURSE.forEach(m => {
    if (moduleId && m.id !== moduleId) return;
    (m.lessons || []).forEach(l => (l.quiz || []).forEach((q, i) => out.push({
      id: `${l.id}#${i}`, module: m.id, type: l.kind === 'ticket' ? 'case' : 'mcq', stem: q.q, source: `${l.kind === 'ticket' ? 'Ticket' : 'Lesson'} ${l.id}`,
      options: q.options.map(o => ({ text: o.t, correct: !!o.ok, why: o.why }))
    })));
  });
  return out;
}

// ---- Module checks: a graded quiz (≥ 80 %), then a practical with no hints and the trainer aids off.
// From Module 2 the practical is a ticket: something in the store is also broken (plan §3.5).
const CHECK_QUESTIONS = 5, CHECK_PASS = 0.8;
const MODULE_CHECKS = {
  M1: {
    id: 'C1', title: 'Module 1 check', minutes: 12, keys: M1_KEYS,
    ticket: { from: 'Store manager', priority: 'Check', text: 'Before you go on a lane by yourself, show me a full shift: sign on, ring, fix a mistake, take payment, find the sale in the office, and lock up.' },
    setup: () => presetStore({ signedIn: false }),
    steps: [
      { text: 'Sign on (cashier 6)', on: e => e.type === 'signin' },
      { text: 'Ring 3 × PLU 5 on one line', on: e => lineOf(e, l => l.plu === '5' && l.qty === 3) },
      { text: 'Void one line with [Error Correc]', on: e => e.type === 'line_voided' },
      { text: 'Sell PLU 20, paid with a $20 bill', on: e => e.type === 'sale_complete' && e.plus.includes('20') && e.methods.includes('CASH') },
      { text: 'Find a sale in the L-BOSS Journal', on: e => e.type === 'lboss_screen' && e.sub === 'ej' },
      { text: 'Lock the lane', on: e => e.type === 'lock' }
    ]
  },
  M2: {
    id: 'C2', title: 'Module 2 check', minutes: 14, keys: M2_KEYS, views: ['lpos', 'lboss'],
    ticket: { from: 'Store manager', priority: 'Check', text: 'Busy Saturday. A customer forgot something, another is returning soup, the drawer is full, and the office says it has no sales from Lane 1 since 10 o\'clock.' },
    setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); seedLaneSales(2, true); state.networkDown = true; saveState(); renderStoreBar(); },
    steps: [
      { text: 'Hold a sale, serve someone else, then recall and pay it', on: e => e.type === 'sale_recalled' },
      { text: 'Refund PLU 5 in cash', on: e => e.type === 'sale_complete' && e.total < 0 },
      { text: 'Pick up $200 cash from the drawer', on: e => e.type === 'drawer_op' && e.kind === 'pickup' },
      { text: 'Find where Lane 1\'s sales are waiting', on: e => e.type === 'viewlog_tab' && e.tab === 'S' },
      { text: 'Get Lane 1\'s sales to the office', done: () => !state.networkDown && state.posOutbox.length === 0 }
    ]
  },
  M3: {
    id: 'C3', title: 'Module 3 check', minutes: 14, keys: M2_KEYS, views: ['lboss', 'lpos'],
    ticket: { from: 'Store owner', priority: 'Check', text: 'Salad dressing (PLU 4) goes to $3.49 today, and Jordan starts as cashier 9 (level 2) this afternoon. Please set both up and make sure Lane 1 has them.' },
    setup: () => { presetStore({ signedIn: false }); resetStoreQueues(); lessonResetItems({ plus: ['4'], removeOps: ['9'] }); state.networkDown = true; saveState(); renderStoreBar(); },
    steps: [
      { text: 'PLU 4 posted at $3.49 in L-BOSS', on: e => e.type === 'plu_posted' && e.plu === '4' && Math.abs(e.price - 3.49) < 0.001 },
      { text: 'Cashier 9 posted in L-BOSS', on: e => e.type === 'plu_posted' && e.op === '9' },
      { text: 'Both changes on Lane 1', done: () => Math.abs(((state.posDb.plus.find(p => p.plu === '4')) || {}).price - 3.49) < 0.001 && state.posDb.ops.some(o => o.id === '9') },
      { text: 'Cashier 9 signs on at the lane', on: e => e.type === 'signin' && e.id === '9' },
      { text: 'Price Check PLU 4 on the lane shows $3.49', on: e => e.type === 'price_check' && e.plu === '4' && Math.abs((findPlu('4') || {}).price - 3.49) < 0.001 }
    ]
  },
  M4: {
    id: 'C4', title: 'Module 4 check', minutes: 12, keys: M4_KEYS, views: ['lpos', 'lboss'],
    ticket: { from: 'Store manager', priority: 'Check', text: 'Close Lane 1 for the night. Pick up $400, print the cashier report, and post the count: the cashier counted $112.40 in cash.' },
    setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.drawerTotals = { Cash: 512.40, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 }; state.bossDrawer = null; state.declarations = []; state.networkDown = true; currentEntryTab = 'inv'; saveState(); renderLposAll(); renderStoreBar(); },
    steps: [
      { text: 'Pick up $400 cash on the lane', on: e => e.type === 'drawer_op' && e.kind === 'pickup' },
      { text: 'Print the cashier report on the lane', on: e => e.type === 'lane_report' && e.kind === 'cashier' && e.ok },
      { text: 'Get the drawer totals to L-BOSS', on: e => e.type === 'drawer_collected' },
      { text: 'Post the declaration: $112.40 cash, balanced', on: e => e.type === 'declaration_posted' && Math.abs(e.cash - 112.40) < 0.005 && Math.abs(e.overShort) < 0.005 }
    ]
  },
  M5a: {
    id: 'C5a', title: 'Module 5a check', minutes: 12, fade: 2, views: ['lboss', 'lpos'],
    ticket: { from: 'Store owner, by phone', priority: 'Check', text: 'Rice should be $2.79 since this morning, but Lane 1 rings $2.99, and my sales report has nothing from Lane 1 either.' },
    setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['2'] }); seedLaneSales(2, true); const p = state.lbossDb.plus.find(x => x.plu === '2'); p.price = 2.79; state.networkDown = true; sendToAllLanes(makePackage('one', { plus: [clone(p)] })); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
    steps: [
      { text: 'Find what is waiting, and where (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S' },
      { text: 'Fix the link to Lane 1', done: () => !state.networkDown },
      { text: 'Lane 1\'s sales reach the office', done: () => !state.networkDown && state.posOutbox.length === 0 },
      { text: 'Prove it: Price Check PLU 2 shows $2.79', on: e => e.type === 'price_check' && e.plu === '2' && Math.abs((findPlu('2') || {}).price - 2.79) < 0.001 }
    ]
  }
};
// Each check becomes the last "lesson" of its module, so the course map, progress and the trainer views see it.
Object.keys(MODULE_CHECKS).forEach(mid => {
  const m = COURSE.find(x => x.id === mid), c = MODULE_CHECKS[mid]; if (!m || !m.lessons) return;
  m.lessons.push({
    id: c.id, title: c.title, minutes: c.minutes, kind: 'check', module: mid, fade: c.fade || 1, keys: c.keys, views: c.views || ['lpos'],
    ticket: c.ticket, why: 'The module check: a short quiz, then a practical with no hints and the trainer aids off. Pass both to finish the module.',
    setup: c.setup, solo: { goal: c.ticket.text, setup: c.setup, steps: c.steps },
    debrief: { did: [`Passed the ${mid.slice(1) === '5a' ? 'Module 5a' : 'Module ' + mid.slice(1)} quiz and did the practical with no hints.`], matters: 'No-hint checks are the proof of competence in this course: there is no real-equipment sign-off.' }
  });
});
