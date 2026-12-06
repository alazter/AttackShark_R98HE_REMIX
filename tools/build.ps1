<#
.SYNOPSIS
  Rebuilds the sanitized Attack Shark Driver v4 3.2.20 (R98 HE) installer from the ORIGINAL vendor installer.

.DESCRIPTION
  Nothing from the vendor is stored in this repository: you supply the original installer, and this
  script downloads the third-party components from their official sources, verifying SHA-256:
    - Electron 45.5.0 win32-x64 (github.com/electron/electron, checked against SHASUMS256.txt)
    - LibreHardwareMonitor 0.9.6 (github.com/LibreHardwareMonitor) - PawnIO instead of WinRing0
    - rcedit 2.0.0 (github.com/electron/rcedit)
  Steps: extract -> sanitize.cjs -> apply_ui.cjs -> remove elevate.exe / systeminformation ->
  swap LibreHardwareMonitor -> swap Electron runtime -> icon/version (rcedit) -> fuses -> NSIS installer.

  Requirements on PATH: node (>= 20), npm, 7z, makensis.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\build.ps1 -OriginalInstaller "C:\Downloads\Attack Shark_v4_setup_3.2.20_WIN20260616.exe"
#>
param(
  [Parameter(Mandatory = $true)][string]$OriginalInstaller,
  [string]$Root = (Split-Path -Parent $PSScriptRoot),   # repository root
  [string]$BuildDir,                                     # default: <Root>\build\app
  [string]$OutDir,                                       # default: <Root>\dist
  [string]$CacheDir                                      # default: <Root>\_cache (downloads)
)
$ErrorActionPreference = 'Stop'
$Tools = $PSScriptRoot
if (-not $BuildDir) { $BuildDir = Join-Path $Root 'build\app' }
if (-not $OutDir)   { $OutDir   = Join-Path $Root 'dist' }
if (-not $CacheDir) { $CacheDir = Join-Path $Root '_cache' }

$ORIGINAL_SHA256 = 'b2550631ba456c2f5fb50390dd811f87c62990ef6d2506097516c8d0a17a450b'
$ELECTRON_VER    = 'v45.5.0'
$LHM_URL         = 'https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/download/v0.9.6/LibreHardwareMonitor.zip'
$LHM_SHA256      = '086d9f1b5a99e643edc2cfaaac16051685b551e4c5ac0b32a57c58c0e529c001'
$RCEDIT_URL      = 'https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe'
$RCEDIT_SHA256   = '3e7801db1a5edbec91b49a24a094aad776cb4515488ea5a4ca2289c400eade2a'
$LHM_DLLS = 'BlackSharp.Core','DiskInfoToolkit','RAMSPDToolkit-NDD','HidSharp','LibreHardwareMonitorLib','System.Memory','System.Buffers','System.Numerics.Vectors','System.Runtime.CompilerServices.Unsafe'

function Step($m) { Write-Host "==> $m" -ForegroundColor Cyan }
function Need($cmd) { if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "'$cmd' not found on PATH" } }
function Sha($p) { (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower() }
function Fetch($url, $file, $sha) {
  if (-not (Test-Path -LiteralPath $file) -or ($sha -and (Sha $file) -ne $sha)) {
    Write-Host "    download $url"
    & curl.exe -sL --fail -o $file $url; if ($LASTEXITCODE) { throw "download failed: $url" }
  }
  if ($sha -and (Sha $file) -ne $sha) { throw "SHA-256 mismatch for $file" }
}
function Run($exe) { & $exe @args; if ($LASTEXITCODE) { throw "$exe failed ($LASTEXITCODE)" } }

'node','npm','7z','makensis' | ForEach-Object { Need $_ }
New-Item -ItemType Directory -Force $CacheDir, $OutDir | Out-Null

Step 'Verify original installer'
if ((Sha $OriginalInstaller) -ne $ORIGINAL_SHA256) { throw "Unexpected installer SHA-256 (expected $ORIGINAL_SHA256)" }

Step 'Extract installer'
$tmp = Join-Path $CacheDir 'extract'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Run 7z x $OriginalInstaller "-o$tmp\nsis" -y | Out-Null
if (Test-Path $BuildDir) { Remove-Item $BuildDir -Recurse -Force }
Run 7z x "$tmp\nsis\`$PLUGINSDIR\app-32.7z" "-o$BuildDir" -y | Out-Null
$App = Join-Path $BuildDir 'resources\app'

Step 'Sanitize app code (sanitize.cjs)'
Run node "$Tools\sanitize.cjs" $App

Step 'UI layer: pt-BR, theme, flags, logo, AI entry, resizable window (apply_ui.cjs)'
Run node "$Tools\apply_ui.cjs" $App

Step 'Features: key labels, keep-signed-in, icons, bigger sidebar (apply_features.cjs)'
Run node "$Tools\apply_features.cjs" $App

Step 'Remove elevate.exe and the systeminformation package'
Remove-Item (Join-Path $BuildDir 'resources\elevate.exe') -Force
Remove-Item (Join-Path $App 'node_modules\systeminformation') -Recurse -Force
$pj = Join-Path $App 'package.json'
[IO.File]::WriteAllText($pj, ([IO.File]::ReadAllText($pj) -replace '\r?\n\s*"systeminformation": "[^"]+",', ''))

Step 'LibreHardwareMonitor 0.9.6 (PawnIO, no WinRing0)'
$lhmZip = Join-Path $CacheDir 'LibreHardwareMonitor-0.9.6.zip'; Fetch $LHM_URL $lhmZip $LHM_SHA256
$lhm = Join-Path $CacheDir 'lhm096'; if (Test-Path $lhm) { Remove-Item $lhm -Recurse -Force }
Run 7z x $lhmZip "-o$lhm" -y | Out-Null
foreach ($d in $LHM_DLLS) { Copy-Item (Join-Path $lhm "$d.dll") (Join-Path $App 'iot_manager') -Force }

Step "Electron $ELECTRON_VER runtime"
$ez = Join-Path $CacheDir "electron-$ELECTRON_VER-win32-x64.zip"
$sums = Join-Path $CacheDir "electron-$ELECTRON_VER-SHASUMS256.txt"
Fetch "https://github.com/electron/electron/releases/download/$ELECTRON_VER/SHASUMS256.txt" $sums $null
$esha = ((Select-String -LiteralPath $sums -Pattern "electron-$ELECTRON_VER-win32-x64\.zip$").Line -split ' ')[0]
Fetch "https://github.com/electron/electron/releases/download/$ELECTRON_VER/electron-$ELECTRON_VER-win32-x64.zip" $ez $esha
$e = Join-Path $CacheDir 'electron'; if (Test-Path $e) { Remove-Item $e -Recurse -Force }
Run 7z x $ez "-o$e" -y | Out-Null
'Attack Shark Driver v4.exe','chrome_100_percent.pak','chrome_200_percent.pak','d3dcompiler_47.dll','ffmpeg.dll','icudtl.dat','libEGL.dll','libGLESv2.dll','LICENSE.electron.txt','LICENSES.chromium.html','resources.pak','snapshot_blob.bin','v8_context_snapshot.bin','vk_swiftshader.dll','vk_swiftshader_icd.json','vulkan-1.dll' |
  ForEach-Object { Remove-Item (Join-Path $BuildDir $_) -Force -ErrorAction SilentlyContinue }
Remove-Item (Join-Path $BuildDir 'locales') -Recurse -Force
Get-ChildItem $e -File | Where-Object { $_.Name -notin 'version', 'LICENSE', 'electron.exe' } | ForEach-Object { Copy-Item $_.FullName $BuildDir }
Copy-Item (Join-Path $e 'LICENSE') (Join-Path $BuildDir 'LICENSE.electron.txt')
Copy-Item (Join-Path $e 'locales') (Join-Path $BuildDir 'locales') -Recurse
$exe = Join-Path $BuildDir 'Attack Shark Driver v4.exe'
Copy-Item (Join-Path $e 'electron.exe') $exe

Step 'Icon and version info (rcedit)'
$rc = Join-Path $CacheDir 'rcedit-x64.exe'; Fetch $RCEDIT_URL $rc $RCEDIT_SHA256
Run $rc $exe --set-icon (Join-Path $Tools 'app_icon.ico') --set-file-version '3.2.20' --set-product-version '3.2.20.0' `
  --set-version-string 'FileDescription' 'Attack Shark Driver v4' --set-version-string 'ProductName' 'Attack Shark Driver v4' `
  --set-version-string 'InternalName' 'Attack Shark Driver v4' --set-version-string 'OriginalFilename' 'Attack Shark Driver v4.exe' `
  --set-version-string 'CompanyName' 'Attack Shark Driver v4 (repacote sanitizado)' --set-version-string 'LegalCopyright' 'Copyright (c) 2026 Attack Shark Driver v4'

Step 'Electron fuses (RunAsNode/NODE_OPTIONS/--inspect off, cookie encryption on)'
Push-Location $Tools
try { $log = & cmd.exe /d /c "npm ci --no-audit --no-fund 2>&1"; if ($LASTEXITCODE) { $log | Write-Host; throw "npm ci failed ($LASTEXITCODE)" } }
finally { Pop-Location }
Run node (Join-Path $Tools 'fuses.cjs') $exe

Step 'NSIS installer'
Run makensis /V2 "/DROOT=$Root" "/DBUILD=$BuildDir" "/DOUTDIR=$OutDir" (Join-Path $Tools 'installer.nsi')
$out = Join-Path $OutDir 'Attack Shark_v4_setup_3.2.20_sanitizado.exe'
Write-Host ("Done: {0}  SHA-256 {1}" -f $out, (Sha $out)) -ForegroundColor Green
