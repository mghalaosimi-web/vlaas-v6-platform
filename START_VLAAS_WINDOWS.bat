@echo off
chcp 65001 >nul
title M.GH.AL ^| VLaaS v6.0 - Local 3D Cloud Lab
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 start_vlaas.py
    goto :end
)
where python >nul 2>&1
if %errorlevel%==0 (
    python start_vlaas.py
    goto :end
)
echo [ERROR] Python 3 is not installed or not in PATH.
echo Please install Python 3.10+ from https://www.python.org/downloads/
pause
:end
