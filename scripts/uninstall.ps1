param(
    [string]$EudicDir = "",
    [switch]$NoRestart,
    [switch]$ElevatedWorker
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $ScriptDir "Resolve-EudicPath.ps1")

$ResolvedDir = Resolve-EudicInstallDir -ExplicitDir $EudicDir
if (-not $ResolvedDir) {
    Write-Error "Could not locate Eudic installation folder. Pass -EudicDir '<path>' manually."
    exit 1
}

$TransDir = Join-Path $ResolvedDir "dat\res\translation"
$IndexHtml = Join-Path $TransDir "index.html"
$BackupHtml = Join-Path $TransDir "index.html.ecta-backup"
$EudicExe = Join-Path $ResolvedDir "eudic.exe"

$wasRunning = [bool](Get-Process -Name "eudic" -ErrorAction SilentlyContinue)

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
    $argList = @(
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$PSCommandPath`"",
        "-EudicDir", "`"$ResolvedDir`"",
        "-NoRestart",
        "-ElevatedWorker"
    )
    $proc = Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList $argList -Wait -PassThru
    if ($proc.ExitCode -ne 0) { exit $proc.ExitCode }

    if (-not $NoRestart -and $wasRunning -and (Test-Path $EudicExe)) {
        Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
            CommandLine      = "`"$EudicExe`""
            CurrentDirectory = $ResolvedDir
        } | Out-Null
    }
    Write-Host "Restored original Eudic translation UI in: $ResolvedDir" -ForegroundColor Green
    exit 0
}

if (-not $NoRestart -and -not $ElevatedWorker -and $wasRunning) {
    Stop-Process -Name "eudic" -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 600
}

if (Test-Path $BackupHtml) {
    Copy-Item -Path $BackupHtml -Destination $IndexHtml -Force
    Remove-Item -Path $BackupHtml -Force
} elseif (Test-Path $IndexHtml) {
    $html = Get-Content -Path $IndexHtml -Raw -Encoding UTF8
    $html = $html -replace '<link rel="stylesheet" href="custom-translate-api\.css">\s*', ''
    $html = $html -replace '<script src="custom-translate-api\.js"></script>\s*', ''
    [System.IO.File]::WriteAllText($IndexHtml, $html, (New-Object System.Text.UTF8Encoding($false)))
}

Remove-Item -Path (Join-Path $TransDir "custom-translate-api.css") -Force -ErrorAction SilentlyContinue
Remove-Item -Path (Join-Path $TransDir "custom-translate-api.js") -Force -ErrorAction SilentlyContinue

if (-not $NoRestart -and -not $ElevatedWorker -and $wasRunning -and (Test-Path $EudicExe)) {
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine      = "`"$EudicExe`""
        CurrentDirectory = $ResolvedDir
    } | Out-Null
}

Write-Host "Restored original Eudic translation UI." -ForegroundColor Green
