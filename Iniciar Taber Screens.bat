@echo off
title Taber Screens
cd /d "%~dp0"
if exist "TaberScreens.exe" (
  "TaberScreens.exe"
  goto :fin
)
where node >nul 2>nul
if errorlevel 1 (
  echo No encontre TaberScreens.exe ni Node.js.
  echo Copia TaberScreens.exe en esta carpeta, o instala Node.js desde nodejs.org
  pause
  goto :fin
)
node servidor\taber-screens.js
:fin
pause
