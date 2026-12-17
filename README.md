# LogiVision Training Studio (L-POS & L-BOSS Simulator)

**Author:** Aleem Maknojia  
**Edition:** Practicum Training Edition (2026)

A web-based training simulator and searchable reference manual built for practicum students learning **LogiVision L-POS**, **L-BOSS**, **PosSetup**, and **POS General Staging Procedures**.

## How it runs

Everything is hosted on the company's servers; nothing is installed on the training PCs.

- **Web server:** `LogiVisionClassServer.exe` runs as the Windows service **LogiVision class server**. It serves the web app and the class accounts on one address, for example `http://trainingsrv:7400`.
- **Database server:** SQL Server (Express is fine), on the web server itself or on a separate database server. It holds accounts and progress.
- **Training PCs:** open the address in Edge or Chrome (a desktop shortcut is made for you) and sign in as Student or Trainer.

**Set it up:** copy **`LogiVisionServerSetup.exe`** to the web server and double-click it (it asks for Administrator rights). The wizard installs SQL Server Express or connects to your SQL Server, creates the database and the admin account, installs and starts the service, opens the firewall port and writes the shortcut for the training PCs. Run it again to update the program or reset the admin password, or to remove it. Details: `docs/class-accounts-plan.md`.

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
- **Load a store catalog (Trainer tools):** a 5-step wizard reads an `.xlsx` report export or CSV of a store's items in the browser (nothing is uploaded) so free practice uses that store's items. It finds a shifted price column, sets tax by sub-department, and runs checks named after the real L-BOSS Tests. The catalog is kept in that browser (IndexedDB), never inside progress and never on the server. Lessons always use the demo items. Try it with **Use the sample catalog** (made-up items). Remove it in Settings.
- **Make L-BOSS import file (draft):** from a loaded catalog, saves `STOREPLU.csv` + `STOREPLU.hdr` in the shape L-BOSS imports (PG p.107–110), including edits made in Maintenance. Fields F01, F02, F04, F30, F31 come from the manuals; POS description, vendor SKU, Tax 1, Tax 2 and scale are `TBC_…` placeholders until the supervisor confirms the ServDic field numbers, so **do not load it into a real L-BOSS yet**.
- **Results (no server needed):** on the Course page, **Save my results** writes a small results file (lessons, stars, hints, tickets; no store data) for the trainee to send in, and **Print certificate / report** shows a progress report, or a certificate once every module is done, to print or save as PDF. **Instructor: class results** opens many results files at once and shows the class side by side (per-module progress, who needs a look, a CSV summary). Files opened there stay in memory on that PC. With class accounts, the same page also shows signed-in students live.
- **Class accounts (live progress):** every start opens on a sign-in screen: **Student** (left) or **Trainer** (right), username + password only. Trainers add and remove accounts, reset passwords and send each student a login slip (Copy / Email…); new accounts must change the temporary password at first sign-in. Students' course progress and practice store are saved to the class server's SQL Server database as they work, follow them to any PC, and progress shows live on **Instructor: class results**. **Web only:** the class opens the trainer in Edge or Chrome from the web server (`LogiVisionServerSetup.exe` sets it up and writes a desktop shortcut). See `docs/class-accounts-plan.md`.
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
    01-core-state.js       saved state + migration, tax profiles, modal/prompt helpers, toasts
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
    19-class.js            class accounts: start-up sign-in screen, progress sync, live dashboard
    20-startup.js          Welcome screen on first run; runs once the page has loaded
  data/sample-catalog.js   made-up sample catalog (messy report layout) for trying the wizard
```

| File | What it is |
|------|------------|
| `build.ps1` | Combines `src/` into `app.html`, compiles `LogiVisionClassServer.exe` (smoke test) and `LogiVisionServerSetup.exe` (self-test). |
| `app.html` | **Generated.** The whole web app as one self-contained file (embedded in the server; can also be opened directly in a browser to work on the page). |
| `ServerMain.cs` | The web server program: Windows service, `--run` (test in a window), `--setup` (database + admin), `--smoke-test`. |
| `ClassServer.cs` | Serves the web app and the class API: accounts (PBKDF2 password hashes), sign-ins and progress in SQL Server; plain HTTP, port 7400 by default. |
| `ServerSetup.cs` | The setup wizard `LogiVisionServerSetup.exe` (carries the server inside): SQL Server Express or an existing SQL Server, database, admin, service, firewall, shortcut. `--quiet` for scripted installs. |
| `app.ico` | App icon. |
| `LogiVisionServerSetup.exe` / `LogiVisionClassServer.exe` | **Generated** by `build.ps1`. Commit `LogiVisionServerSetup.exe` after rebuilding so it can be downloaded and run on the server. |

Notes:
- All scripts end up in **one** `<script>` block in that order, so they share variables and functions just like before the split. Keep plain scripts (no `import`/`export`).
- Include markers must be alone on their line; the marker's indentation is added to every line of the included file.
- **Writing a lesson:** add it to `11-lesson-data.js`. Each step has `text`, a `target` (`key:Label` or a CSS selector) and `on: e => …`, which checks an event from `emit()` (`key`, `line_added`, `tender`, `sale_complete`, `signin`, `lboss_screen`, …). Run `eventLog` in the browser console to see the events a real attempt produces.
- **Store data:** the old item dump in `dump/` is kept in this private repo (approved by the owner). It is never built into the app or the server programs. `build.ps1` refuses any include from `dump/` or any included file over 300 KB, and warns if `app.html` grows by more than 200 KB.

## Source manuals

`docs/manuals/` holds the LogiVision manuals the trainer is checked against: the Programming manual (cited as PG §…), the Demo Guide (DG §…) and the staging checklist. They are reference only and are not built into the app.

## Building

No Visual Studio or SDK needed — it uses the C# compiler that ships with Windows (.NET Framework 4.x). From this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

While working on the page, skip the compile steps and just refresh `app.html` in your browser:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1 -HtmlOnly
```

The full build prints green "smoke test passed" and "Built LogiVisionServerSetup.exe" lines on success. The smoke test checks the embedded page and runs a full class test (admin → trainer → student, progress saved and loaded) on SQL Server LocalDB when it is installed.

## Working on two PCs

`claude-chat/` holds a copy of the Claude Code chats and memory for this project, so you can carry on with the same chat on another PC. The repo can be in any folder on either PC.

**First time on a new PC**

1. Install Git and Claude Code, and sign in to both.
2. Clone the repo into any folder, for example:
   ```powershell
   git clone https://github.com/aleemmaknojia/logivision-interactive-trainer.git C:\Work\logivision-interactive-trainer
   cd C:\Work\logivision-interactive-trainer
   ```
3. Put the chats where Claude looks for them:
   ```powershell
   .\claude-chat\sync-chat.ps1 -Restore
   ```
   If PowerShell refuses to run the script, run it as
   `powershell -ExecutionPolicy Bypass -File .\claude-chat\sync-chat.ps1 -Restore`.
4. Open that folder in the Claude app and pick the chat, or run the `claude --resume <id>` line the restore printed.

**Every time you switch PCs**

- Before you leave a PC (saves the chats and memory, commits everything, pushes):
  ```powershell
  .\claude-chat\sync-chat.ps1 -Leave
  ```
- On the other PC (pulls, then puts the chats where Claude looks for them):
  ```powershell
  .\claude-chat\sync-chat.ps1 -Arrive
  ```
  Then open the chat again. A chat that is already open does not pick up the restored messages: close it and open it again.
- `-Arrive` stops if this PC has changes that are not committed, so nothing is overwritten by accident.
- To do the git steps yourself instead: `-Save`, then `git add -A`, `git commit`, `git push`; on the other PC `git pull`, then `-Restore`.

**Good to know**

- Use one PC at a time. The chat files don't merge: if you chat on both PCs between syncs, the last save wins.
- If the repo is in a different folder on each PC, `-Restore` changes the old folder path inside the chats to this PC's, so the chat's file links still work. `claude-chat/saved-from.txt` records which folder the last save came from.
- Building: `build.ps1 -HtmlOnly` (just `app.html`) works on any Windows PC. The full build also needs the .NET Framework 4 C# compiler (`C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`, part of Windows). Updating the class server only works on the PC that runs it (aleem-pc).
- Claude plugins (such as Impeccable) are installed per PC: add them on the work PC too if you want them there.
- `-Save` copies the chats as they are. To blank passwords or other secrets first, create `claude-chat/redact.txt` (never committed) with one secret per line.
