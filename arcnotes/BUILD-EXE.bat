@echo off
title ArcNotes - Build EXE
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org then run this again.
  pause
  exit /b 1
)
echo Installing dependencies...
call npm install
if errorlevel 1 goto fail
echo Building Windows installer and portable exe...
call npm run build
if errorlevel 1 goto fail
echo.
echo Done! Open the "dist" folder: ArcNotes Setup 1.0.0.exe (installer) and ArcNotes 1.0.0.exe (portable).
start "" dist
pause
exit /b 0
:fail
echo Something went wrong. See the messages above.
pause
exit /b 1
