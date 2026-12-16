# Rebuilds LogiVisionTrainer.exe from Program.cs + app.html using the C# compiler built into Windows (.NET Framework 4.x).
# Usage:  powershell -ExecutionPolicy Bypass -File .\build.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { throw "C# compiler not found at $csc" }

# index.html is kept as an identical copy of app.html for opening directly in a browser.
Copy-Item app.html index.html -Force

& $csc /nologo /target:winexe /optimize+ /win32icon:app.ico /resource:app.html,app.html `
    /r:System.dll,System.Windows.Forms.dll,System.Drawing.dll /out:LogiVisionTrainer.exe Program.cs
if ($LASTEXITCODE -ne 0) { throw "Build failed (csc exit code $LASTEXITCODE)" }

# winexe has no console, so check the smoke test by exit code (0 = passed).
$p = Start-Process .\LogiVisionTrainer.exe -ArgumentList '--smoke-test' -Wait -PassThru -WindowStyle Hidden
if ($p.ExitCode -ne 0) { throw "Smoke test FAILED (exit code $($p.ExitCode))" }
Write-Host "Built LogiVisionTrainer.exe - smoke test passed." -ForegroundColor Green
