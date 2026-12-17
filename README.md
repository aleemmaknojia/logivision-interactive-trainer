# LogiVision Training Studio (L-POS & L-BOSS Simulator)

**Author:** Aleem Maknojia  
**Edition:** Practicum Training Edition (2026)

A Windows desktop training simulator and searchable reference manual built for practicum students learning **LogiVision L-POS**, **L-BOSS**, **PosSetup**, and **POS General Staging Procedures**.

## How to Run as a Windows App

- **Option 1 — Portable Single-File Executable (`LogiVisionTrainer.exe`, recommended):**  
  Double-click **`LogiVisionTrainer.exe`** on PCs where unsigned executables are allowed. It opens the trainer in a borderless Edge window and adds a tray icon (open, saved data folder, reset progress, exit). You can copy the exe onto a USB drive, OneDrive, or Teams to share it. Progress automatically saves to `%LocalAppData%\LogiVisionTrainer\progress.json`.
- **Option 2 — Open the HTML directly (works where Application Control blocks unsigned `.exe` files):**  
  Open **`app.html`** (or `index.html`) in Microsoft Edge. To make it feel like an app, go to **Settings and more (`...`) → Apps → Install this site as an app** to pin it to the Start Menu / Desktop. Progress is saved in the browser's local storage on that PC.

## What's Inside

- **Home:** one "Continue" card with your next step, plus your progress. First launch shows a short Welcome (name, track) and a 3-stop orientation.
- **L-POS Register:** sign on/off (`6` + [Cshr ID #]), PLU entry and barcode scanning (incl. scanner prefix and UPC-2 meat labels), `@/for` quantity and split pricing, sub-departments, Hold & Recall (saved), Error Correc / Cancel Sale, refunds, coupons and discounts, Price Check, Price Modify, cash / card / debit / cheque / account tenders (no change on card payments), Pickup / Loan / Media Swap / Check Cash, Training mode, journal browse and reversal.
- **Taxes:** Canadian store profile, **Manitoba by default** (Tax 1 = GST 5%, Tax 2 = RST 7%, RST on the price before GST). Other provinces in **Settings**. US-only keys (WIC, food stamps) are hidden.
- **L-BOSS Back Office:** PLU / client / operator maintenance, Satellite send and Deploy all changes, Price Batches (best price), CSV import (archive bit), Execute command file (`Report_Blank.sql`), View Log (`U/S/N/Ck/Lo`), Polling, View Internal Process, Journal, reports and SQL preview, Entry, Form Manager, security levels.
- **PosSetup & Utilities:** Pos-Setup tender options (compulsory cash, [Price modify] option, target groups), Scanner Definition Table, FileMaint (Paradox), FixSIL, KeyRdr.
- **Staging Lab:** BOH / lane configuration check and the general staging checklist. The password in the trainer is a made-up training value (`Training123`); the real one comes from your supervisor.
- **Guide & Reference:** beginner key map, demo logins, and the searchable reference built from the *Programmer's Guide*, *Demo Guide* and *General Staging Procedure Checklist*.
- **Course (lesson player):** Module 0 (orientation), Module 1 (register basics, 7 lessons) Module 2 (Hold & Recall, Refund, Price Modify, Training mode, Pickup and Loan) and Module 3 (change a price, add an item, add a cashier, promotions and Deploy all changes: each one done in L-BOSS, sent, then checked on the lane) are playable, plus five **tickets** (T1–T5: sales not reaching the office, demo licence limit, lane rings the old price, new cashier cannot sign on, price change stuck while the lane was down): a support brief, goals you can do in any order, a "What was wrong?" question and a debrief. Each lesson has a short "why", guided practice with steps that tick themselves, a Hint ladder, **Show me** (a pointer does the step on the live register), "Try it yourself" with no steps shown, and a debrief. Keys not taught yet are dimmed with a note saying which module covers them. Lesson 1.6 opens L-BOSS read-only to find your own sale in the Journal. Your place is saved, so **Continue** on Home or the top bar picks up where you left off. Later modules show their practice challenges until their lessons are written.
- **12 Practice challenges** (on the Course page): auto-graded hands-on tasks. Checks require the real steps (for example, challenge 7 only passes after a sale made while offline is collected).
- **Store bar (Trainer view, dashed):** above the register, L-BOSS and Tools. Shows the network, changes waiting to be sent, sales waiting to be collected and whether the L-POS program is running; each count opens the real screen (View Log → Status, Tasks). **Timeline** explains what just moved between the office and the lane. The store model follows the real one: Satellite sends PLU, client and operator changes; everything else waits for Deploy all changes; offline changes wait in the L-BOSS Local Outbox, and sales wait in the register Outbox.
- **Load a store catalog (Trainer tools):** a 5-step wizard reads an `.xlsx` report export or CSV of a store's items in the browser (nothing is uploaded) so free practice uses that store's items. It finds a shifted price column, sets tax by sub-department, and runs checks named after the real L-BOSS Tests. The catalog is kept in `catalog.json` next to `progress.json` (or the browser's IndexedDB), never inside progress. Lessons always use the demo items. Try it with **Use the sample catalog** (made-up items). Remove it in Settings.
- **Make L-BOSS import file (draft):** from a loaded catalog, saves `STOREPLU.csv` + `STOREPLU.hdr` in the shape L-BOSS imports (PG p.107–110), including edits made in Maintenance. Fields F01, F02, F04, F30, F31 come from the manuals; POS description, vendor SKU, Tax 1, Tax 2 and scale are `TBC_…` placeholders until the supervisor confirms the ServDic field numbers, so **do not load it into a real L-BOSS yet**.
- **Results (no server needed):** on the Course page, **Save my results** writes a small results file (lessons, stars, hints, tickets; no store data) for the trainee to send in, and **Print certificate / report** shows a progress report, or a certificate once every module is done, to print or save as PDF. **Instructor: class results** opens many results files at once and shows the class side by side (per-module progress, who needs a look, a CSV summary). Files opened there stay in memory on that PC. A live shared view would need a hosted server and logins; it is not built.
- **Class accounts (live progress):** every start opens on a sign-in screen: **Student** (left) or **Trainer** (right), username + password only. Trainers add and remove accounts, reset passwords and send each student a login slip (Copy / Email…); new accounts must change the temporary password at first sign-in. Students' course progress and practice store are saved to the class server's SQL Server database as they work, follow them to any PC, and progress shows live on **Instructor: class results**. **Web-first:** the class opens the trainer in Edge or Chrome from the class server (`class-server-setup.ps1` sets it up and writes a desktop shortcut); the exe stays for use without a server, with a per-PC **local admin** that opens everything offline. See `docs/class-accounts-plan.md`.
- **Trainer tools** (sidebar, dashed): network up/down, the L-POS program closed/started, demo licence, close L-BOSS, inject an import error, load a store catalog. They are not part of LogiVision; each names the real cause it stands for.
- **Settings:** your name, province, theme, **Reset store** (keeps progress) and **Reset everything**.

Not simulated yet: the side-by-side Store view, cashier X/Z reports (end of day is planned for Phase 3, see `docs/app-flow-and-ux-plan.md`).

## Project Layout (for the next student maintaining this)

**Edit the files in `src/`, then run `build.ps1`.** `app.html` is generated — changes made directly to it are overwritten on the next build.

```
src/
  index.html        Page skeleton. Lines like  <!-- @include views/topbar.html -->  pull in the files below.
  styles/           CSS, one file per area (base colours/theme, app shell, L-POS, classic Win32 look, L-BOSS, tour, guide, drawer/modals, 12-ui: trainer aids, focus rings, compact register, 13-lesson: lesson rail, dimmed keys, course map)
  views/            HTML markup: sidebar, top bar, one file per view (view-0-home … view-6-learn), lesson rail, modal, tour popover
  scripts/          JavaScript, loaded in numbered order:
    01-core-state.js       saved state + migration, tax profiles, desktop-host save/load bridge, modal/prompt helpers, toasts
    02-navigation.js       switching views, Trainer tools, Settings, resets
    03-lpos-register.js    L-POS register engine (keys, scanning, tenders, reads)
    04-lboss.js            L-BOSS back office screens
    05-tools.js            PosSetup & utilities tab
    06-staging.js          Staging Lab checklist
    07-guide.js            Complete Guide content + search
    08-missions.js         the 12 practice challenges and their auto-grading checks
    09-tour.js             3-stop orientation and the optional full tour
    10-events.js           event log: emit()/onEvent(), state watcher for the register, focus-mode key dimming
    11-lesson-data.js      the course: modules, lessons, steps and their checks (add lessons here)
    12-lessons.js          lesson player: rail, hints, Show me, quizzes, read-only L-BOSS, course map, Home continue
    14-store.js            store model: lane inbox/outbox, Satellite and Deploy all, Store bar, timeline, ticket setup helpers
    16-catalog-io.js       reads .xlsx (built-in unzip) and CSV files in the browser
    17-catalog.js          store catalog: wizard, checks, lookup, storage, PLU list Find + pages, L-BOSS import file export
    18-results.js          results file, certificate / progress report, instructor class results
    19-class.js            class accounts: start-up sign-in screen, local admin, progress sync, live dashboard
    20-startup.js          Welcome screen on first run; runs once the page has loaded
  data/sample-catalog.js   made-up sample catalog (messy report layout) for trying the wizard
```

| File | What it is |
|------|------------|
| `build.ps1` | Combines `src/` into `app.html`, copies it to `index.html`, then compiles `LogiVisionTrainer.exe` and runs its smoke test. |
| `app.html` / `index.html` | **Generated.** The whole trainer as one self-contained file (open directly in Edge, or embedded in the exe). |
| `ClassServer.cs` | Class server (`--class-server`): accounts (PBKDF2 password hashes), sign-ins and course progress in SQL Server; plain HTTP on port 7400. |
| `class-server-setup.ps1` | Sets up the class server on a site server: database, admin account, firewall, start at boot, `classserver.txt` for the training PCs. |
| `Program.cs` | Small Windows wrapper: embeds `app.html`, serves it from a local-only web server (`127.0.0.1`, random port), opens it in an Edge/Chrome app window, and saves progress via `/api/load` and `/api/save`, and a loaded store catalog via `/api/catalog` (its own `catalog.json`). |
| `app.ico` | App / tray icon. |
| `LogiVisionTrainer.exe` | The built app. Commit it after rebuilding so others can just download and run it. |

Notes:
- All scripts end up in **one** `<script>` block in that order, so they share variables and functions just like before the split. Keep plain scripts (no `import`/`export`).
- Include markers must be alone on their line; the marker's indentation is added to every line of the included file.
- **Writing a lesson:** add it to `11-lesson-data.js`. Each step has `text`, a `target` (`key:Label` or a CSS selector) and `on: e => …`, which checks an event from `emit()` (`key`, `line_added`, `tender`, `sale_complete`, `signin`, `lboss_screen`, …). Run `eventLog` in the browser console to see the events a real attempt produces.
- **Store data:** the old item dump in `dump/` is kept in this private repo (approved by the owner). It is never built into the app or the exe. `build.ps1` refuses any include from `dump/` or any included file over 300 KB, and warns if `app.html` grows by more than 200 KB.

## Building

No Visual Studio or SDK needed — it uses the C# compiler that ships with Windows (.NET Framework 4.x). From this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

While working on the page, skip the exe step and just refresh `app.html` in your browser:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1 -HtmlOnly
```

The full build prints a green "smoke test passed" line on success (the smoke test checks the embedded page and the save/load round trip).

## Working on two PCs

The repo must be at `D:\logivision-interactive-trainer` on both PCs. `claude-chat/` holds a copy of the Claude Code chats and memory for this project.
- Before you leave a PC: `.\claude-chat\sync-chat.ps1 -Save`, then commit and push.
- On the other PC: `git pull`, then `.\claude-chat\sync-chat.ps1 -Restore`, then open the project in Claude, or run the `claude --resume <id>` line it prints.
- Use one PC at a time. The chat files don't merge: if you chat on both PCs between syncs, the last save wins.
