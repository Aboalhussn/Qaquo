@echo off
setlocal
title Qaquo
cd /d "%~dp0"
rem Arabic letters need the UTF-8 code page. The old one comes back at the end.
for /f "tokens=2 delims=:." %%a in ('chcp') do set "OLDCP=%%a"
chcp 65001 >nul 2>nul

if not exist "package.json" goto notfound
where node >nul 2>nul
if errorlevel 1 goto nonode
node -e "var v=process.versions.node.split('.').map(Number);process.exit(v[0]==20?(v[1]<19?1:0):v[0]==22?(v[1]<12?1:0):v[0]<23?1:0)"
if errorlevel 1 goto oldnode

node scripts\start.mjs --check
if not errorlevel 1 goto run
echo.
echo   First time: downloading the parts of the game. This needs internet, one or two minutes.
echo.
call npm install --include=dev --no-audit --no-fund
if errorlevel 1 goto noinstall

:run
node scripts\start.mjs %*
if errorlevel 1 goto failed
goto end

:notfound
echo.
echo   The game files are not next to this file.
echo   If you opened it inside a ZIP, extract the whole ZIP first, then open start.bat again.
goto hold

:nonode
echo.
echo   Node.js is not installed. It is free.
echo   1. Open https://nodejs.org and download the LTS version
echo   2. Install it, just press Next until the end
echo   3. Open start.bat again
goto hold

:oldnode
echo.
echo   Your Node.js is too old:
node -v
echo   Download the new LTS version from https://nodejs.org , install it, then open start.bat again.
goto hold

:noinstall
echo.
echo   The download did not finish. Check the internet and open start.bat again.
goto hold

:failed
echo.
echo   The game stopped. The reason is written above.

:hold
echo.
pause

:end
if defined OLDCP chcp %OLDCP% >nul 2>nul
endlocal
