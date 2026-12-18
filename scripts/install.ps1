param(
    [string]$EudicDir = "",
    [switch]$NoRestart,
    [switch]$ElevatedWorker
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Split-Path -Parent $ScriptDir

. (Join-Path $ScriptDir "Resolve-EudicPath.ps1")

$ResolvedDir = Resolve-EudicInstallDir -ExplicitDir $EudicDir
if (-not $ResolvedDir) {
    Write-Host "Could not auto-detect Eudic installation folder." -ForegroundColor Yellow
    if (-not $ElevatedWorker -and [Environment]::UserInteractive) {
        $inputDir = Read-Host "Please enter your Eudic installation folder (e.g. C:\Program Files\eudic)"
        $ResolvedDir = Resolve-EudicInstallDir -ExplicitDir $inputDir
    }
    if (-not $ResolvedDir) {
        Write-Error "Eudic installation not found. Pass -EudicDir '<path to eudic folder>' to specify it manually."
        exit 1
    }
}

$TransDir = Join-Path $ResolvedDir "dat\res\translation"
$IndexHtml = Join-Path $TransDir "index.html"
$BackupHtml = Join-Path $TransDir "index.html.ecta-backup"
$SrcDir = Join-Path $RepoRoot "src"
$EudicExe = Join-Path $ResolvedDir "eudic.exe"

if (-not (Test-Path (Join-Path $SrcDir "custom-translate-api.js"))) {
    Write-Error "Missing source files in: $SrcDir"
    exit 1
}

$wasRunning = [bool](Get-Process -Name "eudic" -ErrorAction SilentlyContinue)

# Check if we already have write permission to $TransDir or need Administrator elevation
$needsElevation = $false
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    try {
        $probe = Join-Path $TransDir ".ecta_write_test_$([guid]::NewGuid().ToString('N'))"
        [System.IO.File]::WriteAllText($probe, "ok")
        Remove-Item -Path $probe -Force -ErrorAction SilentlyContinue
    } catch {
        $needsElevation = $true
    }
}

if ($needsElevation) {
    if (-not $NoRestart -and $wasRunning) {
        Stop-Process -Name "eudic" -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 600
    }

    Write-Host "Requesting Administrator permission to update files in '$TransDir'..." -ForegroundColor Cyan
    $argList = @(
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$PSCommandPath`"",
        "-EudicDir", "`"$ResolvedDir`"",
        "-NoRestart",
        "-ElevatedWorker"
    )
    $proc = Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList $argList -Wait -PassThru
    if ($proc.ExitCode -ne 0) {
        Write-Error "Elevated installation failed with exit code $($proc.ExitCode)."
        exit $proc.ExitCode
    }

    if (-not $NoRestart -and (Test-Path $EudicExe)) {
        Write-Host "Launching Eudic..." -ForegroundColor Cyan
        Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
            CommandLine      = "`"$EudicExe`""
            CurrentDirectory = $ResolvedDir
        } | Out-Null
    }
    Write-Host "Successfully installed Custom Translation API Switcher into: $ResolvedDir" -ForegroundColor Green
    exit 0
}

Write-Host "Installing Custom Translation API Switcher into '$ResolvedDir'..." -ForegroundColor Cyan

if (-not $NoRestart -and -not $ElevatedWorker -and $wasRunning) {
    Stop-Process -Name "eudic" -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 600
}

# 1. Back up clean original index.html once
$origContent = Get-Content -Path $IndexHtml -Raw -Encoding UTF8
if (-not (Test-Path $BackupHtml)) {
    if ($origContent -notmatch "custom-translate-api\.js") {
        Copy-Item -Path $IndexHtml -Destination $BackupHtml -Force
        Write-Host "Backed up original index.html -> index.html.ecta-backup" -ForegroundColor Green
    }
}

# 2. Copy CSS & JS modules
Copy-Item -Path (Join-Path $SrcDir "custom-translate-api.css") -Destination (Join-Path $TransDir "custom-translate-api.css") -Force
Copy-Item -Path (Join-Path $SrcDir "custom-translate-api.js") -Destination (Join-Path $TransDir "custom-translate-api.js") -Force

# 3. Idempotently inject stylesheet & pre-boot script into index.html
$html = if (Test-Path $BackupHtml) { Get-Content -Path $BackupHtml -Raw -Encoding UTF8 } else { $origContent }
$html = $html -replace '<link rel="stylesheet" href="custom-translate-api\.css">\s*', ''
$html = $html -replace '<script src="custom-translate-api\.js"></script>\s*', ''

if ($html -match '</head>') {
    $html = $html -replace '</head>', '<link rel="stylesheet" href="custom-translate-api.css"></head>'
}
if ($html -match '<script src="runtime\.js"') {
    $html = $html -replace '<script src="runtime\.js"', '<script src="custom-translate-api.js"></script><script src="runtime.js"'
} else {
    $html = $html -replace '</body>', '<script src="custom-translate-api.js"></script></body>'
}

[System.IO.File]::WriteAllText($IndexHtml, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Updated index.html and copied custom-translate-api.js / custom-translate-api.css." -ForegroundColor Green

if (-not $NoRestart -and -not $ElevatedWorker -and (Test-Path $EudicExe)) {
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine      = "`"$EudicExe`""
        CurrentDirectory = $ResolvedDir
    } | Out-Null
}

Write-Host "Successfully installed Custom Translation API Switcher!" -ForegroundColor Green
