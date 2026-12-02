@echo off
title GastoClaro - Servidor Local
cd /d "%~dp0"

echo ==================================================
echo   GastoClaro - Tu dinero, mejor organizado
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js instalado en este equipo.
  echo Descargalo desde https://nodejs.org/ e intenta de nuevo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias por primera vez...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] No se pudieron instalar las dependencias.
    pause
    exit /b 1
  )
)

echo Iniciando GastoClaro y abriendo en tu navegador...
echo (Deja esta ventana abierta mientras uses la app. Presiona Ctrl+C para cerrar.)
echo.
call npm.cmd run dev -- --open
if errorlevel 1 (
  echo.
  echo [ERROR] Ocurrio un problema al iniciar GastoClaro.
  pause
)
