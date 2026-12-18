@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall.ps1" %*
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Uninstallation encountered an error.
    pause
    exit /b %ERRORLEVEL%
)
