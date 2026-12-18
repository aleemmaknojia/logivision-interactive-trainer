// ================== COURSE CONTENT: MODULES AND LESSONS ==================
// Lesson shape (see 12-lessons.js):
//   { id, title, minutes, kind: 'sim' | 'read' | 'tour', optional, views: ['lpos', 'lboss'], keys: [...], lbossReadOnly,
//     why, setup(), steps: [step], solo: { goal, setup(), steps: [step] }, debrief: { did: [], matters, mistake } }
// Step shape:
//   { text, target: 'key:Label' | CSS selector, on: e => bool (event) | done: () => bool (store state),
//     allow: [extra key labels that are not mistakes], hint, tick, show: ['key:Label' | selector, ...] }
// "Common mistake" lines: reviewed 18 Dec 2026 against the PG/DG (expert review).

const M1_KEYS = ['0','1','2','3','4','5','6','7','8','9','.','00','Clear','Cshr ID #','PLU','@/for','Error Correc','Sub Total','Tender Menu','Up','Down','Item List','Price Check','Lock Keybd','Produce','Grocery',
  'Cash','$5','$10','$20','$50','MC Visa','Debit','Cancel Sale','Dept Menu'];
const M2_KEYS = [...M1_KEYS, 'Hold & Recall', 'Refund', 'Price Modify', 'Training', 'Pickup', 'Loan', 'Rcpt Copy', 'No Sale', 'Error Correc'];
const M4_KEYS = [...M2_KEYS, 'Option Menu', 'Price Check', 'Cash', 'MC Visa'];
const isKey = (e, label) => e.type === 'key' && e.label === label;
const lineOf = (e, test) => e.type === 'line_added' && test(e.line, e);

const COURSE = [
  {
    id: 'M0', num: 0, title: 'Orientation', blurb: 'What a POS support tech does, how the trainer works, and how store data moves.',
    lessons: [
      {
        id: '0.1', title: 'What a POS support tech does', minutes: 4, kind: 'read',
        why: 'You will support stores that run LogiVision. Knowing who uses each part helps you ask the right questions.',
        pages: [
          `<p>A store running LogiVision has two kinds of computer:</p><ul><li><strong>Lanes</strong> (registers) run <strong>L-POS</strong>. Cashiers sell with it.</li><li>The <strong>back office</strong> PC runs <strong>L-BOSS</strong>. Managers change items and prices, and read reports there.</li></ul><p><strong>PosSetup</strong> is the settings program for the lanes: keys, tenders, scanner rules.</p>`,
          `<p>As a practicum student you will mostly help with three kinds of work:</p><ul><li><strong>Products:</strong> adding items, changing prices, making sure the lanes get the change.</li><li><strong>Connectivity:</strong> a lane that cannot reach the back office.</li><li><strong>Software:</strong> a program that is closed, stuck or showing an error.</li></ul><p>This course starts at the register, because every support call starts with "what did the cashier see?".</p>`
        ],
        quiz: [
          { q: 'A manager wants to change the price of milk. Which program do they use?', options: [
            { t: 'L-POS on a lane', why: 'Lanes sell. Prices are changed in the back office.' },
            { t: 'L-BOSS in the back office', ok: true, why: 'Right. L-BOSS holds the item file; the change is then sent to the lanes.' },
            { t: 'PosSetup', why: 'PosSetup sets up keys, tenders and devices, not item prices.' } ] },
          { q: 'Which of these is a connectivity problem?', options: [
            { t: 'Lane 2 cannot reach the back office', ok: true, why: 'Right. The lane and the office cannot talk over the network.' },
            { t: 'A cashier forgot their number', why: 'That is a user question, not a network one.' },
            { t: 'The price of an item is wrong', why: 'That is a product (item file) problem.' } ] }
        ],
        debrief: { did: ['Named the two kinds of store computer: lanes (L-POS) and back office (L-BOSS).', 'Named the three kinds of support work: products, connectivity, software.'],
          matters: 'Asking "lane or back office?" first saves time on every call.', mistake: 'Looking for a price problem on the lane when the item file in L-BOSS is wrong.' }
      },
      {
        id: '0.2', title: 'Find your way around the trainer', minutes: 2, kind: 'tour',
        why: 'Three things to know: where your next step is, where the store is, and where to get help.',
        debrief: { did: ['Saw the Continue card, the store screens and Trainer tools / Settings.'], matters: 'You can always come back with Home → Continue.', mistake: 'Using Trainer tools by accident: they create problems on purpose.' }
      },
      {
        id: '0.3', title: 'Store data in plain words', minutes: 5, kind: 'read', views: ['home'],
        why: 'Most support calls are about data that has not moved yet. This is the picture to keep in your head.',
        pages: [
          `<p>Each lane keeps <strong>its own copy</strong> of the items, prices and cashiers. That is why a lane keeps selling when the back office is down.</p><p>Look at the card on the right: <em>How the store fits together</em>.</p>`,
          `<p><strong>Changes go out.</strong> When a manager changes a price in L-BOSS, the lane does not see it until the change is <strong>sent</strong> (Satellite or Deploy all changes). The file waits in the lane's <code>Inbox</code>.</p><p><strong>Sales come back.</strong> Each finished sale is written to the lane's <code>Outbox</code>. L-BOSS collects it (polling) and it appears in the Journal and reports.</p>`
        ],
        quiz: [
          { q: 'The back office PC is turned off. Can Lane 1 still sell?', options: [
            { t: 'Yes, it sells from its own copy of the items', ok: true, why: 'Right. Sales wait in the lane Outbox until the office collects them.' },
            { t: 'No, every sale needs the back office', why: 'Lanes keep their own copy, so they keep selling.' } ] },
          { q: 'A price was changed in L-BOSS but the lane still rings the old price. Most likely?', options: [
            { t: 'The change was not sent to the lane', ok: true, why: 'Right. Changes only reach the lane when they are sent (Satellite / Deploy all changes).' },
            { t: 'The lane is broken', why: 'Check the simple thing first: was the change sent?' },
            { t: 'The cashier typed the wrong price', why: 'The lane uses its item file. The question is whether the new price reached it.' } ] },
          { q: 'Where does a finished sale wait before L-BOSS collects it?', options: [
            { t: "In the lane's Outbox", ok: true, why: 'Right. Polling moves it from the Outbox to L-BOSS.' },
            { t: "In the lane's Inbox", why: 'The Inbox is for changes coming in from the office.' },
            { t: 'Nowhere, it goes straight to the office', why: 'It is written to the Outbox first, so nothing is lost when the network is down.' } ] }
        ],
        debrief: { did: ['Explained why lanes keep selling when the office is down.', 'Explained Inbox (changes in) and Outbox (sales out).'],
          matters: '"Changed but not sent" and "sold but not collected" are behind many real tickets.', mistake: 'Telling the store a change is done because it was saved in L-BOSS, before checking it on the lane.' }
      }
    ]
  },
  {
    id: 'M1', num: 1, title: 'Register basics', blurb: 'Sign on, ring items, quantities, fixing mistakes and taking payment on L-POS.',
    lessons: [
      {
        id: '1.1', title: 'Sign on, lock and sign off', minutes: 6, kind: 'sim', views: ['lpos'], keys: M1_KEYS,
        why: 'Every sale is recorded under the cashier who signed on. Lanes left signed on are a common store complaint.',
        setup: () => presetStore({ signedIn: false }),
        steps: [
          { text: 'Type your cashier number: <kbd>6</kbd>.', target: 'key:6', done: () => pos.buffer === '6' || !!pos.cashier, hint: 'Use the grey number keys at the bottom right, or your keyboard.', tick: 'The number shows in the entry line. L-POS works "number first, then key".' },
          { text: 'Press <kbd>Cshr ID #</kbd> to sign on.', target: 'key:Cshr ID #', on: e => e.type === 'signin', hint: '[Cshr ID #] is in the bottom key block, top row.', tick: 'Signed on. The top bar now shows the cashier.' },
          { text: 'You need to step away. Press <kbd>Lock Keybd</kbd>.', target: 'key:Lock Keybd', on: e => e.type === 'lock', hint: '[Lock Keybd] is a red key in the top block.', tick: 'Locked. Nobody can ring on your number now.' },
          { text: 'Back again: type <kbd>6</kbd>, then press <kbd>Cshr ID #</kbd> to unlock.', target: 'key:Cshr ID #', on: e => e.type === 'unlock', show: ['key:6', 'key:Cshr ID #'], hint: 'Only the cashier who locked the lane can unlock it.', tick: 'Unlocked.' },
          { text: 'End of shift: with nothing typed, press <kbd>Cshr ID #</kbd> to sign off.', target: 'key:Cshr ID #', on: e => e.type === 'signout', hint: 'Press [Clear] first if a number is showing, then [Cshr ID #].', tick: 'Signed off.' }
        ],
        solo: { goal: 'Sign on as cashier 6, lock the lane, unlock it, then sign off.', setup: () => presetStore({ signedIn: false }),
          steps: [ { text: 'Sign on as cashier 6', on: e => e.type === 'signin' }, { text: 'Lock the lane', on: e => e.type === 'lock' }, { text: 'Unlock it', on: e => e.type === 'unlock' }, { text: 'Sign off', on: e => e.type === 'signout' } ] },
        debrief: { did: ['Signed on with a cashier number.', 'Locked and unlocked the lane.', 'Signed off.'], matters: 'Sales, drawer counts and reports are all tied to the cashier number.', mistake: 'Walking away from a lane without locking it.' }
      },
      {
        id: '1.2', title: 'Scan, key a PLU, or use a department', minutes: 8, kind: 'sim', views: ['lpos'], keys: M1_KEYS,
        why: 'There are three ways to ring an item. Knowing which one the cashier used is the first question when a price looks wrong.',
        setup: () => presetStore({ signedIn: true }),
        steps: [
          { text: 'Scan an item: click <strong>Oreo</strong> on the product shelf above the register (it acts like the scanner).', target: '.scan-chip', on: e => lineOf(e, l => l.plu === '1') && e.source === 'scan', hint: 'The product shelf is the row of buttons above the register.', tick: 'Scanned. The scanner sends the barcode; L-POS finds the item.' },
          { text: 'No barcode? Key the PLU: type <kbd>10</kbd>, then press <kbd>PLU</kbd>.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '10') && e.source !== 'scan', show: ['key:1', 'key:0', 'key:PLU'], hint: 'Number first, then the [PLU] key (green, bottom right).', tick: 'Rung by PLU number.' },
          { text: 'Ring by department: type <kbd>2.50</kbd>, then press <kbd>Produce</kbd>.', target: 'key:Produce', on: e => e.type === 'line_added' && e.kind === 'dept' && /PRODUCE/.test(e.line.desc), allow: ['Produce'], show: ['key:2', 'key:.', 'key:5', 'key:0', 'key:Produce'], hint: 'Type the price, then the department key. Department keys need an amount first.', tick: 'A department sale has a price but no item number.' },
          { text: 'A customer asks a price. Type <kbd>3</kbd>, then press <kbd>Price Check</kbd>.', target: 'key:Price Check', on: e => e.type === 'price_check' && e.plu === '3', show: ['key:3', 'key:Price Check'], hint: '[Price Check] is blue, bottom right. It shows the price without selling.', tick: 'The price shows in the item box. Nothing was added to the sale.' }
        ],
        solo: { goal: 'Scan the Film, key PLU 20, ring $1.25 in Grocery, and price-check PLU 11.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Scan the Film (10)', on: e => lineOf(e, l => l.plu === '10') && e.source === 'scan' }, { text: 'Key PLU 20', on: e => lineOf(e, l => l.plu === '20') && e.source !== 'scan' },
            { text: '$1.25 in Grocery', on: e => e.type === 'line_added' && e.kind === 'dept' && /GROCERY/.test(e.line.desc) && Math.abs(e.line.total - 1.25) < 0.001 }, { text: 'Price-check PLU 11', on: e => e.type === 'price_check' && e.plu === '11' } ] },
        debrief: { did: ['Rang an item by scanning, by PLU number and by department.', 'Checked a price without selling.'], matters: 'Scanned and keyed items use the item file; department sales do not. That changes where you look when a price is wrong.', mistake: 'Pressing the key before typing the number. L-POS is number first, then key.' }
      },
      {
        id: '1.3', title: 'Quantities and split pricing', minutes: 8, kind: 'sim', views: ['lpos'], keys: M1_KEYS,
        why: 'Customers buy more than one. "3 for $1.00" deals are common, and cashiers often ask how to ring only part of one.',
        setup: () => presetStore({ signedIn: true }),
        steps: [
          { text: 'Three packs of Oreos: type <kbd>3</kbd>, then press <kbd>@/for</kbd>.', target: 'key:@/for', on: e => e.type === 'qty_set' && e.qty === 3, show: ['key:3', 'key:@/for'], hint: '[@/for] is grey, next to [Clear].', tick: 'Quantity 3 is waiting for the item.' },
          { text: 'Now type <kbd>1</kbd> and press <kbd>PLU</kbd>.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '1' && l.qty === 3), show: ['key:1', 'key:PLU'], hint: 'The quantity applies to the next item you ring.', tick: 'One line, quantity 3.' },
          { text: 'Bananas are 3 for $1.00, but the customer takes 2. Type <kbd>2</kbd>, press <kbd>@/for</kbd>.', target: 'key:@/for', on: e => e.type === 'qty_set' && e.qty === 2, show: ['key:2', 'key:@/for'], tick: 'Quantity 2.' },
          { text: 'Type <kbd>3</kbd> and press <kbd>@/for</kbd> again: the deal is "for 3".', target: 'key:@/for', on: e => e.type === 'for_set' && e.forQty === 3, show: ['key:3', 'key:@/for'], tick: '"2 at 3 for…" is set.' },
          { text: 'Type the deal price <kbd>1.00</kbd>, then press <kbd>Produce</kbd>.', target: 'key:Produce', on: e => e.type === 'line_added' && e.kind === 'dept' && /2 @ 3/.test(e.line.desc), show: ['key:1', 'key:.', 'key:0', 'key:0', 'key:Produce'], hint: 'L-POS works out 2 ÷ 3 × $1.00 = $0.67.', tick: '2 of a 3-for-$1.00 deal rings $0.67.' }
        ],
        solo: { goal: 'Ring 4 × PLU 5 on one line. Then ring 2 items from a "5 for $3.00" deal in Grocery.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: '4 × PLU 5 on one line', on: e => lineOf(e, l => l.plu === '5' && l.qty === 4) }, { text: '2 of "5 for $3.00" in Grocery', on: e => e.type === 'line_added' && e.kind === 'dept' && /2 @ 5/.test(e.line.desc) && Math.abs(e.line.total - 1.2) < 0.001 } ] },
        debrief: { did: ['Rang a quantity on one line.', 'Rang part of a multi-buy deal (split pricing).'], matters: 'Split pricing explains many "the price is wrong" questions: the lane is dividing the deal price.', mistake: 'Ringing the same item three times instead of using a quantity.' }
      },
      {
        id: '1.4', title: 'Fixing mistakes', minutes: 7, kind: 'sim', views: ['lpos'], keys: M1_KEYS,
        why: 'Three keys fix three different mistakes. Mixing them up is the most common beginner error.',
        setup: () => presetStore({ signedIn: true, items: ['1', '10'] }),
        steps: [
          { text: 'You typed the wrong number. Type <kbd>99</kbd>…', target: 'key:9', done: () => pos.buffer === '99', show: ['key:9', 'key:9'], tick: '99 is in the entry line.' },
          { text: '…and press <kbd>Clear</kbd>. Clear only empties what you typed.', target: 'key:Clear', on: e => isKey(e, 'Clear'), hint: '[Clear] is red, bottom block, top left.', tick: 'The entry is empty. The sale is untouched.' },
          { text: 'The film was rung by mistake. It is the selected (highlighted) line. Press <kbd>Error Correc</kbd> to void it.', target: 'key:Error Correc', on: e => e.type === 'line_voided' && e.plu === '10', allow: ['Up', 'Down'], hint: 'Use [Up]/[Down] to select a line, then [Error Correc].', tick: 'The line is voided (struck through). The rest of the sale stays.' },
          { text: 'The customer leaves without paying. Press <kbd>Sub Total</kbd> to open the tender keys…', target: 'key:Sub Total', on: e => e.type === 'screen' && e.screen === 'tender', tick: 'The tender keys are showing.' },
          { text: '…and press <kbd>Cancel Sale</kbd> to void the whole sale.', target: 'key:Cancel Sale', on: e => e.type === 'sale_cancelled', tick: 'The whole sale is cancelled.' }
        ],
        solo: { goal: 'Ring PLU 1, 2 and 3. Void PLU 2 only, then cancel the whole sale.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Ring PLU 1, 2 and 3', done: () => ['1', '2', '3'].every(p => pos.receipt.some(r => r.plu === p)) }, { text: 'Void PLU 2', on: e => e.type === 'line_voided' && e.plu === '2' }, { text: 'Cancel the sale', on: e => e.type === 'sale_cancelled' } ] },
        debrief: { did: ['[Clear] emptied the entry.', '[Error Correc] voided one line.', '[Cancel Sale] voided the whole sale.'], matters: 'Voids show in the journal under the cashier. Managers ask about them.', mistake: 'Using [Cancel Sale] when only one item was wrong.' }
      },
      {
        id: '1.5', title: 'Sub Total and payment', minutes: 10, kind: 'sim', views: ['lpos'], keys: M1_KEYS,
        why: 'Taking payment correctly decides what ends up in the drawer and in the reports.',
        setup: () => presetStore({ signedIn: true, items: ['3', '1'] }),
        steps: [
          { text: 'Two items are rung. Press <kbd>Sub Total</kbd> to see what is owed and open the payment keys.', target: 'key:Sub Total', on: e => e.type === 'screen' && e.screen === 'tender', tick: 'The tender keys are showing. Look at Total and Balance.' },
          { text: 'The customer hands you a $10 bill. Press <kbd>$10</kbd>.', target: 'key:$10', on: e => e.type === 'sale_complete' && e.methods.includes('CASH'), hint: 'The $5/$10/$20/$50 keys tender that exact bill in cash.', tick: 'Sale complete. The receipt shows the change to give.' },
          { text: 'Close the receipt. Next customer: type <kbd>10</kbd>, press <kbd>PLU</kbd> to ring the film.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '10'), show: ['key:1', 'key:0', 'key:PLU'], tick: 'Film rung. Like every item here, it carries GST and PST.' },
          { text: 'Press <kbd>Sub Total</kbd>.', target: 'key:Sub Total', on: e => e.type === 'screen' && e.screen === 'tender' },
          { text: 'They pay with a $5 bill first: press <kbd>$5</kbd>. (Any other amount: type it on your keyboard, or before you press Sub Total, then press <kbd>Cash</kbd>. The payment screen has no number keys.)', target: 'key:$5', on: e => e.type === 'tender' && e.method === 'Cash' && e.amount === 5, show: ['key:$5'], tick: '$5 paid. A balance is still owed.' },
          { text: 'The rest goes on a card: press <kbd>MC Visa</kbd> with nothing typed. It pays the exact balance. Cards never give change.', target: 'key:MC Visa', on: e => e.type === 'sale_complete' && e.methods.includes('MC/VISA'), hint: 'Typing more than the balance on a card is refused: "No Change".', tick: 'Split tender done: cash + card.' }
        ],
        solo: { goal: 'Sale 1: PLU 20 and PLU 11, paid with a $20 bill. Sale 2: PLU 4, $2 in cash and the rest on debit.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'PLU 20 + 11 paid with $20', on: e => e.type === 'sale_complete' && e.plus.includes('20') && e.plus.includes('11') && e.methods.includes('CASH') },
            { text: 'PLU 4: $2 cash + debit', on: e => e.type === 'sale_complete' && e.plus.includes('4') && e.methods.includes('CASH') && e.methods.includes('DEBIT') } ] },
        debrief: { did: ['Took cash with change.', 'Took a split payment: cash, then card for the exact balance.'], matters: 'Drawer counts at the end of the day come from these tenders.', mistake: 'Giving cash change on a card payment.' }
      },
      {
        id: '1.6', title: 'Find your sale in the L-BOSS Journal', minutes: 6, kind: 'sim', views: ['lpos', 'lboss'], keys: M1_KEYS, lbossReadOnly: true,
        why: 'Every sale you ring travels to the back office. Seeing it there is the first step of most troubleshooting.',
        setup: () => presetStore({ signedIn: true, view: 'lpos' }),
        steps: [
          { text: 'On L-POS, ring PLU 15 (type <kbd>15</kbd>, press <kbd>PLU</kbd>).', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '15'), show: ['key:1', 'key:5', 'key:PLU'] },
          { text: 'Press <kbd>Sub Total</kbd>, then <kbd>Cash</kbd> to pay the exact amount.', target: 'key:Sub Total', on: e => e.type === 'sale_complete', allow: ['Cash'], show: ['key:Sub Total', 'key:Cash'], tick: 'Sale written to the lane Outbox. L-BOSS collects it within a second.' },
          { text: 'Close the receipt and switch to <strong>L-BOSS</strong> with its tab above the register.', target: '#lesson-screen-lboss', on: e => e.type === 'view' && e.name === 'lboss', tick: 'This is the back office. In this lesson you can look but not change.' },
          { text: 'Click <strong>View Journal (EJ)</strong> in the L-BOSS menu.', target: '[data-lboss="ej"]', on: e => e.type === 'lboss_screen' && e.sub === 'ej', tick: 'The Journal lists every collected sale, newest first.' },
          { text: 'Find your sale at the top. Check its invoice number and total match the receipt you saw. Then click <strong>I found it</strong>.', target: '#lesson-confirm', on: e => e.type === 'lesson_confirm', confirm: 'I found it' }
        ],
        solo: { goal: 'Ring PLU 2 and PLU 5, pay cash, then find that sale in the L-BOSS Journal.', setup: () => presetStore({ signedIn: true, view: 'lpos' }),
          steps: [ { text: 'Sell PLU 2 + PLU 5', on: e => e.type === 'sale_complete' && e.plus.includes('2') && e.plus.includes('5') }, { text: 'Open the Journal in L-BOSS', on: e => e.type === 'lboss_screen' && e.sub === 'ej' } ] },
        debrief: { did: ['Followed one sale from the lane to the back office Journal.'], matters: 'If a sale is not in the Journal, it is still on the lane (Outbox). You will use this in troubleshooting.', mistake: 'Assuming a sale is lost when it simply has not been collected yet.' }
      },
      {
        id: '1.7', title: 'Keyboard shortcuts', minutes: 6, kind: 'sim', keyboardOnly: true, optional: true, views: ['lpos'], keys: M1_KEYS,
        why: 'Many real lanes have a keyboard as well as a touch screen (PG §16.1).',
        setup: () => presetStore({ signedIn: false }),
        steps: [
          { text: 'On your keyboard: type <kbd>6</kbd>, then <kbd>Ctrl</kbd>+<kbd>F1</kbd> (Cashier).', on: e => e.type === 'signin', hint: 'Click an empty part of the page first so the keys reach the register.', tick: 'Signed on from the keyboard.' },
          { text: 'Type <kbd>10</kbd> and press <kbd>Enter</kbd> (Enter = PLU).', on: e => lineOf(e, l => l.plu === '10') && e.source !== 'scan' },
          { text: 'Type <kbd>2</kbd>, press <kbd>F10</kbd> (multiply), type <kbd>1</kbd>, press <kbd>Enter</kbd>.', on: e => lineOf(e, l => l.plu === '1' && l.qty === 2) },
          { text: 'Press <kbd>F8</kbd> to void the last item.', on: e => e.type === 'line_voided' && e.plu === '1' },
          { text: 'Press <kbd>F1</kbd> to pay the balance in cash.', on: e => e.type === 'sale_complete' && e.methods.includes('CASH') }
        ],
        solo: { goal: 'Using only the keyboard: ring 3 × PLU 5, void it, ring PLU 4 and pay cash.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: '3 × PLU 5', on: e => lineOf(e, l => l.plu === '5' && l.qty === 3) }, { text: 'Void it (F8)', on: e => e.type === 'line_voided' && e.plu === '5' }, { text: 'PLU 4 paid cash (F1)', on: e => e.type === 'sale_complete' && e.plus.includes('4') } ] },
        debrief: { did: ['Signed on, rang, multiplied, voided and paid from the keyboard.'], matters: 'Keyboard and touch do the same things; cashiers mix them.', mistake: 'Typing while a dialog is open: close it first.' }
      }
    ]
  },
  // Later modules: lessons arrive in Phases 2–4. Until then the course map links the matching practice challenges.
  {
    id: 'M2', num: 2, title: 'Exceptions and the drawer', blurb: 'Hold & Recall, refunds, Price Modify, Training mode, pickups and loans, and your first two tickets.', missions: ['m2', 'm11'],
    lessons: [
      {
        id: '2.1', title: 'Hold & Recall', minutes: 5, kind: 'sim', views: ['lpos'], keys: M2_KEYS,
        why: 'A customer forgot something: park their sale, serve the next person, then bring the first sale back (DG §2.2).',
        setup: () => presetStore({ signedIn: true, items: ['1', '4'] }),
        steps: [
          { text: 'The customer ran back for milk. Press <strong>[Hold & Recall]</strong> to park this sale.', target: 'key:Hold & Recall', on: e => e.type === 'sale_held', tick: 'Sale parked. The lane prints a hold slip and the screen is empty.' },
          { text: 'Serve the next customer: ring PLU <strong>5</strong>.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '5'), show: ['key:5', 'key:PLU'] },
          { text: 'Pay it: <strong>[Sub Total]</strong>, then <strong>[Cash]</strong> for the exact amount.', target: 'key:Sub Total', allow: ['Cash', 'Tender Menu'], on: e => e.type === 'sale_complete', show: ['key:Sub Total', 'key:Cash'], hint: 'Sub Total opens the payment keys; Cash with nothing typed pays the exact balance.' },
          { text: 'The first customer is back. Press <strong>[Hold & Recall]</strong> with the screen empty to bring their sale back.', target: 'key:Hold & Recall', on: e => e.type === 'sale_recalled', tick: 'Recalled: the Oreos and dressing are back on the screen.' }
        ],
        solo: { goal: 'Ring PLU 10, hold it, ring and pay PLU 2 for another customer, then recall the held sale and pay it.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Hold a sale with PLU 10', on: e => e.type === 'sale_held' }, { text: 'Pay another sale', on: e => e.type === 'sale_complete' }, { text: 'Recall the held sale', on: e => e.type === 'sale_recalled' }, { text: 'Pay the recalled sale', on: e => e.type === 'sale_complete' && e.plus.includes('10') } ] },
        debrief: { did: ['Parked a sale, served another customer, and brought the first sale back.'], matters: 'Lines move faster when one slow customer does not block everyone behind them.', mistake: 'Pressing Hold & Recall with items on screen when you meant to recall: that parks the current sale instead.' }
      },
      {
        id: '2.2', title: 'Refund an item', minutes: 4, kind: 'sim', views: ['lpos'], keys: M2_KEYS,
        why: 'Returns are rung as a refund line, then the money goes back to the customer.',
        setup: () => presetStore({ signedIn: true }),
        steps: [
          { text: 'Press <strong>[Refund]</strong>. The prompt changes to REFUND MODE.', target: 'key:Refund', on: e => e.type === 'mode' && e.mode === 'refund' },
          { text: 'Ring the returned item: PLU <strong>4</strong>. It shows as a minus line.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '4' && l.total < 0), show: ['key:4', 'key:PLU'] },
          { text: 'Give the money back: <strong>[Sub Total]</strong>, then <strong>[Cash]</strong>.', target: 'key:Sub Total', allow: ['Cash', 'Tender Menu'], on: e => e.type === 'sale_complete' && e.total < 0, show: ['key:Sub Total', 'key:Cash'] }
        ],
        solo: { goal: 'Refund PLU 5 in cash.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Refund line for PLU 5', on: e => lineOf(e, l => l.plu === '5' && l.total < 0) }, { text: 'Paid out in cash', on: e => e.type === 'sale_complete' && e.total < 0 } ] },
        debrief: { did: ['Rang a refund line and paid the customer back.'], matters: 'Refunds count against the drawer at end of day, so they must be rung, not paid from the till by hand.', mistake: 'Pressing [Refund] after ringing the item: Refund comes first, then the item.' }
      },
      {
        id: '2.3', title: 'Price Modify', minutes: 5, kind: 'sim', views: ['lpos'], keys: M2_KEYS,
        why: 'The shelf tag is lower than the lane price. [Price Modify] changes the price of this entry only (the usual setting, DG §2.2).',
        setup: () => { state.priceModifyUpdatesBackOffice = false; presetStore({ signedIn: true }); lessonResetItems({ plus: ['1', '5'] }); saveState(); },
        steps: [
          { text: 'Press <strong>[Price Modify]</strong>.', target: 'key:Price Modify', on: e => e.type === 'mode' && e.mode === 'price_modify_scan' },
          { text: 'Enter the item: PLU <strong>1</strong> (Oreo, $2.99), then <strong>[PLU]</strong>.', target: 'key:PLU', on: e => e.type === 'mode' && e.mode === 'price_modify_new', show: ['key:1', 'key:PLU'] },
          { text: 'Type the shelf price <strong>2.49</strong> and press <strong>[PLU]</strong>. (Press [Clear] first if the old price is showing.)', target: 'key:PLU', on: e => e.type === 'price_modify' && Math.abs(e.price - 2.49) < 0.001, show: ['key:Clear', 'key:2', 'key:.', 'key:4', 'key:9', 'key:PLU'] },
          { text: 'Check: ring PLU <strong>1</strong> again normally. It is still $2.99: only the one entry changed.', target: 'key:PLU', on: e => lineOf(e, l => l.plu === '1' && Math.abs(l.unitPrice - 2.99) < 0.001), show: ['key:1', 'key:PLU'], tick: 'The master price did not change, so the office and other lanes are untouched.' }
        ],
        solo: { goal: 'Sell PLU 5 for $1.00 with Price Modify, then pay cash.', setup: () => { state.priceModifyUpdatesBackOffice = false; presetStore({ signedIn: true }); lessonResetItems({ plus: ['1', '5'] }); saveState(); },
          steps: [ { text: 'PLU 5 at $1.00', on: e => e.type === 'price_modify' && e.plu === '5' && Math.abs(e.price - 1) < 0.001 }, { text: 'Paid', on: e => e.type === 'sale_complete' } ] },
        debrief: { did: ['Changed the price of one entry without touching the item file.'], matters: 'Some stores program [Price Modify] to update the back office too, which sends the new price to every lane. The default keyboard has a separate key for that: Price change to back (PG p.139).', mistake: 'Forgetting the old price is pre-filled: press [Clear], then type the new price.' }
      },
      {
        id: '2.4', title: 'Training mode', minutes: 4, kind: 'sim', views: ['lpos', 'lboss'], keys: M2_KEYS,
        why: 'L-POS has its own Training mode: sales ring and print but are not saved to the sales files (PG §16.1). Use it to train a new cashier on a live lane.',
        setup: () => presetStore({ signedIn: true }),
        steps: [
          { text: 'Open <strong>[Tender Menu]</strong> and press <strong>[Training]</strong>. (On a real keyboard: <kbd>Ctrl</kbd>+<kbd>T</kbd>; this browser keeps that key for a new tab.)', target: 'key:Training', allow: ['Tender Menu'], on: e => e.type === 'training_mode' && e.on, show: ['key:Tender Menu', 'key:Training'], tick: 'TRAINING shows in the status line.' },
          { text: 'Go back with <strong>[Dept Menu]</strong> and ring PLU <strong>10</strong>, then pay with <strong>[Sub Total]</strong>, <strong>[Cash]</strong>.', target: 'key:Dept Menu', allow: ['PLU', 'Sub Total', 'Cash', 'Tender Menu'], on: e => e.type === 'sale_complete' && e.training, show: ['key:Dept Menu', 'key:1', 'key:0', 'key:PLU', 'key:Sub Total', 'key:Cash'] },
          { text: 'Turn Training mode off: <strong>[Tender Menu]</strong> → <strong>[Training]</strong>.', target: 'key:Training', allow: ['Tender Menu'], on: e => e.type === 'training_mode' && !e.on, show: ['key:Tender Menu', 'key:Training'] },
          { text: 'Check the office: open <strong>L-BOSS</strong> → <strong>EJ</strong>. The training sale is not there. Then press the button below.', target: '#lesson-screen-lboss', show: ['#lesson-screen-lboss', '[data-lboss="ej"]', '#lesson-confirm'], confirm: 'I checked: it is not in the journal', on: e => e.type === 'lesson_confirm' }
        ],
        solo: { goal: 'In Training mode, ring and pay PLU 2, then turn Training mode off.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Training mode on', on: e => e.type === 'training_mode' && e.on }, { text: 'A training sale', on: e => e.type === 'sale_complete' && e.training }, { text: 'Training mode off', on: e => e.type === 'training_mode' && !e.on } ] },
        debrief: { did: ['Rang a practice sale that the store does not count.'], matters: 'Leaving a lane in Training mode means real sales are not recorded: always check the status line.', mistake: 'Forgetting to switch Training mode off before the next real customer.' }
      },
      {
        id: '2.5', title: 'Pickup and Loan', minutes: 6, kind: 'sim', views: ['lpos'], keys: M2_KEYS,
        why: 'A pickup takes extra cash out of the drawer to the office; a loan adds change to it. Amount first, then the key (DG §2.2).',
        setup: () => presetStore({ signedIn: true }),
        steps: [
          { text: 'Type the amount <strong>100</strong> on the number keys.', target: 'key:1', done: () => pos.buffer === '100', show: ['key:1', 'key:0', 'key:0'], hint: 'Amount first: type 1, 0, 0.' },
          { text: 'Open <strong>[Tender Menu]</strong> and press <strong>[Pickup]</strong>.', target: 'key:Pickup', allow: ['Tender Menu'], done: () => pos.drawerMode === 'pickup', show: ['key:Tender Menu', 'key:Pickup'] },
          { text: 'Say what is being taken: press <strong>[Cash]</strong>.', target: 'key:Cash', done: () => pos.drawerOpPosted },
          { text: 'Press <strong>[Pickup]</strong> again to finish.', target: 'key:Pickup', on: e => e.type === 'drawer_op' && e.kind === 'pickup', tick: 'Pickup slip printed: $100.00 cash out of the drawer.' }
        ],
        solo: { goal: 'Do a $50 cash Loan into the drawer.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'Loan of $50 cash finished', on: e => e.type === 'drawer_op' && e.kind === 'loan' } ] },
        debrief: { did: ['Took cash out of the drawer with a pickup and put the amount on record.'], matters: 'Pickups and loans keep the drawer total right for the end-of-day count.', mistake: 'Pressing the key before typing the amount: L-POS is amount first, then key.' }
      },
      {
        id: 'T1', title: 'Office sees no sales from Lane 1', minutes: 8, kind: 'ticket', views: ['lboss', 'lpos'],
        ticket: { from: 'Store manager, by phone', priority: 'High', text: 'Our lane is ringing sales all morning, but the office shows nothing from Lane 1.' },
        why: 'Your first support ticket. Find where the sales are, fix the cause, and check the office has them.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); seedLaneSales(3, true); state.networkDown = true; currentViewLogTab = 'M'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get Lane 1 sales into the office.', steps: [
          { text: 'Find where the sales are waiting (L-BOSS View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → the <strong>Status</strong> (S) icon lists the register Outbox.' },
          { text: 'Fix the link to Lane 1', done: () => !state.networkDown, hint: 'On a real site you check the network cable or switch. Here: the ⚙ Trainer button → Network → Restore.' },
          { text: 'Get the waiting sales collected', done: () => !state.networkDown && state.posOutbox.length === 0, hint: 'Polling collects them on its next cycle. In L-BOSS you can also press <strong>Communicate Now</strong>.' },
          { text: 'Prove it: View Log → Check (Ck) shows no difference', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck' && state.posOutbox.length === 0, hint: 'View Log → <strong>Check</strong> (Ck): the $ Difference column should be $0.00.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The network to Lane 1 was down, so its sales stayed in the register Outbox.', ok: true, why: 'Right. The lane kept selling offline and saved each sale in its Outbox until L-BOSS could reach it.' },
          { t: 'The sales were lost when the network went down.', ok: false, why: 'No: the lane keeps every sale in its Outbox. Nothing is lost while it is offline.' },
          { t: 'Someone forgot to press Deploy all changes.', ok: false, why: 'Deploy sends changes from the office to the lane. Sales travel the other way, by polling.' } ] } ],
        debrief: { did: ['Found the sales waiting in the register Outbox, restored the link, and checked Ck.'], matters: 'Lanes keep selling when the network is down. Your job is to find the cause and confirm the sales arrive.', mistake: 'Telling the store the sales are lost before checking View Log → Status.', real: 'Check the cable, switch and that the lane PC is on the network (ping it). Polling then collects the Outbox by itself.' }
      },
      {
        id: 'T2', title: 'Sales missing from reports', minutes: 6, kind: 'ticket', views: ['lboss', 'tools', 'lpos'],
        ticket: { from: 'Store owner, by email', priority: 'Normal', text: 'Sales ring fine, but nothing new appears in the Journal or the reports.' },
        why: 'Some problems are not yours to fix. Recognise this one and pass it to the right person.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.demoMode = true; state.demoSalesTotal = 100.84; markFlag('demoLimitHit'); seedLaneSales(2, false); state.urgentMsgs.push('DEMO LIMIT: posting stopped at $100.00 (demo licence).'); currentViewLogTab = 'M'; saveState(); renderStoreBar(); },
        solo: { goal: 'Find out why sales are not reaching the reports.', steps: [
          { text: 'Read the urgent message (L-BOSS View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'L-BOSS → View Log → the red <strong>Urgent message</strong> (U) icon.' },
          { text: 'Check the licence in KeyRdr', on: e => e.type === 'tool_tab' && e.tab === 'keyrdr', hint: 'PosSetup &amp; Tools → <strong>KeyRdr</strong> shows whether a hardware key is present or the install is in demo mode.' },
          { text: 'Escalate to a senior technician', confirm: 'Escalate: demo licence limit reached', on: e => e.type === 'lesson_confirm', hint: 'A demo install on a live store is a licensing question, not something a support tech resets.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The software is running as a demo install and reached its $100 sales limit.', ok: true, why: 'Right. A demo install stops processing sales after $100 (DG §6.1). The store needs its licence key sorted out.' },
          { t: 'The network was down.', ok: false, why: 'View Log shows the lane reachable; the urgent message names the demo limit.' },
          { t: 'The Journal file is full and needs deleting.', ok: false, why: 'Never delete store files to fix a report. The urgent message names the cause.' } ] } ],
        debrief: { did: ['Read the urgent message, checked the licence, and escalated.'], matters: 'Knowing when to escalate saves time and avoids making things worse on a live store.', mistake: 'Running the demo reset on a customer site: it is for demo and training installs only (Module 7).', real: 'A senior technician checks the hardware key or licence with the store. The reset in Module 7 is for demo and training installs only.' }
      }
    ]
  },
  {
    id: 'M3', num: 3, title: 'Items and prices', blurb: 'Change items, cashiers and promotions in L-BOSS, send them to the lane, and check the lane got them. Tickets T3–T5.', missions: ['m3', 'm9'],
    lessons: [
      {
        id: '3.1', title: 'Change a price and send it', minutes: 6, kind: 'sim', views: ['lboss', 'lpos'], keys: M2_KEYS,
        why: 'Prices are changed in the back office, never on the lane. A change only reaches the lane when you send it (DG §5.1).',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['10'] }); saveState(); },
        steps: [
          { text: 'In L-BOSS <strong>Maintenance → PLU</strong>, click <strong>10 - KODAK FILM</strong> in the list.', target: `[onclick="loadPluEdit('10')"]`, on: e => e.type === 'plu_opened' && e.plu === '10', hint: 'The list is on the left of the PLU tab. Click the row that starts with 10.', tick: 'The item opens in the editor. The dashed Trainer box shows what Lane 001 has right now: $7.59.' },
          { text: 'Change <strong>Base Price</strong> to <strong>6.99</strong> and click <strong>Post Changes</strong>.', target: '#edit-plu-price', on: e => e.type === 'plu_posted' && e.plu === '10' && Math.abs(e.price - 6.99) < 0.001, show: ['fill:#edit-plu-price=6.99', '#lb-post'], hint: 'Select the price box, type 6.99, then click ↩ Post Changes under the form.', tick: 'Posted: saved in the office. The Trainer box still says $7.59: the lane has not got it yet.' },
          { text: 'Send it to the lane: click <strong>📡 Satellite (Send to Register)</strong>. It turned green because a change is ready.', target: '#lb-sat', on: e => e.type === 'deploy_applied' && e.plus.includes('10'), hint: 'The Satellite button is at the top right of the PLU screen.', tick: 'Sent and applied on Lane 001.' },
          { text: 'Check on the lane: switch to <strong>L-POS</strong>, type <kbd>10</kbd> and press <kbd>Price Check</kbd>. It should show $6.99.', target: '#lesson-screen-lpos', on: e => e.type === 'price_check' && e.plu === '10' && Math.abs((findPlu('10') || {}).price - 6.99) < 0.001, show: ['#lesson-screen-lpos', 'key:1', 'key:0', 'key:Price Check'], tick: 'The lane rings the new price. Change, post, send, check: that is the whole loop.' }
        ],
        solo: { goal: 'Change PLU 4 (salad dressing) to $3.29, send it to the lane, and prove the lane has it.', setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['4'] }); saveState(); },
          steps: [ { text: 'PLU 4 posted at $3.29', on: e => e.type === 'plu_posted' && e.plu === '4' && Math.abs(e.price - 3.29) < 0.001 },
            { text: 'Sent to the lane', on: e => e.type === 'deploy_applied' && e.plus.includes('4') },
            { text: 'Price Check on L-POS shows $3.29', on: e => e.type === 'price_check' && e.plu === '4' && Math.abs((findPlu('4') || {}).price - 3.29) < 0.001 } ] },
        debrief: { did: ['Changed a price in L-BOSS, posted it, sent it with Satellite, and checked it on the lane.'], matters: 'Most "wrong price" calls are a change that was posted but never sent. Always finish with a check on the lane.', mistake: 'Stopping after Post Changes: posting saves the change in the office only.' }
      },
      {
        id: '3.2', title: 'Add a new item', minutes: 6, kind: 'sim', views: ['lboss', 'lpos'], keys: M2_KEYS,
        why: 'New products are created in L-BOSS with a PLU or barcode, a description and a price, then sent to the lanes.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ removePlus: ['120'] }); saveState(); },
        steps: [
          { text: 'In L-BOSS <strong>Maintenance → PLU</strong>, click <strong>+ New PLU / Barcode</strong>.', target: '[onclick="openNewPluForm()"]', on: e => e.type === 'lboss_action' && e.action === 'openNewPluForm', tick: 'The new item form opens on the right.' },
          { text: 'Fill in PLU <strong>120</strong>, description <strong>SPEARMINT GUM</strong>, price <strong>1.25</strong>. Then click <strong>↩ Save &amp; Stage</strong>.', target: '#new-plu-id', on: e => e.type === 'plu_posted' && e.isNew && e.plu === '120', show: ['fill:#new-plu-id=120', 'fill:#new-plu-desc=SPEARMINT GUM', 'fill:#new-plu-price=1.25', '[onclick="saveNewPluRecord(false)"]'], hint: 'Replace the suggested PLU number with 120. The barcode can stay blank: it takes the PLU number.', tick: 'Saved in the office and waiting to be sent.' },
          { text: 'Send it: click <strong>📡 Satellite (Send to Register)</strong>.', target: '#lb-sat', on: e => e.type === 'deploy_applied' && e.plus.includes('120'), tick: 'Lane 001 now knows PLU 120.' },
          { text: 'Switch to <strong>L-POS</strong> and ring it: <kbd>120</kbd> then <kbd>PLU</kbd>.', target: '#lesson-screen-lpos', on: e => lineOf(e, l => l.plu === '120'), show: ['#lesson-screen-lpos', 'key:1', 'key:2', 'key:0', 'key:PLU'], tick: 'The new item rings at $1.25.' }
        ],
        solo: { goal: 'Create PLU 121, LIP BALM, $2.49, send it, and ring it on the lane.', setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ removePlus: ['121'] }); saveState(); },
          steps: [ { text: 'PLU 121 created', on: e => e.type === 'plu_posted' && e.isNew && e.plu === '121' }, { text: 'Sent to the lane', on: e => e.type === 'deploy_applied' && e.plus.includes('121') }, { text: 'Rung on L-POS', on: e => lineOf(e, l => l.plu === '121') } ] },
        debrief: { did: ['Created an item in L-BOSS and sent it to the lane.'], matters: 'If a new item scans as "not found" on the lane, check first that it was sent.', mistake: 'Creating the item and telling the store it is done before ringing it on a lane.' }
      },
      {
        id: '3.3', title: 'Add a cashier', minutes: 6, kind: 'sim', views: ['lboss', 'lpos'], keys: M2_KEYS,
        why: 'Cashiers (operators) are records in L-BOSS too. They travel to the lane the same way as items.',
        setup: () => { presetStore({ signedIn: false }); resetStoreQueues(); lessonResetItems({ removeOps: ['8'] }); saveState(); },
        steps: [
          { text: 'In L-BOSS <strong>Maintenance</strong>, open the <strong>Register &gt; Operators</strong> tab.', target: '[data-maint="ops"]', on: e => e.type === 'maint_tab' && e.tab === 'ops', tick: 'The list shows the cashiers this store has.' },
          { text: 'Add cashier <strong>8</strong>, name <strong>JORDAN</strong>, no password, level <strong>2</strong>. Click <strong>+ Add Operator &amp; Post</strong>.', target: '#lb-op-add', on: e => e.type === 'plu_posted' && e.op === '8', show: ['fill:#new-op-id=8', 'fill:#new-op-name=JORDAN', 'fill:#new-op-lvl=2', '#lb-op-add'], hint: 'Fill the boxes under the table: Op # 8, Name JORDAN, leave Password empty, Level 2.', tick: 'Posted in the office.' },
          { text: 'Send it: click <strong>📡 Send to register</strong> on this tab.', target: '#lb-sat-ops', on: e => e.type === 'deploy_applied' && (e.ops || []).includes('8'), tick: 'Lane 001 now has cashier 8.' },
          { text: 'Switch to <strong>L-POS</strong> and sign on as the new cashier: <kbd>8</kbd> then <kbd>Cshr ID #</kbd>.', target: '#lesson-screen-lpos', on: e => e.type === 'signin' && e.id === '8', show: ['#lesson-screen-lpos', 'key:8', 'key:Cshr ID #'], tick: 'JORDAN is signed on.' }
        ],
        solo: { goal: 'Add cashier 9, SAM, level 2, send it, and sign SAM on at the lane.', setup: () => { presetStore({ signedIn: false }); resetStoreQueues(); lessonResetItems({ removeOps: ['9'] }); saveState(); },
          steps: [ { text: 'Cashier 9 posted', on: e => e.type === 'plu_posted' && e.op === '9' }, { text: 'Sent to the lane', on: e => e.type === 'deploy_applied' && (e.ops || []).includes('9') }, { text: 'SAM signed on at L-POS', on: e => e.type === 'signin' && e.id === '9' } ] },
        debrief: { did: ['Added a cashier in L-BOSS, sent it, and signed on with it at the lane.'], matters: 'A new cashier who gets "Unknown Operator" usually means the record was never sent. Ticket T4 is exactly that.', mistake: 'Telling the manager the cashier is ready before signing on with the new number at a lane.' }
      },
      {
        id: '3.4', title: 'Promotions and Deploy all changes', minutes: 7, kind: 'sim', views: ['lboss', 'lpos'], keys: M2_KEYS,
        why: 'Price batches (promotions) do not go with Satellite. They reach the lanes only with Events/Tasks → Deploy all changes (DG §5.4).',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['1'], batches: true }); saveState(); },
        steps: [
          { text: 'Open <strong>Price Batches / Mix</strong> in the L-BOSS menu.', target: '[data-lboss="batches"]', on: e => e.type === 'lboss_screen' && e.sub === 'batches', tick: 'Oreo already has a flyer batch at $2.49.' },
          { text: 'Create a batch on PLU <strong>1</strong> at <strong>1.99</strong>: type a name, check PLU 1 and price 1.99, click <strong>+ Create</strong>.', target: '#bat-name', on: e => e.type === 'plu_posted' && e.batch && e.plu === '1' && (state.lbossDb.plus.find(p => p.plu === '1') || {}).salePrice === 1.99, show: ['fill:#bat-name=LESSON PROMO', 'fill:#bat-plu=1', 'fill:#bat-price=1.99', '[onclick="addPriceBatch()"]'], hint: 'The PLU and price boxes are pre-filled with 1 and 1.99. Two batches now overlap: L-BOSS picks the lowest price.', tick: 'Best price chosen: $1.99. It is waiting for Deploy all changes.' },
          { text: 'Try the quick way: open <strong>Maintenance</strong> and click <strong>📡 Satellite</strong>. Read the message, then close it.', target: '[data-lboss="maint"]', on: e => e.type === 'lboss_action' && e.action === 'deploySingleSatellite', show: ['[data-lboss="maint"]', '#lb-sat'], tick: 'Satellite only sends posted items, cashiers and accounts. Batches need the full deploy.' },
          { text: 'Open <strong>Events/Tasks</strong> and click <strong>Execute</strong> on <strong>Deploy all changes</strong>.', target: '[data-lboss="tasks"]', on: e => e.type === 'deploy_applied' && e.kind === 'all', show: ['[data-lboss="tasks"]', '#lb-deploy-all'], tick: 'Everything was sent: items, cashiers, accounts and the promotion.' },
          { text: 'On <strong>L-POS</strong>, ring PLU <strong>1</strong>. It should ring at $1.99.', target: '#lesson-screen-lpos', on: e => lineOf(e, l => l.plu === '1' && Math.abs(l.unitPrice - 1.99) < 0.001), show: ['#lesson-screen-lpos', 'key:1', 'key:PLU'], tick: 'The promotion is live on the lane.' }
        ],
        solo: { goal: 'Put PLU 2 (rice) on promotion at $2.29, get it to the lane, and ring it.', setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['2'], batches: true }); saveState(); },
          steps: [ { text: 'Batch on PLU 2 at $2.29', on: e => e.type === 'plu_posted' && e.batch && e.plu === '2' && (state.lbossDb.plus.find(p => p.plu === '2') || {}).salePrice === 2.29 },
            { text: 'Deploy all changes', on: e => e.type === 'deploy_applied' && e.kind === 'all' },
            { text: 'PLU 2 rings at $2.29', on: e => lineOf(e, l => l.plu === '2' && Math.abs(l.unitPrice - 2.29) < 0.001) } ] },
        debrief: { did: ['Created an overlapping promotion, saw that Satellite does not send it, and used Deploy all changes.'], matters: 'Satellite: posted items, cashiers and accounts. Deploy all changes: everything, including promotions and PosSetup.', mistake: 'Pressing Satellite for a promotion and telling the store it is live.' }
      },
      {
        id: 'T3', title: 'Lane rings the old price', minutes: 7, kind: 'ticket', views: ['lpos', 'lboss'],
        ticket: { from: 'Store manager, by phone', priority: 'Normal', text: 'We changed the price of the salad dressing this morning. The shelf tag says $2.99, but Lane 1 still rings $3.49.' },
        why: 'Find out why the lane has a different price from the office, fix it, and prove it.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['4'] }); const p = state.lbossDb.plus.find(x => x.plu === '4'); p.price = 2.99; state.pendingDeployItems = ['4']; saveState(); renderStoreBar(); },
        solo: { goal: 'Make Lane 1 ring the new price for PLU 4.', steps: [
          { text: 'See what the lane rings now (Price Check PLU 4)', on: e => e.type === 'price_check' && e.plu === '4', hint: 'On L-POS: type <kbd>4</kbd>, press <kbd>Price Check</kbd>.' },
          { text: 'Check the price in the office (open PLU 4 in L-BOSS)', on: e => e.type === 'plu_opened' && e.plu === '4', hint: 'L-BOSS → Maintenance → PLU → click 4 in the list.' },
          { text: 'Get the change to the lane', on: e => e.type === 'deploy_applied' && e.plus.includes('4'), hint: 'The Satellite button is green: a posted change is waiting. Click it.' },
          { text: 'Prove it: Price Check on the lane shows $2.99', on: e => e.type === 'price_check' && e.plu === '4' && Math.abs((findPlu('4') || {}).price - 2.99) < 0.001 }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The new price was posted in L-BOSS but never sent to the lane.', ok: true, why: 'Right. Post Changes saves it in the office; Send to register (Satellite) or Deploy all changes takes it to the lane.' },
          { t: 'The lane was offline.', ok: false, why: 'The lane was reachable: the change went through as soon as it was sent.' },
          { t: 'The shelf tag was wrong.', ok: false, why: 'The office had $2.99, the same as the tag. Only the lane was behind.' } ] } ],
        debrief: { did: ['Compared lane and office prices, sent the waiting change, and checked it.'], matters: 'Lane and office disagree → look for a change that was posted but not sent.', mistake: 'Fixing it with [Price Modify] on the lane: that changes one sale, not the item.', real: 'Real L-BOSS shows the Send to register icon in green while posted changes are waiting (DG §5.1).' }
      },
      {
        id: 'T4', title: 'New cashier cannot sign on', minutes: 6, kind: 'ticket', views: ['lpos', 'lboss'],
        ticket: { from: 'Assistant manager, by phone', priority: 'High', text: 'We set up our new cashier Jordan (number 8) in the office yesterday. At the lane it says "Unknown Operator".' },
        why: 'A new cashier exists in one place but not the other. Find it and fix it.',
        setup: () => { presetStore({ signedIn: false }); resetStoreQueues(); lessonResetItems({ removeOps: ['8'] }); state.lbossDb.ops.push({ id: '8', name: 'JORDAN', printName: 'JORDAN', pass: '', level: 2, target: 'PAL' }); state.pendingOps = ['8']; saveState(); renderStoreBar(); },
        solo: { goal: 'Get cashier 8 signed on at Lane 1.', steps: [
          { text: 'See the error at the lane (try 8 → Cshr ID #)', on: e => e.type === 'key' && e.label === 'Cshr ID #', hint: 'On L-POS: type <kbd>8</kbd>, press <kbd>Cshr ID #</kbd>.' },
          { text: 'Find cashier 8 in L-BOSS', on: e => e.type === 'maint_tab' && e.tab === 'ops', hint: 'L-BOSS → Maintenance → <strong>Register &gt; Operators</strong>.' },
          { text: 'Send the cashier to the lane', on: e => e.type === 'deploy_applied' && (e.ops || []).includes('8'), hint: 'The <strong>Send to register</strong> button on the Operators tab.' },
          { text: 'Sign cashier 8 on at the lane', on: e => e.type === 'signin' && e.id === '8' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Cashier 8 was added in L-BOSS but never sent to the lane.', ok: true, why: 'Right. Cashiers travel to the lane like items: post, then send.' },
          { t: 'The cashier typed the wrong number.', ok: false, why: '8 was right. The lane simply did not have that cashier yet.' },
          { t: 'Cashier 8 needs a higher security level.', ok: false, why: 'Level 2 is a normal cashier. "Unknown Operator" means the lane has no record at all.' } ] } ],
        debrief: { did: ['Found the cashier waiting in L-BOSS, sent it, and signed on.'], matters: 'Items, cashiers and accounts all need sending after they are posted.', mistake: 'Adding the cashier again: the record was there, it just had not been sent.', real: 'Same green Send to register icon as T3.' }
      },
      {
        id: 'T5', title: 'Price change while the lane was down', minutes: 8, kind: 'ticket', views: ['lboss', 'lpos'],
        ticket: { from: 'Store owner, by email', priority: 'Normal', text: 'We sent new rice prices yesterday while Lane 1 had a network problem. It still rings $2.79 instead of $2.49.' },
        why: 'The change left the office but never arrived. Find where it is waiting.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['2'] }); const p = state.lbossDb.plus.find(x => x.plu === '2'); p.price = 2.49; state.networkDown = true; sendToAllLanes(makePackage('one', { plus: [clone(p)] })); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get the new rice price onto Lane 1.', steps: [
          { text: 'Find where the change is waiting (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S). Look at the Local Outbox.' },
          { text: 'Fix the link to Lane 1', done: () => !state.networkDown, hint: 'On a real site: cable, switch, ping. Here: ⚙ Trainer → Network → Restore.' },
          { text: 'Get the waiting change delivered', done: () => !state.networkDown && state.localOutbox.length === 0 && Math.abs(((state.posDb.plus.find(p => p.plu === '2')) || {}).price - 2.49) < 0.001, hint: 'Polling delivers the Local Outbox on its next cycle. <strong>Communicate Now</strong> in L-BOSS Polling does it at once.' },
          { text: 'Prove it: Price Check PLU 2 on the lane shows $2.49', on: e => e.type === 'price_check' && e.plu === '2' && Math.abs((findPlu('2') || {}).price - 2.49) < 0.001 }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The change was sent while the lane was unreachable, so it waited in the L-BOSS Local Outbox.', ok: true, why: 'Right. L-BOSS keeps changes it cannot deliver in its Local Outbox and sends them when polling reaches the lane again.' },
          { t: 'The change was never posted.', ok: false, why: 'It was posted and sent. It was stuck on the office side, in the Local Outbox.' },
          { t: 'The change was lost and has to be typed again.', ok: false, why: 'Nothing is lost: it waits in the Local Outbox. Typing it again would only add another copy.' } ] } ],
        debrief: { did: ['Found the change in the Local Outbox, restored the link, and checked the lane price.'], matters: 'T1 was sales stuck on the lane; T5 is changes stuck in the office. Same cause, opposite direction.', mistake: 'Re-entering the price instead of finding the waiting file.', real: 'View Log → Status lists files waiting in the Local Outbox (PG §13.1.1).' }
      }
    ]
  },
  {
    id: 'M4', num: 4, title: 'End of day', blurb: 'The cashier report on the lane, the drawer count in L-BOSS (pick-up / media declaration), the back-office reports, and ticket T6.', missions: [],
    lessons: [
      {
        id: '4.1', title: 'The cashier report on the lane', minutes: 6, kind: 'sim', views: ['lpos'], keys: M4_KEYS,
        why: 'At the end of a shift the cashier prints their report on the lane: sales, each payment type and the cash the drawer should hold (PG §16.1). The manuals call it a cashier report, not an "X read".',
        setup: () => { presetStore({ signedIn: true }); state.drawerTotals = { Cash: DRAWER_FLOAT, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 }; saveState(); renderLposAll(); },
        steps: [
          { text: 'First a sale to report on: ring PLU <strong>1</strong>, then <strong>[Sub Total]</strong> and <strong>[Cash]</strong> with nothing typed.', target: 'key:PLU', allow: ['Sub Total', 'Cash', 'Tender Menu'], on: e => e.type === 'sale_complete' && !e.training, show: ['key:1', 'key:PLU', 'key:Sub Total', 'key:Cash'] },
          { text: 'Press <strong>[Option Menu]</strong>.', target: 'key:Option Menu', on: e => e.type === 'key' && e.label === 'Option Menu' },
          { text: 'Choose <strong>Reports</strong>, then <strong>Cashier report: current cashier, today</strong>.', target: '#rep-cashier', on: e => e.type === 'lane_report' && e.kind === 'cashier', show: ['#opt-reports', '#rep-cashier'], hint: 'Reports opens a short list; the cashier report is the first line.', tick: 'Read it: the sale, the cash it brought in, and the cash the drawer should hold. Close it when you are done.' },
          { text: 'The shortcut: close the report, then press <kbd>Alt</kbd>+<kbd>F2</kbd> on your keyboard.', target: '#lesson-screen-lpos', on: e => e.type === 'lane_report' && e.kind === 'cashier' && e.via === 'keyboard', hint: 'Hold Alt and press F2 while L-POS is on screen. <kbd>Ctrl</kbd>+<kbd>F5</kbd> opens the Reports list.', tick: 'Same report, two keys.' }
        ],
        solo: { goal: 'Ring one sale paid by MC/Visa, then print the terminal report for Lane 001.', setup: () => presetStore({ signedIn: true }),
          steps: [ { text: 'A sale paid by MC/Visa', on: e => e.type === 'sale_complete' && (e.methods || []).includes('MC/VISA') }, { text: 'Terminal report printed', on: e => e.type === 'lane_report' && e.kind === 'terminal' } ] },
        quiz: [ { q: 'The report shows $3.35 in cash sales (the $2.99 cookies plus GST and PST), but "cash expected in drawer" says $203.35. Why?', options: [
          { t: 'The drawer started with a $200.00 float.', ok: true, why: 'Right. The float is the change the drawer starts with; it stays in the drawer and is not a sale.' },
          { t: 'The report counted the sale twice.', ok: false, why: 'One sale, counted once. The extra $200 was already in the drawer.' },
          { t: 'Tax is added to the drawer separately.', ok: false, why: 'Tax is part of the sale total, not a separate $200.' } ] } ],
        debrief: { did: ['Printed the cashier report from the Option Menu and with Alt-F2.'], matters: 'The cashier report is what the cashier counts the drawer against before handing it in.', mistake: 'Calling it an "X read" with a LogiVision store: the LogiVision manuals call it the cashier report.', real: 'Lane reports need the L-BOSS server: with the network down they are not available (PG p.19). The sales are safe on the lane and post to the right date when the link is back.' }
      },
      {
        id: '4.2', title: 'Pick-up and the drawer count', minutes: 9, kind: 'sim', views: ['lpos', 'lboss'], keys: M4_KEYS,
        why: 'Extra cash goes to the office as a pick-up during the day. At close, the cashier counts the drawer and the office enters the count in L-BOSS: Entry → Pick-up / Media Declaration (DG §5.3). L-BOSS shows over or short.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.drawerTotals = { Cash: 412.35, Check: 0, 'MC/Visa': 58.20, Debit: 0, Pickups: 0, Loans: 0 }; state.bossDrawer = null; state.declarations = []; currentEntryTab = 'inv'; saveState(); renderLposAll(); renderStoreBar(); },
        steps: [
          { text: 'The drawer is full. On L-POS, pick up <strong>$300</strong> cash: type <kbd>300</kbd>, open <strong>[Tender Menu]</strong>, press <strong>[Pickup]</strong>, then <strong>[Cash]</strong>, then <strong>[Pickup]</strong> again.', target: 'key:Pickup', allow: ['Tender Menu', 'Cash'], on: e => e.type === 'drawer_op' && e.kind === 'pickup', show: ['key:3', 'key:0', 'key:0', 'key:Tender Menu', 'key:Pickup', 'key:Cash', 'key:Pickup'], hint: 'Amount first, then the key, as in lesson 2.5.', tick: '$300 cash went to the office. The drawer should now hold $112.35.' },
          { text: 'L-BOSS only knows the drawer totals polling has collected. In L-BOSS open <strong>File: View Polling Status</strong> and click <strong>Communicate Now</strong>.', target: '#lb-polling-menu', on: e => e.type === 'drawer_collected', show: ['#lb-polling-menu', '#lb-comm-now'], tick: 'Drawer totals collected from Lane 001.' },
          { text: 'Open <strong>Entry</strong>, then the <strong>Pick-up / Media Declaration</strong> tab.', target: '[data-lboss="entry"]', on: e => e.type === 'entry_tab' && e.tab === 'decl', show: ['[data-lboss="entry"]', '#lb-entry-decl'] },
          { text: 'The cashier counted <strong>$112.35</strong> in cash. Type it in the Cash <strong>Counted</strong> box and click <strong>Post Declaration</strong>.', target: '#decl-Cash', on: e => e.type === 'declaration_posted' && Math.abs(e.cash - 112.35) < 0.005, show: ['fill:#decl-Cash=112.35', '#lb-decl-post'], hint: 'Leave MC/Visa empty: it matches the lane.', tick: 'Balanced: the count matches the lane.' }
        ],
        solo: { goal: 'A new count: the cashier counted $102.35 cash. Collect the latest drawer totals, post the declaration, and read the over/short.', setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.drawerTotals = { Cash: 112.35, Check: 0, 'MC/Visa': 58.20, Debit: 0, Pickups: 300, Loans: 0 }; state.bossDrawer = null; state.declarations = []; saveState(); renderLposAll(); },
          steps: [ { text: 'Drawer totals collected (Communicate Now)', on: e => e.type === 'drawer_collected' }, { text: 'Declaration posted with $102.35 cash', on: e => e.type === 'declaration_posted' && Math.abs(e.cash - 102.35) < 0.005 } ] },
        quiz: [ { q: 'L-BOSS shows (Short $10.00). What do you check first?', options: [
          { t: 'Whether a pick-up, paid-out or loan happened that was not rung, then recount the drawer.', ok: true, why: 'Right. Most "shorts" are cash that left the drawer without a key press, or a miscount.' },
          { t: 'Re-post the declaration with $112.35 so it balances.', ok: false, why: 'That hides the problem. The declaration must be what was really counted.' },
          { t: 'Deploy all changes to the lane.', ok: false, why: 'Deploy sends items and settings to the lane. It does not change the drawer.' } ] } ],
        debrief: { did: ['Did a cash pick-up, collected the drawer totals in L-BOSS, and posted a media declaration.'], matters: 'Pick-ups keep less cash at the lane; the declaration proves the drawer at close.', mistake: 'Posting the declaration before polling collected the latest totals: L-BOSS then compares against old figures.', real: 'In the real L-BOSS the exact screen and fields depend on the store setup; the steps match DG §5.3.' }
      },
      {
        id: '4.3', title: 'End-of-day reports in L-BOSS', minutes: 6, kind: 'sim', views: ['lpos', 'lboss'], keys: M4_KEYS,
        why: 'The office reads the day in L-BOSS Reports: sales, tax, each payment type and the declarations (DG §5.2). L-BOSS only reports what polling has collected.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); saveState(); renderStoreBar(); },
        steps: [
          { text: 'Ring a sale on L-POS: PLU <strong>10</strong>, <strong>[Sub Total]</strong>, <strong>[Cash]</strong>.', target: 'key:PLU', allow: ['Sub Total', 'Cash', 'Tender Menu'], on: e => e.type === 'sale_complete' && !e.training && (e.plus || []).includes('10'), show: ['key:1', 'key:0', 'key:PLU', 'key:Sub Total', 'key:Cash'] },
          { text: 'In L-BOSS open <strong>Report &amp; SQL Editor</strong>. Find Total Financial Sales and the <strong>Media &amp; Declarations</strong> box.', target: '[data-lboss="report"]', on: e => e.type === 'lboss_screen' && e.sub === 'report', tick: 'Your film sale is in the totals and under CASH.' },
          { text: 'See which items sold: choose <strong>RPT_ITM_S</strong> in the list and click <strong>Test Query</strong>.', target: '#sql-preset', on: e => e.type === 'sql_test' && e.table === 'RPT_ITM_S', show: ['fill:#sql-preset=SELECT F01, F02, F64, F65 FROM RPT_ITM_S', '[onclick="runSqlTest()"]'], tick: 'Item movement: quantity (F64) and dollars (F65) per item.' }
        ],
        quiz: [ { q: 'The lane\'s cashier report says $54.20 in sales, but the L-BOSS report says $41.10. What is the likely cause?', options: [
          { t: 'Some sales are still in the register Outbox: polling has not collected them yet.', ok: true, why: 'Right, as in ticket T1. Check View Log → Status and the link to the lane, then Communicate Now.' },
          { t: 'L-BOSS rounds sales down.', ok: false, why: 'Reports do not round away whole sales.' },
          { t: 'The cashier report includes tax and L-BOSS does not.', ok: false, why: 'Both show sales including tax; tax is listed separately.' } ] } ],
        debrief: { did: ['Read the end-of-day figures in L-BOSS and ran the item-movement query.'], matters: 'Lane report and office report should agree once polling has collected everything.', mistake: 'Editing a default report: copy it with right-click → New first.' }
      },
      {
        id: 'T6', title: 'Lane restarted, prices are old', minutes: 7, kind: 'ticket', views: ['lboss', 'lpos'],
        ticket: { from: 'Store manager, by phone', priority: 'High', text: 'Our Lane 1 PC was restarted after a power cut this morning. Since then the cream corn rings $1.29 but the office changed it to $0.99.' },
        why: 'The office sent the change and the lane is reachable, but the lane still has the old price. Find where the change is waiting.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['5'] }); const p = state.lbossDb.plus.find(x => x.plu === '5'); p.price = 0.99; state.lane.posRunning = false; sendToAllLanes(makePackage('one', { plus: [clone(p)] })); currentViewLogTab = 'N'; saveState(); renderLposAll(); renderStoreBar(); },
        solo: { goal: 'Get the $0.99 price for PLU 5 onto Lane 1.', steps: [
          { text: 'Find where the change is waiting (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S). Look under 001 001 Terminal 1.' },
          { text: 'Get the lane to read its Inbox', on: e => e.type === 'pos_running' && e.on, hint: 'Files in the register Inbox are read when the L-POS program starts. Look at the L-POS screen.' },
          { text: 'Prove it: Price Check PLU 5 on the lane shows $0.99', on: e => e.type === 'price_check' && e.plu === '5' && Math.abs((findPlu('5') || {}).price - 0.99) < 0.001, hint: 'On L-POS: type <kbd>5</kbd>, press <kbd>Price Check</kbd>.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'After the restart nobody started L-POS, so the change sat in the register Inbox.', ok: true, why: 'Right. The PC was on and reachable, so L-BOSS delivered the file, but only the running L-POS program reads its Inbox.' },
          { t: 'The change was stuck in the L-BOSS Local Outbox.', ok: false, why: 'That is T5: the lane was unreachable. Here the file reached the lane\'s Inbox.' },
          { t: 'The price was never posted in L-BOSS.', ok: false, why: 'L-BOSS had $0.99 and sent it. The lane had the file but had not read it.' } ] } ],
        debrief: { did: ['Found the change in the register Inbox and started L-POS so it read it.'], matters: 'Three places a change can wait: posted but not sent (T3), Local Outbox (T5), register Inbox (T6).', mistake: 'Re-sending the change: it is already on the lane, waiting to be read.', real: 'Make sure L-POS starts with Windows on lane PCs, so a power cut does not leave it closed.' }
      }
    ]
  },
  {
    id: 'M5a', num: '5a', title: 'Basic troubleshooting', blurb: 'Eight new tickets that mix what you met in T1–T6; the last three are item and price files that did not reach the lanes. The help fades: goals are hidden from the second ticket on, and 5a.5 and 5a.8 hide the Trainer store chips (only the ⚙ Trainer switches stay).', missions: ['m7'],
    lessons: [
      {
        id: '5a.1', title: 'The drawer count does not match', minutes: 8, kind: 'ticket', fade: 1, views: ['lboss', 'lpos'],
        ticket: { from: 'Store manager, by phone', priority: 'Normal', text: 'At close our cashier counted $350.40 in the drawer, but L-BOSS says it should hold $212.40. Is $138 missing?' },
        why: 'Before anyone is blamed for a shortage, check that L-BOSS is comparing against today\'s real figures.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); seedLaneSales(3, true); state.networkDown = true; state.drawerTotals = { Cash: 350.40, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 }; state.bossDrawer = { at: '09:15:02', date: new Date().toISOString().slice(0, 10), totals: { Cash: 212.40, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 } }; state.declarations = []; currentEntryTab = 'decl'; currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get a true drawer declaration for today.', steps: [
          { text: 'Find out why L-BOSS has old figures (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S): is Lane 001 reachable? The Entry screen also says when the drawer totals were collected.' },
          { text: 'Fix the link to Lane 1', done: () => !state.networkDown, hint: 'On site: cable, switch, ping. Here: ⚙ Trainer → Network → Restore.' },
          { text: 'Collect today\'s drawer totals', on: e => e.type === 'drawer_collected', hint: 'File: View Polling Status → <strong>Communicate Now</strong>.' },
          { text: 'Post the declaration: $350.40 cash, balanced', on: e => e.type === 'declaration_posted' && Math.abs(e.cash - 350.40) < 0.005 && Math.abs(e.overShort) < 0.005, hint: 'Entry → Pick-up / Media Declaration → Cash counted 350.40 → Post Declaration.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Lane 1 was offline, so L-BOSS still had the drawer totals from 9:15 this morning.', ok: true, why: 'Right. L-BOSS only knows what polling has collected. Once the link was back, the figures matched the count.' },
          { t: 'The cashier took $138.', ok: false, why: 'The count matched the lane exactly. Never conclude theft before checking the figures are current.' },
          { t: 'The float was entered twice.', ok: false, why: 'The float is the same $200 in both figures. The difference was the sales since 9:15.' } ] } ],
        debrief: { did: ['Spotted stale drawer totals, restored the link, collected the latest figures and posted a balanced declaration.'], matters: 'A "shortage" against old figures is not a shortage.', mistake: 'Posting the declaration as short without checking when L-BOSS last heard from the lane.' }
      },
      {
        id: '5a.2', title: 'Water still rings the old price', minutes: 6, kind: 'ticket', fade: 2, views: ['lpos', 'lboss'],
        ticket: { from: 'Assistant manager, by phone', priority: 'Normal', text: 'We put the 24-pack water on at $4.49 this morning. The shelf tag is up, but the lane rings $4.99.' },
        why: 'The goals are hidden this time. Start where the customer sees the problem, then follow the price back to the office.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['11'] }); const p = state.lbossDb.plus.find(x => x.plu === '11'); p.price = 4.49; state.pendingDeployItems = ['11']; currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Make the lane ring $4.49 for PLU 11.', steps: [
          { text: 'Check the lane price (Price Check PLU 11)', on: e => e.type === 'price_check' && e.plu === '11', hint: 'On L-POS: type <kbd>11</kbd>, press <kbd>Price Check</kbd>.' },
          { text: 'Check the office price (open PLU 11 in L-BOSS)', on: e => e.type === 'plu_opened' && e.plu === '11', hint: 'L-BOSS → Maintenance → PLU → 11.' },
          { text: 'Send the change to the lane', on: e => e.type === 'deploy_applied' && (e.plus || []).includes('11'), hint: 'The green <strong>Satellite</strong> button, or Events/Tasks → Deploy all changes.' },
          { text: 'Prove it: Price Check shows $4.49', on: e => e.type === 'price_check' && e.plu === '11' && Math.abs((findPlu('11') || {}).price - 4.49) < 0.001 }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The new price was posted in L-BOSS but not sent to the lane.', ok: true, why: 'Right, the same cause as T3: post saves it in the office, send takes it to the lane.' },
          { t: 'The lane was offline.', ok: false, why: 'The lane was reachable: the price arrived as soon as it was sent.' },
          { t: 'The item needed a Price Modify on the lane.', ok: false, why: 'Price Modify changes one sale. The item price lives in L-BOSS.' } ] } ],
        debrief: { did: ['Compared lane and office, sent the waiting change and proved it.'], matters: 'Lane and office disagree → look for posted-but-not-sent first.', mistake: 'Adding the item again in L-BOSS: it was there, waiting.' }
      },
      {
        id: '5a.3', title: 'After the power cut', minutes: 9, kind: 'ticket', fade: 2, views: ['lboss', 'lpos'],
        ticket: { from: 'Store owner, by phone', priority: 'High', text: 'We had a power cut. Lane 1 is back on, but the biscuits still ring $2.19; we changed them to $1.99 an hour ago.' },
        why: 'Two things went wrong at once. Fix both, in any order.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['3'] }); const p = state.lbossDb.plus.find(x => x.plu === '3'); p.price = 1.99; state.networkDown = true; state.lane.posRunning = false; sendToAllLanes(makePackage('one', { plus: [clone(p)] })); currentViewLogTab = 'N'; saveState(); renderLposAll(); renderStoreBar(); },
        solo: { goal: 'Get the $1.99 price for PLU 3 onto Lane 1.', steps: [
          { text: 'Find where the change is waiting (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S): the Local Outbox, and Lane 001 not reachable.' },
          { text: 'Fix the link to Lane 1', done: () => !state.networkDown, hint: 'The switch did not come back after the power cut. Here: ⚙ Trainer → Network → Restore.' },
          { text: 'Start L-POS on the lane', done: () => state.lane.posRunning, hint: 'The lane PC restarted, but nobody started the L-POS program. Look at the L-POS screen.' },
          { text: 'Prove it: Price Check PLU 3 shows $1.99', on: e => e.type === 'price_check' && e.plu === '3' && Math.abs((findPlu('3') || {}).price - 1.99) < 0.001, hint: 'If it still shows $2.19, the change is still on its way: <strong>Communicate Now</strong> in L-BOSS Polling delivers the Local Outbox.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The network was down, so the change waited in the L-BOSS Local Outbox, and L-POS was not started after the restart.', ok: true, why: 'Right: T5 and T6 together. The change needed the link to leave the office, and the running L-POS to be read.' },
          { t: 'Only the network was down.', ok: false, why: 'With the link back, the change reached the register Inbox, but a closed L-POS does not read it.' },
          { t: 'The price was never posted.', ok: false, why: 'It was posted and sent; it was waiting on the way.' } ] } ],
        debrief: { did: ['Restored the link, started L-POS and checked the price.'], matters: 'After a power cut check both: the network gear and the programs on each PC.', mistake: 'Fixing the first problem and closing the ticket without proving the price on the lane.' }
      },
      {
        id: '5a.4', title: 'The reports stopped moving', minutes: 6, kind: 'ticket', fade: 2, views: ['lboss', 'tools', 'lpos'],
        ticket: { from: 'Store owner, by email', priority: 'Normal', text: 'Since lunch the sales report hasn\'t changed, but the lane keeps ringing. The network looks fine.' },
        why: 'Find the cause, then decide whether it is yours to fix.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.demoMode = true; state.demoSalesTotal = 101.27; markFlag('demoLimitHit'); seedLaneSales(2, false); state.urgentMsgs.push('DEMO LIMIT: posting stopped at $100.00 (demo licence).'); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Find why sales stopped reaching the reports, and act.', steps: [
          { text: 'Read the urgent message (View Log → Urgent message (U))', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'L-BOSS → View Log → the red <strong>Urgent message</strong> (U) icon.' },
          { text: 'Check the licence (KeyRdr)', on: e => e.type === 'tool_tab' && e.tab === 'keyrdr', hint: 'PosSetup &amp; Tools → <strong>KeyRdr</strong>.' },
          { text: 'Escalate to a senior technician', confirm: 'Escalate to a senior technician', on: e => e.type === 'lesson_confirm', hint: 'A demo licence on a live store is a licensing question for a senior technician.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The install is running as a demo and passed its $100 sales limit.', ok: true, why: 'Right, as in T2. Sales stop reaching the reports until the licence is sorted out.' },
          { t: 'Sales were stuck in the register Outbox because of the network.', ok: false, why: 'The lane was reachable. The urgent message named the demo limit.' },
          { t: 'Run Report_Blank.sql to clear it.', ok: false, why: 'That reset is for demo and training installs only (Module 7). On a store, escalate.' } ] } ],
        debrief: { did: ['Read the urgent message, checked the licence and escalated.'], matters: 'Same symptom as an offline lane ("reports not moving"), different cause: read View Log before guessing.', mistake: 'Restarting things at random before reading the urgent message.' }
      },
      {
        id: '5a.5', title: 'New cashier, no sign-on', minutes: 8, kind: 'ticket', fade: 3, views: ['lpos', 'lboss'],
        ticket: { from: 'Store manager, by phone', priority: 'High', text: 'We added Riley (cashier 9) this morning and sent it to the lane. Riley still gets "Unknown Operator" and starts in 10 minutes.' },
        why: 'No store status chips this time: only what a technician has on site (plus the ⚙ Trainer switches, which stand in for the cable and the PC).',
        setup: () => { presetStore({ signedIn: false }); resetStoreQueues(); lessonResetItems({ removeOps: ['9'] }); const op = { id: '9', name: 'RILEY', printName: 'RILEY', pass: '', level: 2, target: 'PAL' }; state.lbossDb.ops.push(op); state.networkDown = true; sendToAllLanes(makePackage('one', { ops: [clone(op)] })); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get cashier 9 signed on at Lane 1.', steps: [
          { text: 'Find where cashier 9 is waiting (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S): the Local Outbox.' },
          { text: 'Fix the link to Lane 1', done: () => !state.networkDown, hint: 'Here: ⚙ Trainer → Network → Restore.' },
          { text: 'Get cashier 9 to the lane', done: () => state.posDb.ops.some(o => o.id === '9'), hint: 'Polling delivers the Local Outbox; <strong>Communicate Now</strong> does it at once.' },
          { text: 'Sign cashier 9 on', on: e => e.type === 'signin' && e.id === '9', hint: 'On L-POS: <kbd>9</kbd>, then <kbd>Cshr ID #</kbd>.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Cashier 9 was sent while Lane 1 was unreachable, so it waited in the L-BOSS Local Outbox.', ok: true, why: 'Right: the T4 symptom with the T5 cause. Sent is not the same as arrived.' },
          { t: 'Cashier 9 was never sent.', ok: false, why: 'It was sent; View Log showed it waiting in the Local Outbox.' },
          { t: 'Riley needs a higher security level.', ok: false, why: '"Unknown Operator" means the lane has no record of the cashier at all.' } ] } ],
        debrief: { did: ['Found the cashier in the Local Outbox using View Log only, restored the link and signed on.'], matters: 'On site there are no status chips: View Log → Status tells you where things are waiting.', mistake: 'Adding the cashier a second time instead of finding the first one.', real: 'This is the Module 5a goal: diagnose with View Log, the way you will on a real call.' }
      },
      // ---- Import tickets, "spot and escalate" level (owner decision, 17 Dec 2026): notice a failed or unsent import,
      // do the simple checks (View Log, Reprocess once, Deploy, prove it on the lane), then log, delete and escalate.
      // No .hdr, ServDic or archive-bit work: that is for the people who build the files.
      {
        id: '5a.6', title: 'The new item says "not found"', minutes: 6, kind: 'ticket', fade: 2, views: ['lpos', 'lboss'],
        ticket: { from: 'Store manager, by phone', priority: 'Normal', text: 'The supplier\'s new item file came in this morning. L-BOSS shows the maple syrup (PLU 99), but the lane says "not found" when we ring it.' },
        why: 'An import only brings items into L-BOSS. Follow the item from the lane back to the office.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ removePlus: ['99'] }); state.lbossDb.plus.push({ plu: '99', upc: '000000000099', desc: 'MAPLE SYRUP 500ML', price: 8.49, salePrice: null, cost: 4.90, dept: 'Grocery', tax1: true, tax2: true, fs: true, wic: false, disc: true, notForSale: false, bottle: 0, scalable: false, lqdQty: 0, lqdPrice: null, mixId: '', promo: '', stock: 50, soldQty: 0, soldAmt: 0, aliases: [] }); state.pendingDeployItems = ['99']; state.normalMsgs.unshift(`${nowTime().slice(0, 8)} Imported NEWITEMS.csv: 1 item added (PLU 99).`); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Make PLU 99 ring on Lane 1.', steps: [
          { text: 'See the problem on the lane (ring PLU 99)', on: e => e.type === 'plu_not_found' && /^0*99$/.test(String(e.code)), hint: 'On L-POS: type <kbd>99</kbd>, press <kbd>PLU</kbd>.' },
          { text: 'Check the office has it (open PLU 99 in L-BOSS)', on: e => e.type === 'plu_opened' && e.plu === '99', hint: 'L-BOSS → Maintenance → PLU → 99. View Log → Normal (N) also shows the import.' },
          { text: 'Send the imported item to the lanes', on: e => e.type === 'deploy_applied' && (e.plus || []).includes('99'), hint: 'Events/Tasks → <strong>Deploy all changes</strong>, or the green <strong>Satellite</strong> button.' },
          { text: 'Prove it: PLU 99 rings on the lane', on: e => lineOf(e, l => l.plu === '99'), hint: 'On L-POS: <kbd>99</kbd>, <kbd>PLU</kbd>.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The import worked: the item was in L-BOSS, but nobody had sent it to the lanes.', ok: true, why: 'Right. An import is like typing the item in L-BOSS: posted, not sent, until Deploy all changes.' },
          { t: 'The item file failed to import.', ok: false, why: 'L-BOSS had the item and there was no Urgent message: the import was fine.' },
          { t: 'The cashier should sell it in a department key.', ok: false, why: 'That gets one customer out of the door, but the item still is not on the lane.' } ] } ],
        debrief: { did: ['Saw "not found" on the lane, found the imported item waiting in L-BOSS, deployed it and rang it.'], matters: 'Imported is not the same as on the lane. Imports wait for Deploy all changes like any other change.', mistake: 'Typing the item into L-BOSS again: it was already there, only not sent.' }
      },
      {
        id: '5a.7', title: 'Half the price file came in', minutes: 8, kind: 'ticket', fade: 2, views: ['lpos', 'lboss'],
        ticket: { from: 'Assistant manager, by phone', priority: 'Normal', text: 'This morning\'s price files changed the soda biscuits to $1.99 and they ring right. The rice should be $2.49 too, but it still rings $2.79, and something red is flashing in the office.' },
        why: 'Part of the import worked, so start with what did not. Read what L-BOSS says before you press anything.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['2', '3'] }); [state.lbossDb, state.posDb, ...Object.values(state.parkedLanes || {}).map(l => l.posDb)].forEach(db => { const p = db && db.plus.find(x => x.plu === '3'); if (p) p.price = 1.99; }); state.normalMsgs.unshift(`${nowTime().slice(0, 8)} Imported PRICES.csv: 1 price changed (PLU 3).`); state.unprocessed = [{ name: 'SALEPRICE.csv', reason: 'File was in use by another program during the import', retryOk: true, apply: [{ plu: '2', price: 2.49 }] }]; state.urgentMsgs = ['Import errors in SALEPRICE.csv (file was in use by another program during the import). File moved to Unprocessed.']; currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get the rice to ring $2.49, and leave the office tidy.', steps: [
          { text: 'Check the rice on the lane (Price Check PLU 2)', on: e => e.type === 'price_check' && e.plu === '2', hint: 'On L-POS: type <kbd>2</kbd>, press <kbd>Price Check</kbd>.' },
          { text: 'Read why the file failed (View Log → Urgent message (U))', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'The red <strong>⚠ Urgent Message</strong> button, or View Log → <strong>Urgent message</strong> (U).' },
          { text: 'Reprocess the file', on: e => e.type === 'reprocess', hint: 'The orange <strong>⚠ Unprocessed</strong> button, or View Log → Status (S) → Unprocessed → <strong>Reprocess Files</strong>.' },
          { text: 'Send the new price to the lanes', on: e => e.type === 'deploy_applied' && (e.plus || []).includes('2'), hint: 'A reprocessed file lands in L-BOSS like any import: Events/Tasks → <strong>Deploy all changes</strong>.' },
          { text: 'Prove it: Price Check shows $2.49', on: e => e.type === 'price_check' && e.plu === '2' && Math.abs((findPlu('2') || {}).price - 2.49) < 0.001 },
          { text: 'Log the Urgent message in the ticket, then delete it', on: e => e.type === 'urgent_deleted' && !state.urgentMsgs.length && L.done.includes(2), urgentAfter: 2, hint: 'Log it, take action, then delete it: write the message in the ticket, then <strong>X Delete</strong> in View Log → <strong>Urgent message</strong> (U).' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'SALEPRICE.csv was locked by another program while it imported. Reprocess brought it in, and then it still had to be sent to the lanes.', ok: true, why: 'Right. A file that was only in use imports on the first Reprocess. After that it is a normal change: deploy it and prove it.' },
          { t: 'SALEPRICE.csv had a bad line.', ok: false, why: 'It imported as soon as it was reprocessed. A bad line would have sent it straight back to Unprocessed.' },
          { t: 'The rice price needed changing by hand in L-BOSS.', ok: false, why: 'That fixes one item and leaves the file, and anything else in it, in Unprocessed with the message still flashing.' } ] } ],
        debrief: { did: ['Read the Urgent message, reprocessed the locked file, deployed the new price, proved it on the lane, then logged and deleted the message.'], matters: 'Reprocess fixes timing problems (a file in use). After it, the change still has to reach the lanes.', mistake: 'Deleting the Urgent message first: then nobody knows a file failed.', real: 'On site you right-click Unprocessed in View Log → Status → Reprocess (PG §13.1.1).' }
      },
      {
        id: '5a.8', title: 'The price file did not take', minutes: 7, kind: 'ticket', fade: 3, views: ['lboss', 'lpos'],
        ticket: { from: 'Store owner, by email', priority: 'High', text: 'Head office sent new prices last night. Nothing changed on the lanes this morning, and the red Urgent Message keeps flashing in the office.' },
        why: 'No store status chips this time. Find out what failed, try the one safe fix, and know when to hand it back.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.unprocessed = [{ name: 'PRICES.csv', reason: 'Line 4: price field is not a number', retryOk: false }]; state.urgentMsgs = ['Import errors in PRICES.csv (line 4: price field is not a number). File moved to Unprocessed.']; currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Deal with the failed price file the right way.', steps: [
          { text: 'Read why the file failed (View Log → Urgent message (U))', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'View Log → <strong>Urgent message</strong> (U).' },
          { text: 'Try Reprocess once', on: e => e.type === 'reprocess', hint: 'View Log → Status (S) → Unprocessed → <strong>Reprocess Files</strong>.' },
          { text: 'Log the Urgent message in the ticket, then delete it', on: e => e.type === 'urgent_deleted' && !state.urgentMsgs.length && L.done.includes(1), urgentAfter: 1, hint: 'After Reprocess: write the message in the ticket, then <strong>X Delete</strong> it. Log it, take action, then delete it.' },
          { text: 'Hand the file back', confirm: 'Escalate PRICES.csv to head office: line 4 has a bad price', on: e => e.type === 'lesson_confirm', hint: 'A file that fails again has a bad line. Whoever made it has to fix it and send it again.' }
        ] },
        quiz: [ { q: 'What was wrong, and why escalate?', options: [
          { t: 'PRICES.csv has a bad line, so it came back after Reprocess. Only head office can fix their file and send it again.', ok: true, why: 'Right. Reprocess once; if a file comes back, it is bad. Log it, delete the message, escalate.' },
          { t: 'Open PRICES.csv, fix line 4 yourself and reprocess.', ok: false, why: 'The file belongs to head office. Guessing a price changes what the store charges without anyone knowing.' },
          { t: 'Delete the file from Unprocessed so the flashing stops.', ok: false, why: 'Then the new prices are lost and nobody knows. Escalate instead.' } ] } ],
        debrief: { did: ['Read the Urgent message, tried Reprocess once, logged and deleted the message, and escalated the bad file.'], matters: 'Your job with a failed import: spot it, try Reprocess once, then hand a bad file back to whoever made it.', mistake: 'Reprocessing again and again: a bad file never gets better on its own.', real: 'Write the file name, the line and the time in the ticket, so head office can find the problem quickly.' }
      }
    ]
  },
  {
    id: 'M5b', num: '5b', title: 'Communication (stretch)', blurb: 'Communication between the registers and L-BOSS: a lane left behind, stopped polling, Unprocessed files, the Ck check and a file a register could not load. The help fades as in 5a.', stretch: true, missions: [],
    lessons: [
      {
        id: '5b.1', title: 'Lane 2 rings the old price', minutes: 9, kind: 'ticket', fade: 1, views: ['lpos', 'lboss'],
        ticket: { from: 'Store manager, by phone', priority: 'Normal', text: 'Milk went on sale at $4.99 this morning. Lane 1 rings $4.99, but Lane 2 still rings $5.49. Lane 2\'s sales are not showing in the office report either.' },
        why: 'Two registers, one price. The change was sent, so find out what is different about Lane 2. The picker above the register (Register: Lane 001 / Lane 002) walks you between the two.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['20'] }); withLane('002', () => { state.networkDown = true; seedLaneSales(2, true); }); const p = state.lbossDb.plus.find(x => x.plu === '20'); p.price = 4.99; sendToAllLanes(makePackage('one', { plus: [clone(p)] })); currentViewLogTab = 'N'; saveState(); renderLposAll(); renderStoreBar(); },
        solo: { goal: 'Make Lane 2 ring $4.99 for PLU 20, and get its sales to the office.', steps: [
          { text: 'Go to Lane 2 and check the price (Price Check PLU 20)', on: e => e.type === 'price_check' && e.plu === '20' && e.lane === '002', hint: 'Above the register: <strong>Register → Lane 002</strong>. Sign on (<kbd>6</kbd>, <kbd>Cshr ID #</kbd>), then <kbd>20</kbd>, <kbd>Price Check</kbd>.' },
          { text: 'Find where the change is waiting (View Log)', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S): the Local Outbox, and terminal 001 002 not reachable.' },
          { text: 'Fix the link to Lane 2', done: () => !laneData('002').networkDown, hint: 'On site: the cable or switch port for that register. Here: ⚙ Trainer → <strong>Network: Lane 002</strong> → Restore.' },
          { text: 'Get the change and the sales moving', done: () => { const d = laneData('002'), p = d.posDb.plus.find(x => x.plu === '20'); return !!p && Math.abs(p.price - 4.99) < 0.001 && !d.posOutbox.length; }, hint: 'L-BOSS → File: View Polling Status → <strong>Communicate Now</strong> delivers the Local Outbox and collects the Outbox.' },
          { text: 'Prove it on Lane 2: Price Check PLU 20 shows $4.99', on: e => e.type === 'price_check' && e.plu === '20' && e.lane === '002' && Math.abs((findPlu('20') || {}).price - 4.99) < 0.001, hint: 'Back at Lane 002: <kbd>20</kbd>, <kbd>Price Check</kbd>.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Lane 2 had lost its link to the office, so its copy of the new price waited in the L-BOSS Local Outbox and its sales stayed in its Outbox.', ok: true, why: 'Right. L-BOSS sends to every lane; each lane gets its copy only when polling can reach it.' },
          { t: 'The new price was never sent.', ok: false, why: 'It was sent: Lane 1 got it straight away. View Log showed the copy for Lane 2 waiting in the Local Outbox.' },
          { t: 'Lane 2 needed a Price Modify.', ok: false, why: 'Price Modify changes one sale. The item price comes from L-BOSS.' } ] } ],
        debrief: { did: ['Compared the two lanes, found the Lane 2 copy waiting in the Local Outbox, restored the link and proved the price on Lane 2.'], matters: 'One lane right and one wrong → the change was sent; look at what is different about the wrong lane. View Log → Status lists each terminal.', mistake: 'Sending the price again from L-BOSS: it only adds another copy to the Local Outbox until the lane is reachable.', real: 'Each register has its own Inbox and Outbox. View Log → Status lists them per terminal (001 001, 001 002).' }
      },
      {
        id: '5b.2', title: 'Nothing has polled since this morning', minutes: 7, kind: 'ticket', fade: 2, views: ['lboss', 'lpos'],
        ticket: { from: 'Store owner, by phone', priority: 'High', text: 'The office report has not moved since about nine this morning. Both lanes are ringing fine and the network light is on.' },
        why: 'The goals are hidden. Follow the sales from the lanes to the office and find where they stop.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); withLane('001', () => seedLaneSales(3, false)); withLane('002', () => seedLaneSales(2, false)); state.pollingStopped = true; state.pollingLog.unshift('09:02:11.410 Quit polling: polling stopped by the user'); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get both lanes\' sales into L-BOSS and prove nothing is missing.', steps: [
          { text: 'Find where the sales are (View Log → Status (S))', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'L-BOSS → View Log → <strong>Status</strong> (S): both lanes reachable, sales in both register Outboxes.' },
          { text: 'Check the polling program', on: e => e.type === 'lboss_screen' && e.sub === 'polling', hint: 'L-BOSS → File: <strong>View Polling Status</strong>. What does the Status column say?' },
          { text: 'Start polling again', done: () => !state.pollingStopped, hint: 'Polling viewer → <strong>Start All</strong>. Closing and launching L-BOSS again also restarts it (PG §13.4.3).' },
          { text: 'Get the waiting sales in', done: () => LANE_IDS.every(id => !laneData(id).posOutbox.length), hint: '<strong>Communicate Now</strong> collects them at once.' },
          { text: 'Prove it: View Log → Check (Ck) shows no difference', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck' && ckDiffTotal() < 0.005, hint: 'View Log → <strong>Check</strong> (Ck): $ Difference $0.00 on both terminals.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Someone used Quit polling, so L-BOSS stopped collecting sales from every lane.', ok: true, why: 'Right. The lanes and the network were fine; the Polling viewer said Stopped.' },
          { t: 'The network to the lanes was down.', ok: false, why: 'View Log → Status (S) showed both lanes reachable. Only the collecting had stopped.' },
          { t: 'The lanes were not saving their sales.', ok: false, why: 'The sales were in the register Outboxes, waiting to be collected.' } ] } ],
        debrief: { did: ['Followed the sales to the register Outboxes, found polling stopped, restarted it and checked Ck.'], matters: 'Every lane stuck at once points at the office side (polling, L-BOSS), not at one lane.', mistake: 'Restarting the lane PCs: they were fine, and it loses time on a busy morning.', real: 'If polling stops again by itself, note the time and escalate: something on the server is stopping it.' }
      },
      {
        id: '5b.3', title: 'Unprocessed is flashing', minutes: 7, kind: 'ticket', fade: 2, views: ['lboss'],
        ticket: { from: 'Assistant manager, by phone', priority: 'Normal', text: 'There is an orange "Unprocessed" button flashing on the L-BOSS screen since the price files came in this morning. What do we do?' },
        why: 'Read what L-BOSS says before you press anything. Then decide what is yours to fix.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.unprocessed = [{ name: 'SALEPRICE.csv', reason: 'File was in use by another program during the import', retryOk: true }, { name: 'PRICES.csv', reason: 'Line 4: price field is not a number', retryOk: false }]; state.urgentMsgs = ['Import errors in SALEPRICE.csv (file was in use by another program during the import). File moved to Unprocessed.', 'Import errors in PRICES.csv (line 4: price field is not a number). File moved to Unprocessed.']; currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Get the good file imported and deal with the one that cannot be.', steps: [
          { text: 'Read why the files failed (View Log → Urgent message (U))', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'The red <strong>⚠ Urgent Message</strong> button, or View Log → <strong>Urgent message</strong> (U).' },
          { text: 'Find the files (View Log → Status (S))', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'The orange <strong>⚠ Unprocessed</strong> button, or View Log → <strong>Status</strong> (S) → Unprocessed.' },
          { text: 'Reprocess the files', on: e => e.type === 'reprocess', hint: 'View Log → Status (S) → Unprocessed → <strong>Reprocess Files</strong>.' },
          { text: 'Decide about the file that came back', confirm: 'Escalate PRICES.csv to whoever sent it', on: e => e.type === 'lesson_confirm', hint: 'A file that fails again has a bad line. Whoever made it has to fix it and send it again.' },
          { text: 'Log the urgent messages in the ticket, then delete them', on: e => e.type === 'urgent_deleted' && !state.urgentMsgs.length && L.done.includes(2), hint: 'The store routine for an urgent message: log it, take action, then delete it. After Reprocess, write the messages in the ticket, then <strong>X Delete</strong> each one in View Log → <strong>Urgent message</strong> (U).' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'SALEPRICE.csv was only locked during the import, so Reprocess fixed it. PRICES.csv has a bad line, so it came back and has to be fixed at the source.', ok: true, why: 'Right: reprocess once; if a file comes back, read why and escalate.' },
          { t: 'Both files were bad.', ok: false, why: 'SALEPRICE.csv imported as soon as it was reprocessed: it had only been in use.' },
          { t: 'Delete the Unprocessed files to stop the flashing.', ok: false, why: 'Then the prices in them are lost and nobody knows. Escalate instead.' } ] } ],
        debrief: { did: ['Read the urgent messages, reprocessed the files and escalated the one with a bad line, then logged and deleted the urgent messages.'], matters: 'Reprocess fixes timing problems (a file in use). It cannot fix a bad file.', mistake: 'Opening the store\'s price file and editing it yourself: it belongs to whoever sends it.', real: 'On site you right-click Unprocessed in View Log → Status → Reprocess (PG §13.1.1).' }
      },
      {
        id: '5b.4', title: 'The report does not match the registers', minutes: 8, kind: 'ticket', fade: 3, views: ['lboss', 'lpos'],
        ticket: { from: 'Store owner, by email', priority: 'Normal', text: 'Lane 1\'s tape says it took more today than the L-BOSS sales report shows. L-BOSS was closed for a backup around lunch.' },
        why: 'No store status chips: use what L-BOSS gives you to compare the lanes with the office.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); withLane('001', () => { seedLaneSales(3, false); state.posOutbox = []; }); state.normalMsgs.unshift('12:31:07 Polling 001 001: 3 file(s) collected; posting stopped (L-BOSS closed for FileMaint).'); currentViewLogTab = 'N'; saveState(); renderStoreBar(); },
        solo: { goal: 'Make L-BOSS agree with Lane 1 for today.', steps: [
          { text: 'Compare L-BOSS with the lanes (View Log → Check (Ck))', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck', hint: 'View Log → <strong>Check</strong> (Ck): the $ Difference per terminal.' },
          { text: 'Check nothing is still waiting on the lanes (View Log → Status (S))', on: e => e.type === 'viewlog_tab' && e.tab === 'S', hint: 'Both register Outboxes are empty: the sales were collected, so they are not lost on the lane.' },
          { text: 'Reprocess the day for Lane 1', on: e => e.type === 'reprocess_day' && e.lane === '001' && e.count > 0, hint: 'View Log → Check (Ck) → <strong>Reprocess day</strong> on 001 001.' },
          { text: 'Prove it: Ck shows no difference', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck' && ckDiffTotal() < 0.005 }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The sales were collected, but L-BOSS stopped posting them when it was closed for the backup, so Ck showed a difference until the day was reprocessed.', ok: true, why: 'Right. Ck compares each lane with what L-BOSS posted; the difference should be zero.' },
          { t: 'The sales were still in the Lane 1 Outbox.', ok: false, why: 'View Log → Status (S) showed the Outbox empty: polling had collected them.' },
          { t: 'A cashier voided the sales.', ok: false, why: 'The lane journal still has them; voided sales would not be on the tape either.' } ] } ],
        debrief: { did: ['Used Ck to find the difference, ruled out the Outbox, reprocessed the day and checked Ck again.'], matters: 'The Ck difference should be zero. If it is not, find out whether sales are waiting (S) or were missed (reprocess).', mistake: 'Telling the owner the sales are lost: the lane journal still had every one.', real: 'View Log → Check icon; reprocess the day when the difference is not zero (PG §13.1.1).' }
      },
      {
        id: '5b.5', title: 'The weekly prices are only on Lane 1', minutes: 9, kind: 'ticket', fade: 3, views: ['lboss', 'lpos'],
        ticket: { from: 'Store manager, by phone', priority: 'Normal', text: 'The office sent this week\'s prices this morning: salad dressing $2.99 and bananas $0.59. Lane 1 has them. Lane 2 still rings the old prices, and it is online and ringing fine.' },
        why: 'No store status chips. Lane 2 is reachable and running, so look at what L-BOSS recorded about the files it sent.',
        setup: () => {
          presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['4', '12'] });
          state.loLog = state.loLog.filter(x => !/^FAILED/.test(x.status));
          [['4', 2.99], ['12', 0.59]].forEach(([id, pr]) => { state.lbossDb.plus.find(x => x.plu === id).price = pr; });
          withLane('002', () => { state.lane.failNext = 'file incomplete, could not be processed'; });
          addMailslot('@EXEC(SQL=Deploy_POS_chg) started'); sendToAllLanes(makePackage('all', { allPlus: clone(state.lbossDb.plus), allOps: clone(state.lbossDb.ops), allClients: clone(state.lbossDb.clients), cashCompulsory: false, flags: [] })); currentViewLogTab = 'N'; loViewIdx = 2; saveState(); renderLposAll(); renderStoreBar();
        },
        solo: { goal: 'Get this week\'s prices onto Lane 2 and prove it.', steps: [
          { text: 'Check the price on Lane 2 (Price Check PLU 12)', on: e => e.type === 'price_check' && e.plu === '12' && e.lane === '002', hint: 'Above the register: <strong>Register → Lane 002</strong>. Sign on, then <kbd>12</kbd>, <kbd>Price Check</kbd>.' },
          { text: 'Find the file Lane 2 could not process (View Log → Log (Lo), view 2)', on: e => e.type === 'viewlog_tab' && e.tab === 'Lo' && e.view === 2, hint: 'L-BOSS → View Log → press <strong>Log</strong> (Lo) until it says <strong>View 2</strong>: files a register received but could not process.' },
          { text: 'Follow only errors in View Internal Process', done: () => currentLbossSub === 'vip' && vipShow.Errors && !vipShow.MailSlot && !vipShow.EJ && !vipShow.Commands, hint: 'L-BOSS → File: <strong>View Internal Process</strong> → <strong>View</strong> menu: untick MailSlot, EJ and Commands, keep <strong>Errors</strong> ticked. The PG suggests following one type of process to find communication problems.' },
          { text: 'Send the changes again', done: () => { const d = laneData('002'); return [['4', 2.99], ['12', 0.59]].every(([id, pr]) => { const p = d.posDb.plus.find(x => x.plu === id); return p && Math.abs(p.price - pr) < 0.001; }); }, hint: 'L-BOSS → Tasks → <strong>Deploy all changes</strong>. Lane 2 is reachable, so the new copy goes straight in.' },
          { text: 'Prove it on Lane 2: Price Check PLU 12 shows $0.59', on: e => e.type === 'price_check' && e.plu === '12' && e.lane === '002' && Math.abs((findPlu('12') || {}).price - 0.59) < 0.001, hint: 'Back at Lane 002: <kbd>12</kbd>, <kbd>Price Check</kbd>.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Lane 2 received the price file but could not process it, so nothing changed there. Lo view 2 listed it; sending the changes again fixed it.', ok: true, why: 'Right. Each file a lane gets is confirmed or failed back to L-BOSS; the failures are in Lo, view 2 (PG §13.1.1).' },
          { t: 'Lane 2 was offline, so the file waited in the Local Outbox.', ok: false, why: 'Lane 2 was online and ringing. The file reached it; the register could not process it.' },
          { t: 'The L-POS program on Lane 2 was closed.', ok: false, why: 'Then the file would wait in its Inbox with no status: that is Lo, view 1. View 2 means it was received and failed.' } ] } ],
        debrief: { did: ['Proved the old price on Lane 2, found the failed file in Lo view 2, followed the errors in View Internal Process and sent the changes again.'], matters: 'Lo has three views: sent with no status back (the lane has not taken the file yet), received but failed at the register, and every file for 30 days.', mistake: 'Typing the prices into Lane 2 by hand: the next deploy from L-BOSS overwrites them, and the office never knows the file failed.', real: 'The exact Lo screen and viewer lines on your site may differ from the trainer: the file names and error wording here are illustrative.' }
      }
    ]
  },
  {
    id: 'M6', num: 6, title: 'Configuration (stretch)', blurb: 'PosSetup, the scanner table and security levels: settings that change how every lane works, and one ticket where a setting was the fault.', stretch: true, missions: ['m5', 'm6', 'm12'],
    lessons: [
      {
        id: '6.1', title: 'Make cash exact (Compulsory tender)', minutes: 6, kind: 'sim', views: ['tools', 'lpos'], keys: M4_KEYS,
        why: 'PosSetup decides how the keys work on every lane (PG §6). With Compulsory tender on Cash, the cashier must type the amount the customer handed over; [Cash] on its own is refused. A PosSetup change reaches the lanes only when you deploy it.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); currentTool = 'possetup'; saveState(); },
        steps: [
          { text: 'In <strong>Pos-Setup</strong>, under <strong>Cash (101) Function Properties</strong>, tick <strong>Compulsory tender</strong>.', target: '#ps-compulsory', on: e => e.type === 'possetup' && e.key === 'compulsory' && e.on, show: ['#ps-compulsory'], hint: 'The tick box is the first thing in the Cash (101) frame.', tick: 'Saved in PosSetup. The lanes do not have it yet.' },
          { text: 'Send it to the lanes: click <strong>Deploy All Changes</strong>.', target: '#ps-deploy', on: e => e.type === 'deploy_applied' && e.compulsory, show: ['#ps-deploy'], hint: 'The button is under the tick box. Deploy all changes sends PosSetup changes too (DG §5.4).', tick: 'Both lanes have the new setting.' },
          { text: 'Test it on <strong>L-POS</strong>: ring <kbd>1</kbd> <kbd>PLU</kbd>, press <kbd>Sub Total</kbd>, then press <kbd>Cash</kbd> with no amount. The lane refuses it.', target: '#lesson-screen-lpos', on: e => e.type === 'compulsory_blocked', show: ['#lesson-screen-lpos', 'key:1', 'key:PLU', 'key:Sub Total', 'key:Cash'], hint: 'Switch to the L-POS tab. No amount before [Cash] is the point of the test.', tick: 'Refused: the cashier must enter the amount.' },
          { text: 'Close the message. The customer hands over a $5 bill: press <kbd>$5</kbd>, which enters the amount and the tender together.', target: 'key:$5', on: e => e.type === 'sale_complete' && e.methods.includes('CASH'), show: ['key:$5'], hint: 'The bill keys ($5, $10, $20, $50) are next to [Cash]. Each one is cash with the amount already entered.' }
        ],
        solo: { goal: 'A store wants the old way back. Turn Compulsory tender off, send it to the lanes, and prove [Cash] with no amount works again.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.cashCompulsoryTender = true; LANE_IDS.forEach(id => withLane(id, () => { state.posDb.cashCompulsoryTender = true; })); currentTool = 'possetup'; saveState(); },
          steps: [ { text: 'Compulsory tender unticked in Pos-Setup', on: e => e.type === 'possetup' && e.key === 'compulsory' && !e.on },
            { text: 'Sent to the lanes', on: e => e.type === 'deploy_applied' && !e.compulsory },
            { text: 'A cash sale paid with [Cash] and no amount', on: e => e.type === 'sale_complete' && e.methods.includes('CASH') && Math.abs(e.change) < 0.005 } ] },
        debrief: { did: ['Changed a PosSetup property, deployed it to both lanes, and tested it on the lane.'], matters: 'A PosSetup change affects every cashier on every lane. Test it on a lane straight after, and tell the store what changed.', mistake: 'Ticking the box and not deploying: the lanes keep working the old way, and the store thinks the change failed.', real: 'Apply Immediately updates only the lane you are on. Use Deploy all changes for the whole store.' }
      },
      {
        id: '6.2', title: 'Scanner table: a barcode with a prefix', minutes: 6, kind: 'sim', views: ['lpos', 'tools'], keys: M2_KEYS,
        why: 'Some scanners send extra characters. The soup can prints 064890576007, but the scanner sends A06489057600 and the lane says it is not on file. The Scanner Definition Table tells L-POS which part to throw away (1-Key, black) and which part is the PLU (2-PLU, red).',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); Object.assign(state.scannerRules[0], { keyLen: 0, pluStart: 0, pluLen: 0 }); currentTool = 'scanner'; saveState(); },
        steps: [
          { text: 'On <strong>L-POS</strong>, scan the soup: click <strong>Raw A06489057600</strong> under Quick Hand-Scan. The lane does not find it.', target: `[onclick="processBarcodeScan('A06489057600')"]`, on: e => e.type === 'plu_not_found' && /^A0/i.test(e.code), show: [`[onclick="processBarcodeScan('A06489057600')"]`], hint: 'Quick Hand-Scan is the row of buttons above the register.', tick: 'Not on file: the "A0" in front stops the lookup.' },
          { text: 'Close the message and open the <strong>PosSetup &amp; Tools</strong> tab (Scanner Definition Table). Mark <strong>A0</strong> with <strong>1-Key</strong> (black, thrown away).', target: '#sc-key', on: e => e.type === 'scanner_rule' && e.mark === 'key', show: ['#lesson-screen-tools', '#sc-key'], hint: 'Switch to the PosSetup & Tools tab. The 1-Key button is under the barcode.' },
          { text: 'Mark <strong>6489057600</strong> with <strong>2-PLU</strong> (red, the item number).', target: '#sc-plu', on: e => e.type === 'scanner_rule' && e.mark === 'plu', show: ['#sc-plu'], hint: 'The 2-PLU button is next to 1-Key.' },
          { text: 'Click <strong>▶ Test Rule</strong>.', target: '#sc-test', on: e => e.type === 'scanner_test' && e.ok, show: ['#sc-test'], hint: 'Test Rule checks Line 1 against the raw barcode.', tick: 'Match: "A0" thrown away, 6489057600 looked up.' },
          { text: 'Back on <strong>L-POS</strong>, scan the soup again.', target: `[onclick="processBarcodeScan('A06489057600')"]`, on: e => lineOf(e, l => l.plu === '6489057600'), show: ['#lesson-screen-lpos', `[onclick="processBarcodeScan('A06489057600')"]`], hint: 'Raw A06489057600 under Quick Hand-Scan.' }
        ],
        solo: { goal: 'The rule was lost when the scanner table was reset. Set it up again and ring the soup by scanning it.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); Object.assign(state.scannerRules[0], { keyLen: 0, pluStart: 0, pluLen: 0 }); currentTool = 'scanner'; saveState(); },
          steps: [ { text: 'A0 marked 1-Key', on: e => e.type === 'scanner_rule' && e.mark === 'key' },
            { text: '6489057600 marked 2-PLU', on: e => e.type === 'scanner_rule' && e.mark === 'plu' },
            { text: 'The scanned soup rings on L-POS', on: e => lineOf(e, l => l.plu === '6489057600') } ] },
        debrief: { did: ['Saw a scanned barcode fail, marked the prefix and the PLU in the Scanner Definition Table, and scanned it again.'], matters: '"It rings when I type it but not when I scan it" is usually the scanner table, not the item.', mistake: 'Adding a second item with the A0 number: it rings, but sales and prices are now split across two items.', real: 'Scanner settings can be shared by every lane (group PAL) or set for one group of lanes in PosSetup → Groups (PG p.23–24). Check which group a lane uses before you change it.' }
      },
      {
        id: '6.3', title: 'Security levels', minutes: 7, kind: 'sim', views: ['lboss'],
        why: 'Every L-BOSS user has a level from 0 to 7, and every screen has the level needed to see it (Access) and to change it (Modify) (PG §6). Here anyone from level 2 can change items, so cashiers have been changing prices.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.securityRules.Items.modify = 2; lessonResetItems({ plus: ['10'] }); saveState(); },
        steps: [
          { text: 'Open <strong>File: Configuration</strong>.', target: '#lb-config', on: e => e.type === 'lboss_screen' && e.sub === 'config', show: ['#lb-config'], hint: 'The File buttons are along the top of L-BOSS.' },
          { text: 'In the Security tab, set <strong>Items → Modify</strong> to <strong>5</strong> (Manager).', target: '#sec-Items-modify', on: e => e.type === 'sec_rule' && e.module === 'Items' && e.col === 'modify' && e.level === 5, show: ['fill:#sec-Items-modify=5'], hint: 'Items is the second row. Type 5 in its Modify box and press Tab.', tick: 'Only Managers (5) and up can change items now.' },
          { text: 'Test it as a lower user: <strong>File: Login/Out</strong> → <strong>Level 3: Clerk</strong>.', target: '#lb-login', on: e => e.type === 'lboss_login' && e.level === 3, show: ['#lb-login', `[onclick="setLbossLogin(3,'Clerk')"]`], hint: 'Login/Out is in the File buttons.' },
          { text: 'Go to <strong>Maintenance → PLU</strong> and open <strong>10 - KODAK FILM</strong>. The Clerk cannot change it.', target: '[data-lboss="maint"]', on: e => e.type === 'sec_blocked', show: ['[data-lboss="maint"]', `[onclick="loadPluEdit('10')"]`], hint: 'Maintenance is in the left menu; the PLU list is on the left of the PLU tab.', tick: 'Blocked: the rule works.' },
          { text: 'Sign back in as <strong>Level 7: Programmer</strong> before you leave the PC.', target: '#lb-login', on: e => e.type === 'lboss_login' && e.level === 7, show: ['#lb-login', `[onclick="setLbossLogin(7,'Programmer')"]`], hint: 'File: Login/Out again.' }
        ],
        solo: { goal: 'The owner wants only Owners (6) and up to change items. Set it, prove a Manager (5) is blocked, and sign back in as Programmer.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); saveState(); },
          steps: [ { text: 'Items Modify set to 6', on: e => e.type === 'sec_rule' && e.module === 'Items' && e.col === 'modify' && e.level === 6 },
            { text: 'Signed in as a Manager (5)', on: e => e.type === 'lboss_login' && e.level === 5 },
            { text: 'The Manager is blocked from changing an item', on: e => e.type === 'sec_blocked' && state.lbossLevel === 5 },
            { text: 'Signed back in as Programmer (7)', on: e => e.type === 'lboss_login' && e.level === 7 } ] },
        debrief: { did: ['Raised the level needed to change items, tested it as a lower user, and signed back in.'], matters: 'A security change is only done when you have tested it with a user who should be blocked.', mistake: 'Testing while signed in as Programmer: level 7 passes every rule, so the test proves nothing.', real: 'Never leave the office PC signed in at a lower level the store did not ask for, and never at Programmer when you leave.' }
      },
      {
        id: '6.4', title: 'Cashiers cannot take cash', minutes: 7, kind: 'ticket', fade: 2, views: ['lpos', 'tools', 'lboss'], keys: M4_KEYS,
        ticket: { from: 'Store manager', priority: 'High', text: 'Since this morning every cash sale says "Compulsory Tender Active" when the cashier presses Cash. They have to type the amount every time and the lines are long. We did not change anything.' },
        why: 'The goals are hidden. Make the fault happen, find the setting, fix it for the whole store and test it.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.cashCompulsoryTender = true; LANE_IDS.forEach(id => withLane(id, () => { state.posDb.cashCompulsoryTender = true; })); addMailslot('PosSetup: Cash (101) Compulsory tender = Yes, deployed by MGR2'); currentTool = 'keyrdr'; saveState(); },
        solo: { goal: 'Cash with no amount works again on every lane.', steps: [
          { text: 'See the fault on the lane', on: e => e.type === 'compulsory_blocked', hint: 'Ring an item on L-POS, [Sub Total], then [Cash] with no amount.' },
          { text: 'Find and change the setting', on: e => e.type === 'possetup' && e.key === 'compulsory' && !e.on, hint: 'PosSetup &amp; Tools → <strong>Pos-Setup</strong> → Cash (101) → Compulsory tender.' },
          { text: 'Send it to every lane', on: e => e.type === 'deploy_applied' && !e.compulsory, hint: '<strong>Deploy All Changes</strong>. Apply Immediately fixes only the lane you are on.' },
          { text: 'Test it: [Cash] with no amount', on: e => e.type === 'sale_complete' && e.methods.includes('CASH') && Math.abs(e.change) < 0.005, hint: 'Ring an item, [Sub Total], then [Cash] with nothing typed.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'Compulsory tender had been turned on for Cash in PosSetup and deployed to the lanes.', ok: true, why: 'Right. The message names the setting, and the lanes were doing what PosSetup told them.' },
          { t: 'The lane\'s cash drawer was not connected.', ok: false, why: 'The drawer would not stop the sale with that message; the lane refused a tender with no amount.' },
          { t: 'The cashier did not have the right security level.', ok: false, why: 'Security levels are for L-BOSS users; this message comes from a PosSetup property.' } ] } ],
        debrief: { did: ['Made the fault happen, found the PosSetup property, deployed the fix and tested it.'], matters: '"We did not change anything" often means someone else did. The L-BOSS Mailslot and View Log show what was deployed and when.', mistake: 'Using Apply Immediately on one lane: the other lane still refuses cash with no amount.', real: 'Before you turn a setting back, ask the manager whether someone wanted it on. Some stores use Compulsory tender on purpose.' }
      }
    ]
  },
  {
    id: 'M7', num: 7, title: 'Reports and maintenance (stretch)', blurb: 'Report SQL, command files, the demo-limit reset (demo/training installs only) and FileMaint (Paradox installs only), with one ticket.', stretch: true, missions: ['m4'],
    lessons: [
      {
        id: '7.1', title: 'Look up data with a report query', minutes: 5, kind: 'sim', views: ['lboss'],
        why: 'The Report & SQL editor reads the L-BOSS tables directly: items (POS_TAB), cashiers (CLK_TAB) and item movement (RPT_ITM_S). Testing a query changes nothing. The golden rule: never edit a default report; right-click → New and change the copy.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); seedLaneSales(2, false); runPollingCycle(false); saveState(); },
        steps: [
          { text: 'Open <strong>Report &amp; SQL Editor</strong>.', target: '[data-lboss="report"]', on: e => e.type === 'lboss_screen' && e.sub === 'report', show: ['[data-lboss="report"]'], hint: 'It is in the left menu of L-BOSS.' },
          { text: 'Run the query that lists the items: <code>SELECT F01, F02 FROM POS_TAB</code> → <strong>Test Query</strong>.', target: '#sql-test', on: e => e.type === 'sql_test' && e.table === 'POS_TAB', show: ['fill:#sql-box=SELECT F01, F02 FROM POS_TAB', '#sql-test'], hint: 'The query is already in the box. Click Test Query.', tick: 'F01 is the item number, F02 the description. Prices are in PRICE_TAB (F30).' },
          { text: 'Now see what sold today: query <code>RPT_ITM_S</code> (pick it in the list) and <strong>Test Query</strong>.', target: '#sql-preset', on: e => e.type === 'sql_test' && e.table === 'RPT_ITM_S', show: ['fill:#sql-box=SELECT F01, F02, F64, F65 FROM RPT_ITM_S', '#sql-test'], hint: 'Pick RPT_ITM_S in the drop-down above the box, then Test Query.', tick: 'F64 is the quantity sold, F65 the amount.' },
          { text: 'Find the cashiers on file: query <code>CLK_TAB</code> and <strong>Test Query</strong>.', target: '#sql-preset', on: e => e.type === 'sql_test' && e.table === 'CLK_TAB', show: ['fill:#sql-box=SELECT F1185, F1127, F1126 FROM CLK_TAB', '#sql-test'], hint: 'CLK_TAB is the cashier (operator) table.' }
        ],
        solo: { goal: 'A manager asks which items sold today and who the cashiers are. Show both with queries.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); seedLaneSales(3, false); runPollingCycle(false); saveState(); },
          steps: [ { text: 'Item movement (RPT_ITM_S) shown', on: e => e.type === 'sql_test' && e.table === 'RPT_ITM_S' },
            { text: 'Cashiers (CLK_TAB) shown', on: e => e.type === 'sql_test' && e.table === 'CLK_TAB' } ] },
        debrief: { did: ['Ran test queries on items, item movement and cashiers in the Report & SQL editor.'], matters: 'A quick query answers "did it sell?" or "is that cashier on file?" without changing anything.', mistake: 'Editing a default report to answer one question: the next update replaces it, or the store loses the report it relied on.' }
      },
      {
        id: '7.2', title: 'Reset the demo limit', minutes: 6, kind: 'sim', views: ['lboss', 'lpos'],
        why: 'Demo and training installs only. A demo licence stops posting sales after $100. In Module 2 you escalated it; here is the reset: run Report_Blank.sql, then Deploy all changes, then let polling bring the waiting sales in (DG §6.1).',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.demoMode = true; state.demoSalesTotal = 100.84; markFlag('demoLimitHit'); seedLaneSales(2, false); state.urgentMsgs.push('DEMO LIMIT: posting stopped at $100.00 (demo licence).'); saveState(); renderStoreBar(); },
        steps: [
          { text: 'Open <strong>File: Execute Command File</strong>.', target: '#lb-exec', on: e => e.type === 'lboss_screen' && e.sub === 'exec', show: ['#lb-exec'], hint: 'The File buttons are along the top of L-BOSS.' },
          { text: 'Open <strong>Report_Blank.sql</strong>: select it and click <strong>Open</strong> (or double-click it).', target: '#exec-Report_Blank', on: e => e.type === 'sql_exec' && e.file === 'Report_Blank.sql', show: ['#exec-Report_Blank', '#exec-open'], hint: 'The Open dialog starts in the Office folder, where the command files are.', tick: 'Report totals are back at $0.00.' },
          { text: 'Open <strong>Events/Tasks</strong> and run <strong>Deploy all changes</strong>.', target: '[data-lboss="tasks"]', on: e => e.type === 'deploy_applied' && e.kind === 'all', show: ['[data-lboss="tasks"]', '#lb-deploy-all'], hint: 'Events/Tasks is in the left menu; the Deploy all changes row has an Execute button.' },
          { text: 'Get the waiting sales in: <strong>File: View Polling Status → Communicate Now</strong>.', target: '#lb-polling-menu', done: () => !state.posOutbox.length && state.demoSalesTotal > 0, show: ['#lb-polling-menu', '#lb-comm-now'], hint: 'Communicate Now collects them at once.' }
        ],
        solo: { goal: 'Another demo store hit the limit. Reset it and get its sales posted.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.demoMode = true; state.demoSalesTotal = 102.15; markFlag('demoLimitHit'); seedLaneSales(3, false); saveState(); renderStoreBar(); },
          steps: [ { text: 'Report_Blank.sql executed', on: e => e.type === 'sql_exec' && e.file === 'Report_Blank.sql' },
            { text: 'Deploy all changes', on: e => e.type === 'deploy_applied' && e.kind === 'all' },
            { text: 'The waiting sales posted', done: () => !state.posOutbox.length && state.demoSalesTotal > 0 } ] },
        debrief: { did: ['Ran Report_Blank.sql, deployed, and saw the waiting sales post.'], matters: 'The reset blanks the report totals. Only do it on a demo or training install, never at a live store.', mistake: 'Running Report_Blank.sql at a store with a real licence: its report history is gone.', real: 'A live store that hits a "$100" message has a licence problem. Escalate; do not reset.' }
      },
      {
        id: '7.3', title: 'FileMaint: close L-BOSS first', minutes: 5, kind: 'sim', views: ['tools', 'lboss'],
        why: 'Paradox installs only. FileMaint backs up, re-indexes, packs and restores the L-BOSS tables. Re-Index, Pack and Restore need the tables free, so L-BOSS must be closed first, and you always back up before.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); currentTool = 'possetup'; saveState(); },
        steps: [
          { text: 'In <strong>PosSetup &amp; Tools</strong>, open <strong>FileMaint.exe</strong>.', target: '[data-tool="filemaint"]', on: e => e.type === 'tool_tab' && e.tab === 'filemaint', show: ['[data-tool="filemaint"]'], hint: 'The tool buttons are along the top of PosSetup & Tools.' },
          { text: 'Always first: click <strong>Backup</strong>.', target: '#fm-backup', on: e => e.type === 'filemaint' && e.op === 'Backup', show: ['#fm-backup'], hint: 'Backup is the first button.' },
          { text: 'Close the message and try <strong>Re-Index</strong> while L-BOSS is running.', target: '#fm-reindex', on: e => e.type === 'filemaint' && e.op === 'Re-Index' && !e.ok, show: ['#fm-reindex'], hint: 'The status line says L-BOSS is still running.', tick: 'Table Busy: L-BOSS has the tables open.' },
          { text: 'Close the message and click <strong>Close L-BOSS</strong>.', target: '#fm-lboss', on: e => e.type === 'lboss_open' && !e.open, show: ['#fm-lboss'], hint: 'The button next to Pack closes and launches L-BOSS.' },
          { text: 'Run <strong>Re-Index</strong> again.', target: '#fm-reindex', on: e => e.type === 'filemaint' && e.op === 'Re-Index' && e.ok, show: ['#fm-reindex'], hint: 'It works now that the tables are free.' },
          { text: 'Close the message and launch L-BOSS again, so polling starts.', target: '#fm-lboss', on: e => e.type === 'lboss_open' && e.open, show: ['#fm-lboss'], hint: 'Polling does not run while L-BOSS is closed (5b).' }
        ],
        solo: { goal: 'The store manager asked for a Pack tonight. Do it safely and leave L-BOSS running.',
          setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); currentTool = 'filemaint'; saveState(); },
          steps: [ { text: 'Backup', on: e => e.type === 'filemaint' && e.op === 'Backup' && e.ok },
            { text: 'Pack completed', on: e => e.type === 'filemaint' && e.op === 'Pack' && e.ok },
            { text: 'L-BOSS running again', on: e => e.type === 'lboss_open' && e.open } ] },
        debrief: { did: ['Backed up, closed L-BOSS, re-indexed, and launched L-BOSS again.'], matters: 'Maintenance on open tables fails or damages them, and a closed L-BOSS collects no sales.', mistake: 'Forgetting to launch L-BOSS again: the next morning nothing has polled (ticket 5b.2).', real: 'Do maintenance after hours, and only on installs that use Paradox tables. SQL installs use their own tools.' }
      },
      {
        id: '7.4', title: 'The demo store stopped at $100', minutes: 8, kind: 'ticket', fade: 3, views: ['lboss', 'lpos'],
        ticket: { from: 'Training centre', priority: 'Normal', text: 'Our classroom store (a demo install) shows the same report total all afternoon, and Urgent Message is flashing. The students keep ringing sales.' },
        why: 'The goals and the Trainer store chips are hidden. This is a demo install, so the reset is allowed. Prove nothing is missing when you finish.',
        setup: () => { presetStore({ signedIn: true }); resetStoreQueues(); state.demoMode = true; state.demoSalesTotal = 101.27; markFlag('demoLimitHit'); withLane('001', () => seedLaneSales(2, false)); withLane('002', () => seedLaneSales(1, false)); state.urgentMsgs.push('DEMO LIMIT: posting stopped at $100.00 (demo licence).'); saveState(); renderStoreBar(); },
        solo: { goal: 'Every sale from both lanes posted, and Ck shows no difference.', steps: [
          { text: 'Read the Urgent message', on: e => e.type === 'viewlog_tab' && e.tab === 'U', hint: 'View Log → <strong>Urgent message</strong> (U).' },
          { text: 'Reset the report totals', on: e => e.type === 'sql_exec' && e.file === 'Report_Blank.sql', hint: 'File: Execute Command File → <strong>Report_Blank.sql</strong>.' },
          { text: 'Deploy all changes', on: e => e.type === 'deploy_applied' && e.kind === 'all', hint: 'Events/Tasks → <strong>Deploy all changes</strong>.' },
          { text: 'Both lanes\' sales posted', done: () => LANE_IDS.every(id => !laneData(id).posOutbox.length) && state.demoSalesTotal > 0, hint: 'Polling → <strong>Communicate Now</strong>.' },
          { text: 'Prove it: Ck shows no difference', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck' && ckDiffTotal() < 0.005, hint: 'View Log → <strong>Check</strong> (Ck).' },
          { text: 'Log the Urgent message in the ticket, then delete it', on: e => e.type === 'urgent_deleted' && !state.urgentMsgs.length && L.done.includes(1), urgentAfter: 1, hint: 'Once the reset is done: write the message in the ticket, then <strong>X Delete</strong> it in View Log → <strong>Urgent message</strong> (U). Log it, take action, then delete it.' }
        ] },
        quiz: [ { q: 'What was wrong?', options: [
          { t: 'The demo licence stopped posting at $100; Report_Blank.sql and Deploy all changes reset it.', ok: true, why: 'Right. The lanes kept the sales in their Outboxes until posting could start again.' },
          { t: 'Polling had been stopped.', ok: false, why: 'Polling was running; L-BOSS refused to post past the demo limit.' },
          { t: 'The sales were lost and had to be rung again.', ok: false, why: 'They waited in the register Outboxes. Ringing them again would count them twice.' } ] } ],
        debrief: { did: ['Read the Urgent message, reset the demo limit, deployed, and proved with Ck that every sale posted, then logged and deleted the message.'], matters: 'The same symptom at a live store is a licence fault: escalate it.', mistake: 'Having the students ring the "missing" sales again: they were never lost.' }
      }
    ]
  },
  {
    id: 'MC', num: '★', label: 'Final', title: 'Capstone', blurb: 'One shift from start to finish with no hints and the Trainer store chips off: stage the office PC, change a price, ring sales while a lane is offline, recover, and close the lane. The support track adds a second lane to rescue. Pass it to get your certificate.',
    lessons: [
      {
        id: 'CAP', title: 'A new store, from staging to close', minutes: 25, kind: 'check', fade: 3, keys: M4_KEYS, views: ['staging', 'lboss', 'lpos'],
        ticket: { from: 'Supervisor', priority: 'Capstone', text: 'A new store opens today. Stage the office PC (BackOffice, user POS, the training password, shared to Everyone, a Logi lane). Film (PLU 10) goes to $6.79 on both lanes. Lane 1 lost its network cable this morning but kept ringing: ring a film sale paid in cash, then get the lane back on the network and its sales into L-BOSS. At close, print Lane 1\'s cashier report and post the drawer declaration; the cashier counted exactly what the report shows.' },
        why: 'The capstone: a short quiz from every core module, then one practical with no hints and the trainer aids off. Pass both to finish the course.',
        setup: () => capstoneSetup(),
        solo: { goal: 'Open the store, change the film price, recover Lane 1 and close it for the night.', setup: () => capstoneSetup(), get steps() { return capstoneSteps(); } },
        debrief: { did: ['Staged a back office, changed and deployed a price, rang a sale offline, recovered the lane and closed it for the night, with no hints.'], matters: 'That is a support technician\'s day in one job. Your supervisor gets the result and the rubric on your printed report.' }
      }
    ]
  }
];
// ---------- Capstone (plan §3.5): track-aware; the support track adds a second lane to rescue ----------
function capstoneSupport() { return ((state.learner || {}).track || 'core') === 'core+support'; }
function capstoneSetup() {
  presetStore({ signedIn: true }); resetStoreQueues(); lessonResetItems({ plus: ['10'] });
  state.drawerTotals = { Cash: 150.00, Check: 0, 'MC/Visa': 0, Debit: 0, Pickups: 0, Loans: 0 }; state.bossDrawer = null; state.declarations = []; currentEntryTab = 'inv';
  if (typeof resetStagingLab === 'function') resetStagingLab();
  state.capStartInv = state.invoiceNum || 0;   // sales from here on count; kept in state so a reload mid-capstone still works
  state.networkDown = true;
  // Support track: Lane 2's L-POS program was closed with two sales still in its Outbox.
  if (capstoneSupport()) withLane('002', () => { seedLaneSales(2, false); state.lane.posRunning = false; });
  saveState(); renderLposAll(); renderStoreBar();
}
function capstoneSteps() {
  const film = id => ((laneData(id).posDb.plus.find(p => p.plu === '10') || {}).price);
  const steps = [
    { text: 'The new back office passes the Staging Lab check', on: e => e.type === 'staging_test' && e.ok },
    { text: 'Film (PLU 10) is $6.79 on both lanes', done: () => LANE_IDS.every(id => Math.abs((film(id) || 0) - 6.79) < 0.001) },
    { text: 'A film sale on Lane 1, paid in cash', on: e => e.type === 'sale_complete' && e.lane === '001' && e.plus.includes('10') && e.methods.includes('CASH') },
    { text: 'Lane 1 back on the network, and its sales in L-BOSS', done: () => !laneData('001').networkDown && !laneData('001').posOutbox.length && state.ejLog.some(r => r.inv >= (state.capStartInv || 0) && (r.items || []).some(i => i.plu === '10')) },
    { text: 'Lane 1 cashier report printed', on: e => e.type === 'lane_report' && e.kind === 'cashier' && e.ok && e.lane === '001' },
    { text: 'Drawer declaration posted, balanced', on: e => e.type === 'declaration_posted' && Math.abs(e.overShort) < 0.005 }
  ];
  if (capstoneSupport()) steps.push(
    { text: 'Support: Lane 2\'s waiting sales are in L-BOSS', done: () => laneData('002').lane.posRunning && !laneData('002').posOutbox.length },
    { text: 'Support: Ck shows no difference on either terminal', on: e => e.type === 'viewlog_tab' && e.tab === 'Ck' && ckDiffTotal() < 0.005 }
  );
  return steps;
}
// The rubric on the capstone debrief and the printed report (plan §3.5). Time is recorded, never graded.
function capstoneRubric() {
  const r = lessonResult('CAP'), quiz = typeof r.examBest === 'number' ? Math.round(r.examBest * 100) : null, tries = r.attempts || 1;
  const rows = [
    { label: 'Practical finished with no hints and the aids off', ok: !!r.done },
    { label: `Quiz across the core modules: ${quiz === null ? '–' : quiz + ' %'} (pass mark 80 %)`, ok: quiz !== null && quiz >= 80 },
    { label: tries === 1 ? 'Practical passed on the first try' : `Practical passed after ${tries} tries`, ok: tries === 1 },
    { label: r.capTrack === 'core+support' ? 'Support track: Lane 2 rescued and Ck checked' : 'Core track', ok: true }
  ];
  const grade = !r.done ? '' : (tries === 1 && quiz !== null && quiz >= 90) ? 'Pass with distinction' : 'Pass';
  return { rows, grade, minutes: r.capMinutes || null };
}
// Staging is a side quest: available any time after Module 0 (plan §3.5).
const SIDE_QUESTS = [ { id: 'S8', title: 'Staging Lab', blurb: 'Set up a back office and a lane: names, shares, ping, checklist.', view: 'staging', missions: ['m8'] } ];
