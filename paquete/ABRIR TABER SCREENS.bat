@echo off
chcp 65001 >nul
title Taber Screens
cd /d "%~dp0"
echo "%~dp0" | find /i "\Temp\" >nul
if not errorlevel 1 (
  echo.
  echo  ============================================================
  echo   ESPERA: estas abriendo Taber Screens desde dentro del ZIP.
  echo   1. Cierra esta ventana.
  echo   2. Clic derecho sobre el ZIP ^> "Extraer todo..." ^> Extraer.
  echo   3. Abre la carpeta nueva y da doble clic en ABRIR TABER SCREENS.
  echo  ============================================================
  echo.
  pause
  exit /b
)
if /i "%PROCESSOR_ARCHITECTURE%"=="AMD64" goto x64
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" goto x64
echo Abriendo Taber Screens (Windows de 32 bits)...
"para-windows-32-bits\node.exe" "para-windows-32-bits\taber-screens.js"
goto fin
:x64
echo Abriendo Taber Screens...
"TaberScreens.exe"
:fin
echo.
echo  Taber Screens se cerro.
echo  Si no fue a proposito, toma una foto de esta ventana y mandasela a Ricardo.
echo.
pause
