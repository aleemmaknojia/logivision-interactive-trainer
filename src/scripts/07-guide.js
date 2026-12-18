// ================== COMPLETE SEARCHABLE GUIDE TAB ==================
const GUIDE_SECTIONS = [
  {
    id: 'g-start', title: '0. Beginner Map, Demo Logins & About This Simulator',
    html: `
      <p class="u-mt0"><strong>About this simulator:</strong> it is based on the L-POS 2.x / L-BOSS 1.6 manuals (2007). Today's LogiVision screens may look different, but the ideas (lanes, back office, Inbox/Outbox, deploy) are the same.</p>
      <p><strong>Demo logins:</strong> Cashier <code>6</code> then [Cshr ID #] (Owner, no password) • Manager override <code>5</code> then [Managr ID#], password <code>5</code> • Accounts <code>1</code> (Logivision) and <code>3344556</code> (Joe Black) • PLUs <code>1–5, 10–12, 15, 20</code>.</p>
      <p><strong>Store taxes:</strong> Manitoba by default. Tax 1 = GST 5%, Tax 2 = PST 7% (charged on the price before GST). For training, every item pays both. Change the province in Settings.</p>
      <ul>
        <li><strong>L-POS keys:</strong> <code>Cshr ID #</code> sign on/off • <code>@/for</code> quantity or split price (<code>5 @/for 3 @/for 1.00 [Produce]</code>) • <code>Sub Total</code> opens the Tender Menu • <code>Error Correc</code> removes the selected line • <code>Hold &amp; Recall</code> parks a sale • <code>Price Check</code> shows a price without selling • the blue <code>L-POS</code> label opens PosSetup.</li>
        <li><strong>L-BOSS:</strong> <code>Maintenance</code> edits items, clients and operators • the green <code>Satellite</code> sends posted item changes to the lanes • <code>Price Batches</code> run promotions (the lowest active price wins) • <code>Execute Command File</code> runs SQL files such as <code>Report_Blank.sql</code> • <code>View Log</code> (U/S/N/Ck/Lo) and <code>Polling Status</code> show communication problems.</li>
        <li><strong>PosSetup &amp; tools:</strong> <code>Scanner Definition Table</code> strips scanner prefixes like <code>A0</code> • <code>Pos-Setup</code> sets tender options • <code>FileMaint</code> (Paradox only; close L-BOSS first), <code>FixSIL</code>, <code>KeyRdr</code>.</li>
        <li><strong>Trainer tools</strong> (sidebar): network up/down, demo licence, test fault. These stand in for real causes such as a cable unplugged or a licence key missing.</li>
      </ul>
      <p style="margin-bottom:0;"><button class="lv-btn lv-btn-sm" onclick="startGuidedTour(0, 'full')">Take the full software tour (10 stops)</button></p>`
  },
  {
    id: 'g-arch', title: '1. Overview, Requirements & Databases',
    html: `
      <p class="u-mt0"><strong>L-BOSS</strong> (Back Office System Software) &amp; <strong>L-POS</strong> (Front-End Register) combine SQL, proprietary <code>@</code> commands, and <strong>SIL</strong> (Standard Interchange Language, Uniform Code Council format).</p>
      <ul>
        <li><strong>Minimum Hardware:</strong> PIII 733 MHz+, 128 MB RAM+, 40 GB HDD+, <strong>High Color (16-bit)+</strong> (256 colors breaks L-POS UI), Parallel/Serial ports, NIC. Multi-store: 56k dial-up min (DSL/cable recommended).</li>
        <li><strong>Paradox (BDE):</strong> Lightweight; deleted records stay until <code>Pack</code>; crashes require <code>Re-Index</code> via <code>FileMaint.exe</code> and manual removal of leftover <code>.lck</code> files. Block size limits: <code>2048</code>=393,216 recs | <code>4096</code>=786,432 | <code>8192</code>=1,572,864 | <code>16k</code>=3,145,728 | <code>32k</code>=6,291,456.</li>
        <li><strong>MSSQL / MSDE:</strong> Server handles maintenance &amp; transaction logs automatically (no Pack/Re-Index/<code>.lck</code>). <strong>MSDE has a 2 GB limit</strong>.</li>
        <li><strong>Data Dictionary (<code>\\LBoss\\ServDic.csv</code>):</strong> Loaded at launch. <strong>NEVER modify or leave open in Excel</strong> (L-BOSS will refuse to run).</li>
        <li><strong>SIL File Example (<code>CLK_TAB.sql</code>):</strong> <code>@CREATE(CLK_TAB,CLK);</code> &rarr; <code>CREATE VIEW ...</code> &rarr; <code>INSERT INTO ...</code> &rarr; <code>@UPDATE_VIEW(ADD,CLK_TAB,CLK_TAB_Load);</code> &rarr; <code>DROP TABLE ...</code></li>
        <li><strong>Database Cleanup (<code>server.ini [TriggerDates]</code> / Cleanup Tab):</strong> <code>DaysToKeepEachTerminal=14</code>, <code>DaysToKeepOKLog=2</code>, <code>DaysToKeepAllLOG=14</code>, <code>DaysToKeepProcessed=92</code>, <code>DaysToKeepData=92</code> (weekly/monthly/yearly never deleted), <code>DaysToKeepFINdata=427</code> (365 in UI).</li>
      </ul>`
  },
  {
    id: 'g-tables', title: '2. All 55+ Database Tables',
    html: `
      <table class="lv-table">
        <tr><th>Table</th><th>Purpose</th><th>Table</th><th>Purpose</th></tr>
        <tr><td><code>Alias_tab</code></td><td>Alternate look-up codes for a PLU</td><td><code>log_tab / logs_tab</code></td><td>Backend-to-frontend message logs</td></tr>
        <tr><td><code>Bat_tab / Bati_tab</code></td><td>Price batch headers &amp; future price items</td><td><code>lvl_tab</code></td><td>Price levels (each PLU MUST have &ge;1 <code>[F126]</code>)</td></tr>
        <tr><td><code>Blk_tab</code></td><td>24 hourly period names</td><td><code>mix_tab</code></td><td>Mix and match descriptions</td></tr>
        <tr><td><code>Btl_tab</code></td><td>Bottle deposits &amp; environmental fees</td><td><code>obj_tab</code></td><td>Main item reference (1 row per PLU)</td></tr>
        <tr><td><code>Button / Formname / Forms / Functions / zone</code></td><td>PosSetup buttons, POS screens &amp; keyboards</td><td><code>param / pos_tab</code></td><td>Function flags / Register item flags (tax, scale)</td></tr>
        <tr><td><code>Can_tab</code></td><td>Reversed transactions</td><td><code>price_tab / cost_tab</code></td><td>Multi-level/target prices &amp; costs</td></tr>
        <tr><td><code>Cat_tab / Cbk_tab</code></td><td>Categories / Supplier cost breaks</td><td><code>prm_tab</code></td><td>Prompt questions attached to POS buttons</td></tr>
        <tr><td><code>Clt_tab / Clc_tab / Clf_tab / Clr_tab</code></td><td>Customers, Contacts, Shopper levels, Risk/Credit</td><td><code>rent_tab / rntt_tab</code></td><td>Rental items &amp; supplementary info</td></tr>
        <tr><td><code>Clk_tab</code></td><td>Cashier/Clerk operators</td><td><code>rpt_clk / clt / dpt / fin / hou / sub</code></td><td>Sales report tables</td></tr>
        <tr><td><code>Cpn_tab / EcL_tab / Dsc_tab</code></td><td>Vendor coupons, Electronic coupon links, Discounts</td><td><code>rpt_itm_d,w,m,y / n</code></td><td>Item sales by period &amp; non-resettable stock</td></tr>
        <tr><td><code>Dept_tab / Dpto_tab / sdp_tab / sdpo_tab</code></td><td>Departments &amp; multi-target Sub-departments</td><td><code>rst_tab</code></td><td>Time restrictor (e.g. no beer 23:00–08:00)</td></tr>
        <tr><td><code>Fct_tab / Fcz_tab / tlz_tab</code></td><td>Functions, Function-to-Totalizer links, Totalizers</td><td><code>scl_tab / smg_tab / stx_tab</code></td><td>Scale data/messages AND PLU stock control flags</td></tr>
        <tr><td><code>Gift_tab / Kit_tab / law_tab</code></td><td>Gift certs / Kits / Layaway</td><td><code>sto_tab / ter_tab / lnk_tab / tty_tab</code></td><td>Target groups, Terminals, Links, Terminal types</td></tr>
        <tr><td><code>std_tab / sys_tab / tar_tab / task_tab / vendor</code></td><td>Store details, Settings, Tares, Scheduler, Vendors</td><td></td><td></td></tr>
      </table>`
  },
  {
    id: 'g-staging', title: '3. POS Staging Procedure (BOH, Terminals & Gear)',
    html: `
      <p style="background:var(--surface-2); border-left:3px solid var(--warn, #d97706); padding:6px 10px; font-size:12.5px;"><strong>Note:</strong> <code>Training123</code> is a made-up training password. Get the real staging password from your supervisor; never write it in shared files.</p>
      <ul>
        <li><strong>BOH PC:</strong> Windows Pro; Offline User <code>POS</code> / Password &amp; 3 Security Questions <code>"Training123"</code>; Privacy OFF; Cortana Not now; disable startup shortcuts; Windows Update + outside business hours; Guest OFF; UAC Never notify; Sleep Never (monitor 2h); Firewall OFF; Computer Name <code>BackOffice</code>; Share data folder <code>Everyone full permissions</code>; test read/write from lanes.</li>
        <li><strong>Logi Terminals (Posiflex):</strong> Unbox, test boot, Windows Update, check all USB ports; Offline User <code>POS</code> / <code>"Training123"</code>; Privacy OFF; Cortana Not now; Computer Name <code>LANE1, LANE2, LANE3...</code>; default workgroup; <code>ping BackOffice</code>; load starter &amp; L-POS.</li>
        <li><strong>NCR / Veloce / Aloha:</strong> Uninstall RAL; default <code>Aloha / "hello"</code> &rarr; create <code>POS / "Training123"</code>; Name <code>TERM1, TERM2...</code>; Aloha workgroup = <code>IBERTECH</code>; install latest RAL (test/nothing more).</li>
        <li><strong>Peripherals, Support &amp; Docs:</strong> Receipt printer (+ logo), kitchen printer, customer display, scanners &rarr; print sample receipts &amp; chits; TeamViewer on BOH &amp; lanes + add to TeamViewer account; guides on Desktop/My Docs; <code>POS Installer Folder</code> in My Docs; Customer Cheat Sheet.</li>
        <li><strong>Equipment Checklist:</strong> Switch, Router, Patch cables, <code>RJ45-to-DB9</code> (Receipt), <code>RJ45-to-DB25</code> (Kitchen), Access Point, UPS (<code>350va</code> Terminals / <code>650va</code> BOH), Office printer, Monitor(s), Keyboard, POS Stickers, Paper/ribbon, signed Proof of Install.</li>
      </ul>`
  },
  {
    id: 'g-lpos', title: '4. L-POS Screen Zones, Buttons & Demo Workflows',
    html: `
      <ul>
        <li><strong>11 Screen Zones (1024×768):</strong> (1) General Info top bar (click <code>L-POS</code> to open PosSetup immediately!), (2) Product image, (3) Item Details (shows blue <code>i</code> during Price Check), (4) Blue Receipt Area (touch any line to Error Correct), (5) Totals window, (6–7) Customer Name &amp; Balance, (8) Entry buffer, (9) Icons form (Printer &amp; Hold Hand), (10) Top Function/Sub-Dept grid, (11) Bottom Keypad/Nav grid.</li>
        <li><strong>Demo Credentials &amp; $100 Limit:</strong> Cashier = <code>6</code> (Owner) + <code>Ctrl-F1</code>; Account = <code>1</code> (Logivision); Demo PLUs = <code>1–30</code>. At <code>$100.00</code>, polling/reports halt: run <code>L-BOSS &gt; File &gt; Execute command file &gt; Report_Blank.sql</code> then <code>Events/Tasks &gt; Deploy all changes</code>.</li>
        <li><strong>Key Buttons:</strong> <code>@/for</code> (multiply or split price <code>5 @/for 3 @/for 1.00 [Produce]</code>), <code>Hold &amp; Recall</code> (<code>F2</code>, barcode slip), <code>Item List</code> / <code>Find Accnt</code> (virtual keyboard <code>PgDn/PgUp/Down/Up</code> + <code>Enter</code>), <code>Price Check</code> (<code>1x</code>, <code>2x</code> lock, or check Account balance), <code>Managr ID#</code> (<code>1</code>=next fn, <code>2</code>=rest of sale), <code>WIC</code> (must be FIRST tender), <code>Food Stamp</code> (change &lt;$1 coins, &ge;$1 paper), <code>Pickup (8053)</code>, <code>Loan (8052)</code>, <code>Media Swap</code>, <code>Trans Revers</code> (30 days), <code>Tax Exmpt</code> (tax up to that point only).</li>
      </ul>`
  },
  {
    id: 'g-comms', title: '5. Networking, Target Groups, PosSetup & Multi-Store',
    html: `
      <ul>
        <li><strong>Target Groups (<code>Maintenance &gt; Register</code>):</strong> <code>PAL</code> (Program All + Item/Price/Cost), <code>RAL</code> (Report All incl. 901), <code>XAL</code> (Exchange All — <strong>ONLY ONE allowed!</strong>), <code>001/002</code> (individual lane Report+Program), <code>901</code> (BackOffice Report). Terminal Inbox/Outbox use UNC paths: <code>\\\\Pos01\\C\\Inbox\\</code> &amp; <code>\\\\Pos01\\C\\Outbox\\</code>.</li>
        <li><strong>Offline Resilience:</strong> If BOH is down, lanes keep selling from local DB (<code>price override</code> works), lane reports (cashier, terminal, floating) wait until the link is back, account balances prompt <code>"server not available - continue anyway?"</code>, and dates stamp locally to catch up later.</li>
        <li><strong>PosSetup Groups:</strong> Split differing lane scanners/printers in <code>C:\\Poswin\\PosSetup.exe &gt; Groups</code>: check <code>Scanner</code> on <code>001</code> (copies <code>Scanner.pal</code> &rarr; <code>Scanner.001</code>), uncheck on <code>PAL</code>, then add <code>002</code>.</li>
        <li><strong>Multi-Store HQ (<code>Host</code> Tab &amp; <code>LRemote.exe</code>):</strong> HQ uses groups <code>S01, S02, S03</code> (<strong>NEVER <code>001</code>!</strong>). Store sets <code>Host path = C:\\OutBoxHost\\</code> &amp; <code>Host active</code> (never check <code>Execute past events</code> on dial-up; stagger call times). HQ checks <code>Merge lane report data together</code> + <code>Host active</code> + <code>Keep listening</code> (Host path blank).</li>
        <li><strong>Other Devices:</strong> <code>L-Register</code> (TEC MA1650), <code>PT600 / PDT600</code> RF (must register PT600 + Batch/Inventory modules in hardware key or <em>"From Portable Device"</em> is hidden).</li>
      </ul>`
  },
  {
    id: 'g-scanner', title: '6. Scanner Setup, Security (0–7) & File Structure',
    html: `
      <ul>
        <li><strong>Scanner Definition Table:</strong> Printed UPC-A <code>064890576007</code> scans as <code>A06489057600</code>. Highlight <code>A0</code> &rarr; <strong><code>1-Key</code> (Black underline, discard)</strong>; highlight <code>6489057600</code> &rarr; <strong><code>2-PLU</code> (Red, send to PLU)</strong>. Also: <strong><code>3-PRICE</code> (Blue)</strong> for UPC2 meat labels &amp; <strong><code>4-EXTEND</code></strong> for UPCE&rarr;UPCA.</li>
        <li><strong>Security Levels (0–7):</strong> <code>0</code>=No User (locked), <code>1</code>=New User, <code>2</code>=Cashier, <code>3</code>=Clerk, <code>4</code>=Assistant Mgr, <code>5</code>=Manager, <code>6</code>=Owner, <code>7</code>=Programmer. Always <code>Logout</code> when leaving (Tasks still run). <code>FileMaint</code> is NOT protected by security levels!</li>
        <li><strong>Folder &amp; File Rules:</strong> <code>\\LBOSS\\Office\\Ini</code> must contain <strong><code>.pal</code> files ONLY</strong> (delete any <code>.ini</code> found there!). Device <code>.ini</code> files live in <code>\\Lboss\\ini</code>. Unposted inventory: <code>.rc</code>, <code>.aj</code>, <code>.or</code>, <code>.ct</code>. Customize Entry adjustments in <code>C:\\Lboss\\Entry.ini [AdjustmentType]</code>.</li>
      </ul>`
  },
  {
    id: 'g-cmds', title: '7. Task Editor, Internal Commands & Report Programming',
    html: `
      <ul>
        <li><strong>Task Editor (<code>task_tab</code>):</strong> <code>@EXEC(SQL=Deploy_POS_chg)</code>, <code>@EXEC(RUN=FileMaint.exe /BACKUP)</code>, <code>@EXEC(RUN=LRemote.exe /CLIENT)</code>. Repeating cycle uses ONE type (Hours e.g. <code>.5</code>, Days, Months). <code>Execute at loading time</code> waits up to 30s. Reorder with <code>Alt+Up/Down</code>.</li>
        <li><strong>Target &amp; Date Variables:</strong> <code>@LBOSS</code> (<strong>NO <code>\\</code> after it!</strong> e.g. <code>@LBOSSOffice\\Export\\ITM.dat</code>), <code>@OFFICE</code>, <code>@SERVER</code>, <code>@TERMINAL</code>, <code>@STORE</code>, <code>@TARGET</code>, <code>@NOW</code>, <code>@DATE</code>, <code>@Dxyz</code> (<code>x</code>=<code>I/S/L</code>, <code>y</code>=<code>S/D/W/B/M/N/Y/E</code>, <code>z</code>=<code>F/C/E/R</code>, e.g. <code>@DSSC-10</code>). Change week end in <code>server.ini</code>: <code>WeekEnd=7</code> (1=Sun..7=Sat).</li>
        <li><strong>Report Golden Rule:</strong> <strong>NEVER modify default reports</strong> — right-click &gt; <code>New</code>! Files in <code>\\LBOSS\\Office\\Rpt</code>: <code>.lrp</code>, <code>.sql</code>, <code>.frp</code>. SQL Editor: click F-field to decode, <code>[F5]</code> SIL list, <code>[Ctrl+Shift+Space]</code> <code>@</code> hint, <code>-</code> separates multi-queries. Prompts: <code>@DATEn, @PERIODTYPEn, @STOREn, @TERMn, @TARGETn (Opt,Target), @CHOICEn</code> (no spaces outside quotes!).</li>
        <li><strong>Form Manager (must be registered to save):</strong> <strong>Yellow</strong>=Label, <strong>Green</strong>=Field, <strong>Blue</strong>=Prompt/multi-field, <strong>Black</strong>=Graphic (<code>.bmp</code> only). Formulas: <code>BLD()</code>, <code>UND()</code>, <code>FMT(F01=LBL.UPCA)</code>, <code>GROUP()</code>, <code>MOV()</code>, <code>REV()</code>.</li>
      </ul>`
  },
  {
    id: 'g-inv', title: '8. Inventory (RPT_ITM_D), Import/Export & Troubleshooting',
    html: `
      <ul>
        <li><strong>Inventory in <code>RPT_ITM_D</code>:</strong> Flagged by <code>F113 = '{INV}'</code>, linked by <code>F126 = Ref#</code>. Headers <code>F1034</code>: <code>8620</code>=Vendor, <code>8621</code>=PO#, <code>8622</code>=Invoice#, <code>8623</code>=Remark (required!), <code>8624</code>=Cost target. Types: <code>8603</code>=Recv, <code>8602</code>=Adj, <code>8650</code>=Ord, <code>8601</code>=Count.</li>
        <li><strong>Import/Export:</strong> Files arrive in <code>\\Office\\Inbox</code> with a matching <code>.hdr</code> in <code>\\Office\\Import</code>. Trainees do not import files: if one stays in the Inbox or goes to Unprocessed, <strong>Reprocess once, then escalate</strong>. Export needs Command <code>.sql</code> + Report <code>.sql</code> + <code>.lrp</code>.</li>
        <li><strong>Troubleshooting:</strong> <code>Help &gt; About</code> click L-BOSS icon &rarr; <code>Version.txt</code>. Flashing <code>Urgent Message</code>: log it, take action, then delete it with <code>X</code> / <code>Unprocessed</code> (right-click &gt; Reprocess). <code>View Log</code>: <code>U</code>=Urgent, <code>S</code>=Status (Register Outbox = uncollected sales!), <code>N</code>=Normal, <code>Ck</code>=Data check ($ diff must = 0), <code>Lo</code>=Transfer log (3 clicks).</li>
        <li><strong>Utilities:</strong> <code>FixSIL.exe</code> (removes duplicates in <code>\\Sales</code>), <code>Internal Process Viewer</code> (<code>Freeze</code> keeps all lines; <code>Stop</code> skips; <code>Read Key</code> tests dongle), <code>Polling.exe</code> (<code>Quit polling</code> stops ALL comms until L-BOSS restarts), <code>KeyRdr.exe</code> (ONE per network; 14-day grace if key fails).</li>
      </ul>`
  },
  {
    id: 'g-keys', title: '9. Complete 101 Keyboard Map & Version Milestones',
    html: `
      <table class="lv-table">
        <tr><th>Key</th><th>Plain</th><th>Shift</th><th>Alt</th><th>Ctrl</th></tr>
        <tr><td><code>F1</code></td><td>Cash</td><td>Foreign Cash</td><td>No Sale</td><td>Cashier</td></tr>
        <tr><td><code>F2</code></td><td>Suspend/resume</td><td>Manager override</td><td>Report cashier today</td><td>—</td></tr>
        <tr><td><code>F3</code></td><td>Check</td><td>Tax shift</td><td>Foreign subtotal</td><td>Receipt ON/OFF</td></tr>
        <tr><td><code>F4</code></td><td>Charge</td><td>Price override</td><td>Customer ID#</td><td>Number entry</td></tr>
        <tr><td><code>F5</code></td><td>Visa</td><td>Set-up menu</td><td>Price level</td><td>Reports</td></tr>
        <tr><td><code>F6</code></td><td>Item disc%</td><td>Price change to back</td><td>—</td><td>Subtl Discount</td></tr>
        <tr><td><code>F7</code></td><td>Master Card</td><td>—</td><td>—</td><td>—</td></tr>
        <tr><td><code>F8</code></td><td>Void last item</td><td>Refund</td><td>Correction</td><td>Void All</td></tr>
        <tr><td><code>F9</code></td><td>Function Menu list</td><td>Search desc PLU</td><td>Help</td><td>Search account</td></tr>
        <tr><td><code>F10</code></td><td>Multiply</td><td>Subdpt #</td><td>—</td><td>Exit</td></tr>
        <tr><td><code>F11</code></td><td>Reprint</td><td>Reversal</td><td>Lotto paid out</td><td>Paid out</td></tr>
        <tr><td><code>F12</code></td><td>Store coupon</td><td>—</td><td>Vendor coupon</td><td>Price verify</td></tr>
      </table>
      <p style="font-size:12.5px; color:var(--text-2); margin-bottom:0;"><strong>Other Keys:</strong> <code>ENTER</code>=PLU | <code>\`</code>=Subtotal | <code>Alt-1</code>=Grocery | <code>Alt-2</code>=Double cpn | <code>Ctrl-PgUp/PgDn</code>=Journal | <code>Alt-B</code>=Bottle return | <code>Alt-F</code>=Flip chart | <code>Alt-I</code>=Print invoice | <code>Alt-P</code>=Init printer | <code>Alt-R</code>=R/A | <code>Alt-S</code>=Scale shift | <code>Alt-T</code>=List tenders | <code>Ctrl-F</code>=Food stamp | <code>Ctrl-N</code>=No limit | <code>Ctrl-P</code>=Password change | <code>Ctrl-T</code>=Training | <code>Ctrl-V</code>=Validation.</p>`
  }
];

// Everyday words first (design review F19); raw codes and legacy terms are still found by search.
const QUICK_GUIDE_CHIPS = ['Deploy all changes', 'View Log', 'Local Outbox', 'Price Modify', 'cashier report', 'PLU'];

function renderGuide() {
  const toc = document.getElementById('guide-toc');
  if (!toc.innerHTML) {
    toc.innerHTML = `<div class="nav-group-label" style="padding:2px 6px 6px;">Topics</div>` +
      GUIDE_SECTIONS.map(s => `<button class="guide-toc-btn" onclick="jumpGuide('${s.id}')">${s.title}</button>`).join('');
  }
  const chips = document.getElementById('guide-chips');
  if (!chips.innerHTML) {
    chips.innerHTML = `<span style="font-size:12px; color:var(--muted); align-self:center;">Quick filters:</span>` +
      QUICK_GUIDE_CHIPS.map(c => `<button class="scan-chip" onclick="document.getElementById('guide-search').value='${c}'; filterGuide();">${c}</button>`).join('');
  }
  filterGuide();
}
window.jumpGuide = function(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
window.filterGuide = function() {
  const q = (document.getElementById('guide-search').value || '').trim();
  const ql = q.toLowerCase();
  const box = document.getElementById('guide-sections');
  let shown = 0;
  box.innerHTML = GUIDE_SECTIONS.map(s => {
    const plain = (s.title + ' ' + s.html.replace(/<[^>]+>/g, ' ')).toLowerCase();
    if (ql && !plain.includes(ql)) return '';
    shown++;
    let body = s.html;
    if (q.length >= 2) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      body = body.replace(new RegExp(`(>[^<]*?)(${safe})([^<]*?<)`, 'gi'), '$1<mark>$2</mark>$3');
    }
    return `<div class="guide-section" id="${s.id}"><h3>${s.title}</h3>${body}</div>`;
  }).join('') || `<div class="guide-section">No sections matched "<strong>${q}</strong>". Try another keyword.</div>`;
  document.getElementById('guide-match-count').textContent = q ? `Showing ${shown} of ${GUIDE_SECTIONS.length} sections matching "${q}"` : `Showing all ${GUIDE_SECTIONS.length} manual sections.`;
};
