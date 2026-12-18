function Resolve-EudicInstallDir {
    param(
        [string]$ExplicitDir = ""
    )

    function Test-ValidEudicDir([string]$Candidate) {
        if ([string]::IsNullOrWhiteSpace($Candidate)) { return $false }
        $clean = $Candidate.Trim().Trim('"')
        return (Test-Path (Join-Path $clean "dat\res\translation\index.html"))
    }

    # 1. Explicit parameter
    if (Test-ValidEudicDir $ExplicitDir) {
        return (Resolve-Path $ExplicitDir.Trim().Trim('"')).Path
    }

    # 2. Currently running eudic.exe process
    try {
        $proc = Get-Process -Name "eudic" -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($proc -and $proc.Path) {
            $dir = Split-Path -Parent $proc.Path
            if (Test-ValidEudicDir $dir) { return $dir }
        }
    } catch {}

    # 3. Registry eudic:// URL protocol handler
    $protocolKeys = @(
        "HKCU:\Software\Classes\eudic\shell\open\command",
        "HKLM:\Software\Classes\eudic\shell\open\command"
    )
    foreach ($rk in $protocolKeys) {
        try {
            if (Test-Path $rk) {
                $cmd = (Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue).'(default)'
                if ($cmd -match '^"([^"]+\\eudic\.exe)"') {
                    $dir = Split-Path -Parent $Matches[1]
                    if (Test-ValidEudicDir $dir) { return $dir }
                }
            }
        } catch {}
    }

    # 4. Registry Uninstall keys
    $uninstallRoots = @(
        "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
        "HKLM:\Software\Wow6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*",
        "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*"
    )
    foreach ($root in $uninstallRoots) {
        try {
            $items = Get-ItemProperty -Path $root -ErrorAction SilentlyContinue |
                Where-Object { $_.DisplayName -match "eudic|欧路词典" -or $_.InstallLocation -match "eudic" }
            foreach ($item in $items) {
                if (Test-ValidEudicDir $item.InstallLocation) {
                    return (Resolve-Path $item.InstallLocation).Path
                }
                if ($item.DisplayIcon -match '^"?([^",]+\\eudic\.exe)') {
                    $dir = Split-Path -Parent $Matches[1]
                    if (Test-ValidEudicDir $dir) { return $dir }
                }
            }
        } catch {}
    }

    # 5. Common installation paths across fixed drives
    $candidates = @()
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Programs\eudic")
    }
    $drives = Get-PSDrive -PSProvider FileSystem -ErrorAction SilentlyContinue |
        Where-Object { $_.Root -match '^[A-Z]:\\$' }
    foreach ($d in $drives) {
        $candidates += (Join-Path $d.Root "Program Files\eudic")
        $candidates += (Join-Path $d.Root "Program Files (x86)\eudic")
        $candidates += (Join-Path $d.Root "Programs\eudic")
    }
    foreach ($cand in $candidates) {
        if (Test-ValidEudicDir $cand) {
            return (Resolve-Path $cand).Path
        }
    }

    return $null
}
