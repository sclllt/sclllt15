@echo off
rem Double-click to preview the SCLLLT15 site. It builds the site, opens your browser
rem and reloads the page whenever you save a change in the src folder.
title SCLLLT15 site
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed. Get the LTS version from https://nodejs.org
  echo  then double-click this file again.
  echo.
  pause
  exit /b 1
)

rem The site has no packages to install. If one is ever added to package.json, install it first.
if exist package-lock.json if not exist node_modules (
  echo Installing packages...
  call npm install
)

where npm >nul 2>nul
if errorlevel 1 (
  node dev.mjs --open
) else (
  call npm run dev
)
pause
