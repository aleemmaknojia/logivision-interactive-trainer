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

- **Start Here:** Friendly welcome guide explaining L-POS vs. L-BOSS, PosSetup, Staging Lab, and how to use the simulator.
- **L-POS Register:** Interactive cashier register (PLU/UPC scan, `1-X-1`, Quantity x Price, Scale Weight, `Sub-Tot`, Tax Shift, Cash/Credit/Debit/Split Tender, Void, Line Cancel, Recall, Clerk Sign On/Off, X-Read, Z-Read, Training Mode, No Sale, Paid Out/In, Returns, and Gift Cards).
- **L-BOSS Back Office:** Database Maintenance (`PLU-001`), Price Batches, Green Satellite Push, Report Viewer & Demo $100 Limit Reset (`Report_Blank.sql`), CSV Import, and View Log (`U/S/N/Ck/Lo` audit trail).
- **PosSetup & Utilities:** Device Manager, Terminal Manager, Receipt Editor, Tender/Tax/Security configuration, POS Skin selector, `PosSend`/`PosRcv`, and `L-Alert` monitor.
- **Staging Lab:** Interactive verification of the General Staging Procedure (Windows setup, Services/SQL, `C:\Program Files (x86)\Logivision\` & `C:\Lpos\`, Printer/OPOS/Port checks, and final sign-off).
- **Complete Guide:** Full searchable manual covering everything from the *L-BOSS & L-POS Programmer's Guide*, *Demo Guide*, and *General Staging Procedure Checklist* with live search highlighting.
- **12 Guided Missions:** Auto-graded hands-on scenarios with progress tracking.

## Project Layout (for the next student maintaining this)

**Edit the files in `src/`, then run `build.ps1`.** `app.html` is generated — changes made directly to it are overwritten on the next build.

```
src/
  index.html        Page skeleton. Lines like  <!-- @include views/topbar.html -->  pull in the files below.
  styles/           CSS, one file per area (base colours/theme, app shell, L-POS, classic Win32 look, L-BOSS, tour, guide, drawer/modals)
  views/            HTML markup: sidebar, top bar, one file per view (view-0-home … view-6-missions), missions drawer, modal, tour popover
  scripts/          JavaScript, loaded in numbered order:
    01-core-state.js       saved state, desktop-host save/load bridge, toast messages
    02-navigation.js       switching views, sidebar, theme
    03-lpos-register.js    L-POS register engine (keys, scanning, tenders, reads)
    04-lboss.js            L-BOSS back office screens
    05-tools.js            PosSetup & utilities tab
    06-staging.js          Staging Lab checklist
    07-guide.js            Complete Guide content + search
    08-missions.js         the 12 missions and their auto-grading checks
    09-tour.js             beginner guided tour steps
    10-startup.js          runs once the page has loaded
```

| File | What it is |
|------|------------|
| `build.ps1` | Combines `src/` into `app.html`, copies it to `index.html`, then compiles `LogiVisionTrainer.exe` and runs its smoke test. |
| `app.html` / `index.html` | **Generated.** The whole trainer as one self-contained file (open directly in Edge, or embedded in the exe). |
| `Program.cs` | Small Windows wrapper: embeds `app.html`, serves it from a local-only web server (`127.0.0.1`, random port), opens it in an Edge/Chrome app window, and saves progress via `/api/load` and `/api/save`. |
| `app.ico` | App / tray icon. |
| `LogiVisionTrainer.exe` | The built app. Commit it after rebuilding so others can just download and run it. |

Notes:
- All scripts end up in **one** `<script>` block in that order, so they share variables and functions just like before the split. Keep plain scripts (no `import`/`export`).
- Include markers must be alone on their line; the marker's indentation is added to every line of the included file.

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
