# LogiVision Training Studio

**Author:** Aleem Maknojia · **Edition:** Practicum Training Edition (2026) · Internal tool

A browser-based training simulator for technicians learning to support **LogiVision L-POS** (the register),
**L-BOSS** (the back office), **PosSetup** and the **General Staging Procedure**. Trainees practise on simulated
L-POS and L-BOSS screens, work through a guided course and support tickets, and their trainer follows their
progress live.

Nothing is installed on the training PCs: one server hosts the app, and everyone opens it in Edge or Chrome.

---

## Who uses it

| Role | What they do |
|---|---|
| **Trainee** | Signs in, follows the course, practises in the store, prints a progress report or certificate. |
| **Trainer** | Adds trainee (and trainer) accounts, resets trainee passwords, sees every trainee's progress live, loads a real store's item list for free practice, uses the trainer switches (network down, L-POS closed, demo licence…). |
| **Admin** | The account made during setup. Everything a trainer can do, plus resetting or removing trainers. |

## Hosting it

One server runs the web app and the class accounts on **port 7400** (for example `http://trainingsrv:7400`).
Accounts and progress are stored in **Microsoft SQL Server** (Express is fine). Keep it on the company network:
it uses plain HTTP.

Download the files from the repository's **Releases** page.

| Server | How | Details |
|---|---|---|
| **Windows** | Run `LogiVisionServerSetup.exe` (Administrator). The wizard installs SQL Server Express or connects to an existing SQL Server, creates the database and the admin, installs the Windows service, opens the firewall port and writes a desktop shortcut for the training PCs. Run it again to update, reset the admin password, or remove it. | `--quiet` for scripted installs |
| **Linux** (no Docker) | Unpack `LogiVisionClassServer-linux-x64.tar.gz` and run `sudo ./install-linux.sh --sql "…" --admin admin`. Installs a systemd service that uses your SQL Server; no .NET install needed. | [deploy/linux/README.md](deploy/linux/README.md) |
| **Docker** (any host with Docker) | Unpack `LogiVisionClassServer-docker.tar.gz`, then in `deploy/docker`: copy `.env.example` to `.env`, fill it in, and run `docker compose up -d --build`. Runs the class server and SQL Server 2022 Express as two containers. | [deploy/docker/README.md](deploy/docker/README.md) |

After setup, open the address in a browser, sign in as the admin, and add the trainers.

## What's in the app

- **Course:** 41 lessons and tickets in nine modules, each module ending with a check (a short quiz plus a
  practical with no hints), and a capstone. Lessons have a short "why", guided steps that tick themselves, hints,
  **Show me**, a "try it yourself" round and a debrief. Tickets are support calls: a brief from the store, goals in
  any order, "What was wrong?" and a debrief.

  | Module | Topic |
  |---|---|
  | 0 | Orientation: the store, the lanes and the office |
  | 1 | Register basics: sign on, ringing items, tenders, the journal |
  | 2 | Exceptions and the drawer: Hold & Recall, refunds, Price Modify, Training mode, pick-ups and loans |
  | 3 | Items and prices: change a price, add an item or cashier, promotions, send and check on the lane |
  | 4 | End of day: cashier report, pick-up and drawer declaration, back-office reports |
  | 5a | Basic troubleshooting: eight tickets, including item and price files that did not reach the lanes |
  | 5b | Communication (stretch): polling, Unprocessed files, the Ck check |
  | 6 | Configuration (stretch): PosSetup tender options, the scanner table, security levels |
  | 7 | Reports and maintenance (stretch): report queries, the demo reset, FileMaint |

- **L-POS Register:** sign on/off, PLU entry and barcode scanning (scanner prefixes, UPC-2 meat labels), quantity
  and split pricing, sub-departments, Hold & Recall, error correct and cancel, refunds, coupons and discounts,
  Price Check, Price Modify, cash / card / debit / cheque / account tenders, pick-ups, loans, Training mode,
  journal browse, lane reports. Works with a real USB barcode scanner.
- **L-BOSS Back Office:** PLU, client and cashier maintenance, Satellite send and Deploy all changes, price
  batches, PLU tests, Execute command file, View Log (Urgent, Status, Normal, Ck, Log), polling, View Internal
  Process, Journal, report and SQL editor, Entry (drawer declaration), Form Manager, security levels.
- **PosSetup & Tools:** Pos-Setup tender options and groups, Scanner Definition Table, FileMaint, FixSIL, KeyRdr.
- **Staging Lab:** the back-office and lane staging checklist with the standard values.
- **Guide & Reference:** a searchable glossary, how-to cards and key map, written from the LogiVision manuals.
- **Practice challenges:** 11 auto-graded tasks in the store, outside the course.
- **Store model:** changes wait in L-BOSS until sent; an unreachable lane keeps them in the Local Outbox; sales
  wait in the register Outbox until polling collects them. A trainer-only **store bar** and **Timeline** show what
  is waiting where.
- **Taxes:** Canadian profiles, Manitoba by default. For training, every item pays GST 5% and PST 7%.
- **Store catalog (trainers):** load a store's item report (`.xlsx` or CSV) so free practice uses real items.
  It is read in the browser and kept in that browser only: never uploaded, never on the server, never in
  lessons (lessons always use the small demo store). From a loaded catalog, **Make L-BOSS import file** saves a
  practice `.csv` + `.hdr` with the fields the LogiVision guide documents.
- **Progress and results:** with class accounts, progress is saved to the server as trainees work and follows
  them to any PC. Without a server, trainees can save a results file and print a report or certificate, and
  trainers can open many results files side by side.

## Privacy and data

- The server stores account names, password hashes (PBKDF2) and course progress. Nothing else.
- Store catalogs stay in the trainer's browser. Real store files are never built into the app: `build.ps1`
  refuses them.
- The app makes no outside connections: no analytics, no external fonts or scripts.

---

## For developers

**Edit the files in `src/`, then run `build.ps1`.** `app.html` is generated from them.

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1            # app.html, LogiVisionClassServer.exe, LogiVisionServerSetup.exe, with tests
powershell -ExecutionPolicy Bypass -File .\build.ps1 -HtmlOnly  # just app.html: open it in a browser to work on the page
```

The full build needs only Windows (it uses the .NET Framework 4 C# compiler that ships with it). Its smoke test
serves the page and runs a full class test (admin, trainer, student, saved progress) on SQL Server LocalDB when
installed, or on the server in `LV_SMOKE_SQL`.

The Linux/Docker server is the same `ServerMain.cs` and `ClassServer.cs` built with .NET 8
(`LogiVisionClassServer.csproj`; `JsonCompat.cs` replaces the .NET Framework JSON serializer). See
[deploy/linux/README.md](deploy/linux/README.md) and [deploy/docker/README.md](deploy/docker/README.md).

### Layout

| Path | What it is |
|---|---|
| `src/index.html` | Page skeleton. Lines like `<!-- @include views/topbar.html -->` pull in the files below. |
| `src/views/` | HTML for the sidebar, top bar, each view, the lesson rail and the modal. |
| `src/styles/` | CSS, one file per area. |
| `src/scripts/` | JavaScript, combined in numbered order into one `<script>` (plain scripts, no modules). |
| `src/data/sample-catalog.js` | Made-up sample catalog for trying the catalog wizard. |
| `app.html` | **Generated.** The whole app in one file; embedded in the server. |
| `ServerMain.cs` | Server program: Windows service, `--run`, `--setup`, `--smoke-test`. |
| `ClassServer.cs` | Web server and class API: accounts, sign-in, progress in SQL Server. |
| `ServerSetup.cs` | The Windows setup wizard (`LogiVisionServerSetup.exe`, carries the server inside). |
| `LogiVisionClassServer.csproj`, `JsonCompat.cs` | .NET 8 build for Linux and Docker. |
| `deploy/linux/` | Linux (systemd) install script and IT guide. |
| `deploy/docker/` | Dockerfile, compose file, settings template and IT guide. |
| `.github/workflows/` | CI on every push; Release on version tags. |

Main scripts: `03-lpos-register.js` (register), `04-lboss.js` (back office), `14-store.js` (store model: lanes,
outboxes, deploy), `11-lesson-data.js` (the course), `11-checks.js` (question bank and module checks),
`12-lessons.js` (lesson player), `17-catalog.js` (store catalog), `19-class.js` (class accounts),
`22-trainer.js` (trainer pages), `25-reference.js` (glossary).

### Writing a lesson

Add it to `src/scripts/11-lesson-data.js`. Each step has `text`, a `target` (`key:Label` or a CSS selector) and
`on: e => …`, which checks an event sent with `emit()` (`key`, `line_added`, `sale_complete`, `signin`,
`deploy_applied`, `viewlog_tab`, …). Run `eventLog` in the browser console to see the events a real attempt
produces. Simulator screens (`#view-lpos .pos-bezel`, `#view-lboss .win-frame`, the PosSetup tabs) follow the
2007 manuals and should not be restyled.

### Releases

The setup tool is not kept in the repository. To publish a version, push a tag:

```powershell
git tag v1.1.0
git push origin v1.1.0
```

GitHub Actions builds and tests the Windows setup tool, the Linux package and the Docker package and creates the
release; GitHub
adds the source code zip and tar.gz. Every push to `main` also runs CI: the Windows build, the Linux build with
the install script, and Docker.
