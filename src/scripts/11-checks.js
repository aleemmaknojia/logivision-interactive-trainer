// ================== QUESTION BANK + MODULE CHECKS (plan §3.5, P3.4) ==================
// Question bank format (plan §3.5): { id, module, type, stem, options: [{ text, correct, why }], source }.
// Reviewed 18 Dec 2026 against the PG/DG (expert review).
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
    { text: 'The price of this entry only.', correct: true, why: 'Most stores set the key to change the current entry only; the item file is not touched (DG p.15).' },
    { text: 'The item price on every lane.', correct: false, why: 'Only if the store programmed the key to update the back office too.' },
    { text: 'The price in the L-BOSS Journal.', correct: false, why: 'The journal records what happened; it is not edited from the lane.' } ] },
  { id: 'q2.4', module: 'M2', type: 'mcq', stem: 'A lane was left in Training mode all morning. What happened to its sales?', source: 'Lesson 2.4', options: [
    { text: 'They rang and printed but were not saved to the sales files.', correct: true, why: 'Training mode is for practice: its sales are not counted. Always check the status line.' },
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
    { text: 'Events/Tasks → Deploy all changes.', correct: true, why: 'Promotions (batches) only go with Deploy all changes.' },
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
    { text: 'L-BOSS → View Log → Status (S).', correct: true, why: 'It lists the Local Outbox and the register Outbox.' },
    { text: 'L-BOSS → Journal.', correct: false, why: 'The Journal shows sales already collected.' },
    { text: 'The lane\'s receipt printer.', correct: false, why: 'The lane does not report the office link there.' } ] },
  { id: 'q5.3', module: 'M5a', type: 'case', stem: 'After a power cut, what do you check?', source: 'Ticket 5a.3', options: [
    { text: 'The network gear, and that L-POS was started on each lane.', correct: true, why: 'Either one stops changes and sales moving.' },
    { text: 'Only the printers.', correct: false, why: 'Printers do not stop changes reaching the lane.' },
    { text: 'Nothing: everything restarts by itself.', correct: false, why: 'Switches and programs often do not come back on their own.' } ] },
  { id: 'q5.4', module: 'M5a', type: 'case', stem: 'Reports stopped moving, the network is fine, and View Log → Urgent message (U) says the demo limit ($100.00) was reached. What do you do?', source: 'Tickets T2, 5a.4', options: [
    { text: 'Escalate it to a senior technician: it is a licensing question.', correct: true, why: 'The demo reset is for training installs only.' },
    { text: 'Run Report_Blank.sql to clear it.', correct: false, why: 'Never on a customer site (Module 7).' },
    { text: 'Restart the lane.', correct: false, why: 'The urgent message names the cause; restarting changes nothing.' } ] },
  { id: 'q5.5', module: 'M5a', type: 'case', stem: 'The store says "our sales are lost". What do you check before agreeing?', source: 'Ticket T1', options: [
    { text: 'View Log → Status: the sales are probably waiting in the register Outbox.', correct: true, why: 'Lanes keep selling offline and keep every sale.' },
    { text: 'Nothing; tell them to ring the sales again.', correct: false, why: 'That would count every sale twice once polling collects them.' },
    { text: 'The L-BOSS Journal only.', correct: false, why: 'The Journal shows what was collected, not what is waiting.' } ] },
  // ---- Question-bank pass (17 Dec 2026): more questions for the thin modules, drafted from the lessons ----
  // ---- Module 0: Orientation ----
  { id: 'q0.1', module: 'M0', type: 'mcq', stem: 'A store calls: "L-BOSS will not open; it shows an error and closes". Which kind of support work is it?', source: 'Lesson 0.1', options: [
    { text: 'Software: a program that is closed, stuck or showing an error.', correct: true, why: 'Products are items and prices; connectivity is a lane that cannot reach the office.' },
    { text: 'Products.', correct: false, why: 'Product work is adding items and changing prices.' },
    { text: 'Connectivity.', correct: false, why: 'Nothing here says the lane cannot reach the back office.' } ] },
  { id: 'q0.2', module: 'M0', type: 'mcq', stem: 'On every support call, what is the first thing worth asking?', source: 'Lesson 0.1', options: [
    { text: '"Is it on a lane or on the back office PC?"', correct: true, why: 'It tells you whether to look in L-POS or L-BOSS, and saves time on every call.' },
    { text: '"When was the last time you restarted everything?"', correct: false, why: 'Restarting first can hide the cause, and the problem often comes back.' },
    { text: '"Which version of Windows is it?"', correct: false, why: 'Useful later, but it does not tell you where the problem is.' } ] },

  // ---- Module 1: Register basics ----
  { id: 'q1.7', module: 'M1', type: 'mcq', stem: 'Bananas are "5 for $3.00" and the customer takes 2. What does the lane charge?', source: 'Lesson 1.3', options: [
    { text: '$1.20: 2 @/for 5 @/for, then 3.00 and the department.', correct: true, why: 'Split pricing divides the deal price: $3.00 ÷ 5 × 2.' },
    { text: '$3.00: the deal price is always charged in full.', correct: false, why: 'Split pricing charges only the part the customer takes.' },
    { text: '$6.00.', correct: false, why: 'That would be two full deals, ten bananas.' } ] },
  { id: 'q1.8', module: 'M1', type: 'mcq', stem: 'You typed 99 by mistake and have not pressed a key after it. What fixes it?', source: 'Lesson 1.4', options: [
    { text: '[Clear]: it empties what you typed.', correct: true, why: 'Nothing was rung yet, so there is no line to void.' },
    { text: '[Error Correc].', correct: false, why: 'That voids a line that is already rung.' },
    { text: '[Cancel Sale].', correct: false, why: 'That voids the whole sale.' } ] },
  { id: 'q1.9', module: 'M1', type: 'mcq', stem: 'A cashier rings bananas on the [Produce] key with a typed price. The manager then changes the bananas PLU price in L-BOSS. What does the next [Produce] sale charge?', source: 'Lesson 1.2', options: [
    { text: 'The price the cashier types: a department sale does not use the item file.', correct: true, why: 'Only scanned and keyed PLUs read the item file.' },
    { text: 'The new L-BOSS price.', correct: false, why: 'Department keys do not look up an item.' },
    { text: 'The lane refuses the department key.', correct: false, why: 'Department keys keep working; they just do not use the item file.' } ] },
  { id: 'q1.10', module: 'M1', type: 'mcq', stem: 'On a lane keyboard, which keys ring PLU 10?', source: 'Lesson 1.7 (PG §16.1)', options: [
    { text: 'Type 10, then Enter.', correct: true, why: 'Enter is the PLU key on the keyboard.' },
    { text: 'Type 10, then F1.', correct: false, why: 'F1 pays the balance in cash.' },
    { text: 'Type 10, then F8.', correct: false, why: 'F8 voids the last item.' } ] },

  // ---- Module 2: Exceptions and the drawer ----
  { id: 'q2.6', module: 'M2', type: 'mcq', stem: 'Two items are on the screen and you press [Hold & Recall]. What happens?', source: 'Lesson 2.1', options: [
    { text: 'The current sale is parked.', correct: true, why: 'With items on screen it holds; with the screen empty it recalls.' },
    { text: 'The last held sale comes back.', correct: false, why: 'Recall only happens when the screen is empty.' },
    { text: 'The two items are voided.', correct: false, why: 'Hold & Recall never voids anything.' } ] },
  { id: 'q2.7', module: 'M2', type: 'mcq', stem: 'A new cashier practises on a live lane in Training mode. What must happen before the next real customer?', source: 'Lesson 2.4', options: [
    { text: 'Turn Training mode off (Tender Menu → Training) and check the status line.', correct: true, why: 'Sales rung in Training mode are not saved to the sales files.' },
    { text: 'Nothing: the lane leaves Training mode after each sale.', correct: false, why: 'It stays on until someone turns it off.' },
    { text: 'Restart the lane.', correct: false, why: 'Not needed, and it wastes time; just turn the mode off.' } ] },
  { id: 'q2.8', module: 'M2', type: 'mcq', stem: 'The cashier is running out of coins and the office brings $50 in change. Which key records it?', source: 'Lesson 2.5', options: [
    { text: '[Loan]: type 50 first, then the key.', correct: true, why: 'A loan adds money to the drawer; a pickup takes it out.' },
    { text: '[Pickup].', correct: false, why: 'A pickup takes cash out of the drawer to the office.' },
    { text: '[No Sale], then put the coins in.', correct: false, why: 'The drawer total would be wrong at the end of the day.' } ] },
  { id: 'q2.9', module: 'M2', type: 'mcq', stem: 'A customer brings back an item and the cashier hands back the money from the till without ringing anything. What goes wrong?', source: 'Lesson 2.2', options: [
    { text: 'The drawer is short at the end of the day, with nothing to explain it.', correct: true, why: 'A rung refund is what lets the count and the reports agree.' },
    { text: 'Nothing, as long as the receipt is kept.', correct: false, why: 'The lane does not know about the money that left the drawer.' },
    { text: 'The item comes off the stock automatically.', correct: false, why: 'Nothing was rung, so nothing is recorded.' } ] },

  // ---- Module 5b: Communication ----
  { id: 'q5b.1', module: 'M5b', type: 'case', stem: 'Lane 1 rings the new price and Lane 2 still rings the old one. Where do you look first?', source: 'Ticket 5b.1', options: [
    { text: 'At what is different about Lane 2: its link and its files in View Log → Status.', correct: true, why: 'One lane right and one wrong means the change was sent.' },
    { text: 'At the item in L-BOSS: the price must be wrong there.', correct: false, why: 'Lane 1 rings the new price, so the item file is right.' },
    { text: 'Send the price again from L-BOSS.', correct: false, why: 'It only adds another copy to the Local Outbox until Lane 2 is reachable.' } ] },
  { id: 'q5b.2', module: 'M5b', type: 'case', stem: 'Both lanes are ringing fine, but no sales have reached the office since this morning. Where is the fault most likely?', source: 'Ticket 5b.2', options: [
    { text: 'On the office side: polling or L-BOSS.', correct: true, why: 'Every lane stuck at once points at the one thing they share.' },
    { text: 'On both lane PCs.', correct: false, why: 'Two lanes failing the same way at the same time is unlikely; restarting them loses time.' },
    { text: 'In the receipt printers.', correct: false, why: 'Printers do not move sales to the office.' } ] },
  { id: 'q5b.3', module: 'M5b', type: 'case', stem: 'Unprocessed is flashing. You reprocess, and one file comes back again because it has a bad line. What do you do?', source: 'Ticket 5b.3', options: [
    { text: 'Escalate it to whoever sends that file, so it is fixed at the source.', correct: true, why: 'Reprocess fixes timing problems, not a bad file.' },
    { text: 'Open the file and fix the line yourself.', correct: false, why: 'The file belongs to whoever sends it; the next file would bring the problem back.' },
    { text: 'Delete the file.', correct: false, why: 'Then the data is lost and nobody can see what went wrong.' } ] },
  { id: 'q5b.4', module: 'M5b', type: 'case', stem: 'In View Log, what should the Ck (check) difference be when every sale has posted?', source: 'Ticket 5b.4', options: [
    { text: 'Zero.', correct: true, why: 'Any other number means sales are waiting (S) or were missed (reprocess the day).' },
    { text: 'The day\'s total.', correct: false, why: 'Ck shows the difference between the lanes and the office, not a total.' },
    { text: 'Whatever it was yesterday.', correct: false, why: 'Each day is checked on its own.' } ] },

  // ---- Module 6: Configuration ----
  { id: 'q6.1', module: 'M6', type: 'mcq', stem: 'You tick a property in PosSetup. When do the lanes start working the new way?', source: 'Lesson 6.1', options: [
    { text: 'After you deploy it (Deploy all changes).', correct: true, why: 'Until then the lanes keep the old setting.' },
    { text: 'Straight away, on every lane.', correct: false, why: 'The change stays in PosSetup until it is sent.' },
    { text: 'At midnight.', correct: false, why: 'Nothing sends it by itself.' } ] },
  { id: 'q6.2', module: 'M6', type: 'mcq', stem: 'What does Apply Immediately do in PosSetup?', source: 'Lesson 6.1, ticket 6.4', options: [
    { text: 'Updates only the lane you are on.', correct: true, why: 'Use Deploy all changes for the whole store.' },
    { text: 'Updates every lane at once.', correct: false, why: 'That is Deploy all changes.' },
    { text: 'Saves the change without sending it.', correct: false, why: 'It does send it, but to one lane only.' } ] },
  { id: 'q6.3', module: 'M6', type: 'mcq', stem: 'With Compulsory tender on Cash, the cashier presses [Cash] with nothing typed. What happens?', source: 'Lesson 6.1', options: [
    { text: 'The lane refuses it: the amount handed over must be entered.', correct: true, why: 'A cash amount key such as [$5] enters the amount and the tender together.' },
    { text: 'It pays the exact balance.', correct: false, why: 'That is how it works with Compulsory tender off.' },
    { text: 'It opens the drawer with no sale.', correct: false, why: 'That is [No Sale].' } ] },
  { id: 'q6.4', module: 'M6', type: 'mcq', stem: '"It rings when I type the number, but not when I scan it." What do you check first?', source: 'Lesson 6.2', options: [
    { text: 'The Scanner Definition Table.', correct: true, why: 'The item is on file, so the scanner is sending something the lane does not expect.' },
    { text: 'The item\'s price in L-BOSS.', correct: false, why: 'Typing the number works, so the item and its price are fine.' },
    { text: 'Add a second item with the scanned number.', correct: false, why: 'It rings, but sales and prices are split across two items.' } ] },
  { id: 'q6.5', module: 'M6', type: 'mcq', stem: 'In the Scanner Definition Table, what do 1-Key (black) and 2-PLU (red) mean?', source: 'Lesson 6.2', options: [
    { text: '1-Key is thrown away; 2-PLU is the item number.', correct: true, why: 'Marking the prefix 1-Key strips it before the lane looks the item up.' },
    { text: '1-Key is the item number; 2-PLU is thrown away.', correct: false, why: 'It is the other way round.' },
    { text: 'Both are kept and joined.', correct: false, why: 'Then the prefix would still stop the lookup.' } ] },
  { id: 'q6.6', module: 'M6', type: 'mcq', stem: 'You raised Items → Modify to 6. How do you prove it works?', source: 'Lesson 6.3', options: [
    { text: 'Sign in as a lower level (for example 5, Manager) and try to change an item.', correct: true, why: 'A security change is only done when a user who should be blocked is blocked.' },
    { text: 'Change an item while signed in as Programmer.', correct: false, why: 'Level 7 passes every rule, so the test proves nothing.' },
    { text: 'Look at the setting again.', correct: false, why: 'That shows what you typed, not what a user can do.' } ] },
  { id: 'q6.7', module: 'M6', type: 'case', stem: 'A store says cash suddenly needs an amount and "we did not change anything". Before you turn Compulsory tender off, what do you do?', source: 'Ticket 6.4', options: [
    { text: 'Ask the manager whether someone wanted it on.', correct: true, why: 'Some stores use it on purpose; the Mailslot and View Log show what was deployed and when.' },
    { text: 'Turn it off with Apply Immediately on the lane that called.', correct: false, why: 'The other lane would still refuse cash with no amount.' },
    { text: 'Nothing: turn it off straight away.', correct: false, why: 'Someone may have changed it on purpose.' } ] },

  // ---- Module 7: Reports and maintenance ----
  { id: 'q7.1', module: 'M7', type: 'mcq', stem: 'A manager wants a default report changed a little. What do you do?', source: 'Lesson 7.1', options: [
    { text: 'Right-click → New and change the copy.', correct: true, why: 'Never edit a default report: the next update replaces it, or the store loses a report it relied on.' },
    { text: 'Edit the default report.', correct: false, why: 'That is the golden rule this lesson warns against.' },
    { text: 'Write the query again each time.', correct: false, why: 'It works, but the manager cannot run it.' } ] },
  { id: 'q7.2', module: 'M7', type: 'mcq', stem: 'Which L-BOSS table holds the item prices?', source: 'Lesson 7.1 (PG p.11)', options: [
    { text: 'PRICE_TAB.', correct: true, why: 'One row per price level (PG p.11). POS_TAB holds the register description and flags such as tax.' },
    { text: 'POS_TAB.', correct: false, why: 'It holds the register description and flags (tax, scale), not prices.' },
    { text: 'CLK_TAB.', correct: false, why: 'That is the cashiers.' } ] },
  { id: 'q7.3', module: 'M7', type: 'mcq', stem: 'Does Test Query in the Report & SQL editor change the store\'s data?', source: 'Lesson 7.1', options: [
    { text: 'No: it only reads the tables.', correct: true, why: 'A quick query answers "did it sell?" without changing anything.' },
    { text: 'Yes: it saves the query results into the table.', correct: false, why: 'Testing a query only reads.' },
    { text: 'Only on a demo install.', correct: false, why: 'It reads on every install.' } ] },
  { id: 'q7.4', module: 'M7', type: 'case', stem: 'A live store with a real licence shows a "$100" demo-limit message. What do you do?', source: 'Lesson 7.2', options: [
    { text: 'Escalate: it is a licence problem.', correct: true, why: 'The reset is for demo and training installs only.' },
    { text: 'Run Report_Blank.sql and deploy.', correct: false, why: 'At a live store that wipes its report history.' },
    { text: 'Ask the cashiers to ring the sales again.', correct: false, why: 'The sales were never lost, and they would count twice.' } ] },
  { id: 'q7.5', module: 'M7', type: 'mcq', stem: 'On a demo install, what comes after running Report_Blank.sql?', source: 'Lesson 7.2 (DG §6.1)', options: [
    { text: 'Deploy all changes, then let polling bring the waiting sales in.', correct: true, why: 'That is the full reset, and Ck then proves nothing is missing.' },
    { text: 'Nothing: the reset is finished.', correct: false, why: 'Without the deploy and polling the waiting sales do not post.' },
    { text: 'Restart every lane.', correct: false, why: 'Not part of the reset.' } ] },
  { id: 'q7.6', module: 'M7', type: 'mcq', stem: 'Before Re-Index, Pack or Restore in FileMaint, what must you do?', source: 'Lesson 7.3', options: [
    { text: 'Back up, then close L-BOSS.', correct: true, why: 'Maintenance needs the tables free, and the backup is your way back.' },
    { text: 'Nothing: FileMaint works while L-BOSS runs.', correct: false, why: 'Maintenance on open tables fails or damages them.' },
    { text: 'Close the lanes.', correct: false, why: 'The lanes do not hold the L-BOSS tables.' } ] },
  { id: 'q7.7', module: 'M7', type: 'mcq', stem: 'You finished a Pack in FileMaint. What must you do before you leave?', source: 'Lesson 7.3', options: [
    { text: 'Launch L-BOSS again so polling starts.', correct: true, why: 'A closed L-BOSS collects no sales: the next morning nothing has polled (ticket 5b.2).' },
    { text: 'Nothing: L-BOSS starts by itself.', correct: false, why: 'It stays closed until someone launches it.' },
    { text: 'Run Report_Blank.sql.', correct: false, why: 'That is the demo-limit reset, not part of maintenance.' } ] },
  // ---- Second question-bank pass (17 Dec 2026): Modules 3, 4 and 5a ----
  { id: 'q3.6', module: 'M3', type: 'mcq', stem: 'You changed a price and clicked Post Changes. Is the job done?', source: 'Lesson 3.1', options: [
    { text: 'No: send it (Satellite), then check the price on the lane.', correct: true, why: 'Posting saves the change in the office only.' },
    { text: 'Yes: Post Changes updates every lane.', correct: false, why: 'The lanes keep their own copy until the change is sent.' },
    { text: 'Yes, after the next polling cycle.', correct: false, why: 'Polling only delivers changes that were sent. A change that is only posted stays in the office.' } ] },
  { id: 'q3.7', module: 'M3', type: 'mcq', stem: 'You created a promotion (a price batch) and pressed Satellite. What happens on the lane?', source: 'Lesson 3.4 (DG §5.4)', options: [
    { text: 'Nothing yet: price batches reach the lanes only with Deploy all changes.', correct: true, why: 'Satellite sends posted items, cashiers and accounts, not promotions.' },
    { text: 'The promotion goes live straight away.', correct: false, why: 'That is the mistake this lesson warns about.' },
    { text: 'The promotion is deleted.', correct: false, why: 'It stays in L-BOSS, waiting to be deployed.' } ] },
  { id: 'q3.8', module: 'M3', type: 'mcq', stem: 'A new item scans as "not found" on the lane, but it is in L-BOSS. What do you check first?', source: 'Lesson 3.2', options: [
    { text: 'That it was sent to the lane.', correct: true, why: 'A new item lives only in the office until it is sent.' },
    { text: 'Add the item again in L-BOSS.', correct: false, why: 'It is already there; a second copy splits sales and prices.' },
    { text: 'The scanner table.', correct: false, why: 'Possible, but first prove the item reached the lane: type its PLU.' } ] },
  { id: 'q3.9', module: 'M3', type: 'case', stem: 'The lane rings $3.49 but the shelf says $2.99, and the office has $2.99. A cashier offers to use [Price Modify] on every sale. Is that a fix?', source: 'Ticket T3', options: [
    { text: 'No: it changes one sale at a time. Send the waiting change from L-BOSS.', correct: true, why: 'The office price is right; it just has not reached the lane.' },
    { text: 'Yes, until the end of the week.', correct: false, why: 'Every customer depends on the cashier remembering, and reports show price overrides.' },
    { text: 'Yes, if a manager approves it.', correct: false, why: 'Approval does not change the item on the lane.' } ] },
  { id: 'q4.5', module: 'M4', type: 'mcq', stem: 'The network is down at close. Can the cashier print their cashier report on the lane?', source: 'Lesson 4.1 (PG p.19)', options: [
    { text: 'Not until the lane can reach L-BOSS again. The sales are safe on the lane meanwhile.', correct: true, why: 'Lane reports need the L-BOSS server (PG p.19). The sales wait in the lane\'s Outbox and post to the right date.' },
    { text: 'Yes: it reads the lane\'s own journal.', correct: false, why: 'The guide says lane reports need the L-BOSS server.' },
    { text: 'Yes, after a restart.', correct: false, why: 'Restarting does not bring the server back. Fix the link first.' } ] },
  { id: 'q4.6', module: 'M4', type: 'mcq', stem: 'What do the LogiVision manuals call the cashier\'s end-of-shift report?', source: 'Lesson 4.1 (PG §16.1)', options: [
    { text: 'The cashier report.', correct: true, why: 'Using the store\'s own words makes calls faster.' },
    { text: 'The X read.', correct: false, why: 'Other POS systems use that name; the LogiVision manuals do not.' },
    { text: 'The Z tape.', correct: false, why: 'Not a LogiVision term.' } ] },
  { id: 'q4.7', module: 'M4', type: 'mcq', stem: 'The drawer has too much cash in the afternoon. What keeps the count right at close?', source: 'Lesson 4.2', options: [
    { text: 'A pick-up on the lane (amount, Tender Menu → Pickup → Cash → Pickup).', correct: true, why: 'The lane records the cash that left, so the declaration still balances.' },
    { text: 'Take the cash to the office and write it on a note.', correct: false, why: 'The lane would expect the cash to still be in the drawer.' },
    { text: 'A refund for the amount.', correct: false, why: 'A refund is a customer return, not cash leaving for the office.' } ] },
  { id: 'q4.8', module: 'M4', type: 'mcq', stem: 'Where does the office read the day\'s sales, tax and payment types?', source: 'Lesson 4.3 (DG §5.2)', options: [
    { text: 'L-BOSS Reports (Report & SQL Editor).', correct: true, why: 'It reports what polling has collected from the lanes.' },
    { text: 'The receipt printer on Lane 1.', correct: false, why: 'That is one lane, not the store.' },
    { text: 'PosSetup.', correct: false, why: 'PosSetup holds lane settings, not sales.' } ] },
  { id: 'q5.6', module: 'M5a', type: 'case', stem: 'At close L-BOSS says the drawer should hold $212.40, but the cashier counted $350.40. What do you check before calling it a shortage or overage?', source: 'Ticket 5a.1', options: [
    { text: 'When L-BOSS last collected the lane\'s totals; poll first, then compare.', correct: true, why: 'A difference against old figures is not a real difference.' },
    { text: 'Nothing: post the declaration as it is.', correct: false, why: 'L-BOSS may be comparing against this morning\'s totals.' },
    { text: 'Ask the cashier to count again.', correct: false, why: 'The count may be right; the office figures may be stale.' } ] },
  { id: 'q5.7', module: 'M5a', type: 'case', stem: 'A price change and a new cashier both fail to reach Lane 1. On site you have no status lights. Where do you look?', source: 'Ticket 5a.5', options: [
    { text: 'View Log → Status in L-BOSS: it shows what is waiting and where.', correct: true, why: 'That is how you diagnose on a real call.' },
    { text: 'Restart L-BOSS and the lane.', correct: false, why: 'Guessing first loses time and can hide the cause.' },
    { text: 'Enter both again in L-BOSS.', correct: false, why: 'The first ones are still waiting somewhere; find them.' } ] },
  { id: 'q5.8', module: 'M5a', type: 'case', stem: 'You fixed the network after a power cut, and the lane can reach the office. The price is still old. What else do you check?', source: 'Ticket 5a.3', options: [
    { text: 'That L-POS is running on the lane: a closed program does not read its Inbox.', correct: true, why: 'Two things often fail at once after a power cut.' },
    { text: 'Nothing: wait for the next day.', correct: false, why: 'The change is on the lane, waiting to be read.' },
    { text: 'Change the price again in L-BOSS.', correct: false, why: 'It would only add another copy behind the first.' } ] },
  { id: 'q5.9', module: 'M5a', type: 'case', stem: 'A new item file imported cleanly: L-BOSS shows the item and there is no Urgent message. The lane says "not found". What do you do?', source: 'Ticket 5a.6', options: [
    { text: 'Deploy all changes, then ring the item on the lane to prove it.', correct: true, why: 'An import puts items in L-BOSS only. They wait for Deploy all changes like any change typed by hand.' },
    { text: 'Ask for the file to be sent again.', correct: false, why: 'The import worked. Sending it again only imports the same item again.' },
    { text: 'Add the item again in L-BOSS.', correct: false, why: 'It is already there, waiting to be sent.' } ] },
  { id: 'q5.10', module: 'M5a', type: 'case', stem: 'A price file is in Unprocessed. You reprocessed it once and it came straight back with the same Urgent message. What now?', source: 'Tickets 5a.7, 5a.8', options: [
    { text: 'Log the Urgent message in the ticket, escalate the file to whoever made it, then delete the message. Leave the file in Unprocessed.', correct: true, why: 'Reprocess fixes timing problems, like a file in use. A file that fails again needs fixing by its owner.' },
    { text: 'Keep pressing Reprocess until it works.', correct: false, why: 'A bad line never gets better on its own.' },
    { text: 'Open the file and fix the price yourself.', correct: false, why: 'Guessing a price changes what the store charges. The file belongs to head office or the supplier.' } ] }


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
      { text: 'Get the drawer totals to L-BOSS', on: e => e.type === 'drawer_collected' },
      { text: 'Print the cashier report on the lane (it needs the link to L-BOSS)', on: e => e.type === 'lane_report' && e.kind === 'cashier' && e.ok },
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
