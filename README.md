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

| File | What it is |
|------|------------|
| `app.html` | **The whole trainer** — UI, simulator logic, missions, and guide content in one self-contained HTML file. This is the file you edit. |
| `index.html` | Identical copy of `app.html` (kept in sync automatically by `build.ps1`). |
| `Program.cs` | Small Windows wrapper: embeds `app.html`, serves it from a local-only web server (`127.0.0.1`, random port), opens it in an Edge/Chrome app window, and saves progress via `/api/load` and `/api/save`. |
| `app.ico` | App / tray icon. |
| `build.ps1` | Rebuilds `LogiVisionTrainer.exe` and runs its smoke test. |
| `LogiVisionTrainer.exe` | The built app. Rebuild it after every change to `app.html` or `Program.cs`. |

## Rebuilding `LogiVisionTrainer.exe`

No Visual Studio or SDK needed — it uses the C# compiler that ships with Windows (.NET Framework 4.x). From this folder run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The script copies `app.html` to `index.html`, compiles the exe with `app.html` embedded, and runs `LogiVisionTrainer.exe --smoke-test` (checks the embedded page and the save/load round trip). It prints a green "smoke test passed" line on success.
