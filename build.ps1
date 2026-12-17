# Builds LogiVision Training Studio (web only) from the source files in src\.
#
#   1. Combines src\index.html and every file it includes into one self-contained app.html.
#   2. Compiles LogiVisionClassServer.exe, the web server (ServerMain.cs + ClassServer.cs, app.html embedded),
#      with the C# compiler built into Windows (.NET Framework 4.x), and runs its smoke test.
#   3. Compiles LogiVisionServerSetup.exe, the one-file setup tool for the company's web server
#      (ServerSetup.cs, LogiVisionClassServer.exe embedded), and runs its self-test.
#
# Usage (from this folder):
#   powershell -ExecutionPolicy Bypass -File .\build.ps1             # full build
#   powershell -ExecutionPolicy Bypass -File .\build.ps1 -HtmlOnly   # just app.html, for quick testing
param([switch]$HtmlOnly)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-SourceText([string]$path) {
    if (-not (Test-Path $path)) { throw "Included file not found: $path" }
    # Normalize line endings so the output is identical whatever Git does to CRLF/LF on checkout.
    return ([IO.File]::ReadAllText((Resolve-Path $path), $utf8NoBom)) -replace "`r`n", "`n"
}

# ---- Step 1: combine src\ into app.html ----
# A line like   "    <!-- @include scripts/03-lpos-register.js -->"   is replaced by that file's
# contents, with every non-empty line indented by the marker's leading spaces.
$includePattern = '^( *)<!-- @include (\S+) -->\s*$'
$out = New-Object System.Collections.Generic.List[string]
foreach ($line in (Read-SourceText 'src\index.html').Split("`n")) {
    $m = [regex]::Match($line, $includePattern)
    if (-not $m.Success) { $out.Add($line); continue }
    $indent = $m.Groups[1].Value
    $incPath = $m.Groups[2].Value
    # Guard (IM10): real store data must never be built into the app.
    if ($incPath -match '^(\.\./)*dump/' -or $incPath -match 'dump[\\/]') { throw "Build refused: '$incPath' is in dump/ (real store data stays on this PC only)." }
    $incFull = Join-Path 'src' $incPath
    if ((Get-Item $incFull).Length -gt 300KB) { throw "Build refused: '$incPath' is larger than 300 KB. A pasted catalog? Real store data must not be built in." }
    $text = Read-SourceText $incFull
    $text = $text -replace "`n$", ''   # drop the file's final newline
    foreach ($partLine in $text.Split("`n")) {
        if ($partLine.Length -gt 0) { $out.Add($indent + $partLine) } else { $out.Add('') }
    }
}
$html = [string]::Join("`n", $out)
$prevSize = 0; if (Test-Path (Join-Path $PSScriptRoot 'app.html')) { $prevSize = (Get-Item (Join-Path $PSScriptRoot 'app.html')).Length }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'app.html'), $html, $utf8NoBom)
Write-Host ("Combined src\ into app.html ({0:N0} bytes)." -f $utf8NoBom.GetByteCount($html))
if ($prevSize -gt 0 -and ($utf8NoBom.GetByteCount($html) - $prevSize) -gt 200KB) { Write-Warning ("app.html grew by {0:N0} bytes since the last build. Check that no store data was added." -f ($utf8NoBom.GetByteCount($html) - $prevSize)) }
if ($HtmlOnly) { return }

# ---- Step 2: compile the web server, LogiVisionClassServer.exe ----
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { throw "C# compiler not found at $csc" }

& $csc /nologo /target:exe /optimize+ /win32icon:app.ico /resource:app.html,app.html `
    /r:System.dll,System.Data.dll,System.ServiceProcess.dll,System.Web.Extensions.dll /out:LogiVisionClassServer.exe ServerMain.cs ClassServer.cs
if ($LASTEXITCODE -ne 0) { throw "Build failed: LogiVisionClassServer.exe (csc exit code $LASTEXITCODE)" }

# The class API test uses SQL Server LocalDB when it is installed (or LV_SMOKE_SQL); without either it is skipped.
# WaitForExit, not -Wait: LocalDB may start its database process as a child, and -Wait would wait for that too.
$p = Start-Process .\LogiVisionClassServer.exe -ArgumentList '--smoke-test' -PassThru -WindowStyle Hidden
$null = $p.Handle   # keep the handle, or ExitCode comes back empty
$p.WaitForExit()
if ($p.ExitCode -ne 0) { throw "Smoke test FAILED: LogiVisionClassServer.exe (exit code $($p.ExitCode))" }
Write-Host "Built LogiVisionClassServer.exe - smoke test passed." -ForegroundColor Green

# ---- Step 3: compile the setup tool, LogiVisionServerSetup.exe ----
& $csc /nologo /target:winexe /optimize+ /win32icon:app.ico /resource:LogiVisionClassServer.exe,LogiVisionClassServer.exe `
    /r:System.dll,System.Core.dll,System.Data.dll,System.Drawing.dll,System.ServiceProcess.dll,System.Web.Extensions.dll,System.Windows.Forms.dll /out:LogiVisionServerSetup.exe ServerSetup.cs
if ($LASTEXITCODE -ne 0) { throw "Build failed: LogiVisionServerSetup.exe (csc exit code $LASTEXITCODE)" }
$p = Start-Process .\LogiVisionServerSetup.exe -ArgumentList '--self-test' -PassThru -WindowStyle Hidden
$null = $p.Handle
$p.WaitForExit()
if ($p.ExitCode -ne 0) { throw "Self-test FAILED: LogiVisionServerSetup.exe (exit code $($p.ExitCode))" }
Write-Host "Built LogiVisionServerSetup.exe - copy this one file to the web server and run it." -ForegroundColor Green
