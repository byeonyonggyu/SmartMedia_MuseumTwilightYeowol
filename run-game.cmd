@echo off
setlocal
cd /d "%~dp0"
set "ELECTRON_RUN_AS_NODE="
set "GAME_ELECTRON=%~dp0node_modules\electron\dist\electron.exe"
if exist "%GAME_ELECTRON%" goto launch
set "GAME_ELECTRON=%~dp0..\node_modules\electron\dist\electron.exe"
if exist "%GAME_ELECTRON%" goto launch
if not exist "%~dp0electron-path.local.txt" goto missing
set "GAME_ELECTRON="
set /p "GAME_ELECTRON="<"%~dp0electron-path.local.txt"
if defined GAME_ELECTRON if exist "%GAME_ELECTRON%" goto launch
:missing
echo Electron was not found. Run npm install in this folder and retry.
echo On this PC, copy electron-path.local.txt beside this launcher.
pause
exit /b 1
:launch
"%GAME_ELECTRON%" "%~dp0."
if errorlevel 1 pause
