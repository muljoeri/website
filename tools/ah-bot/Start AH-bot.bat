@echo off
rem Mulkuik AH-bot: dubbelklik om te starten. De eerste keer wordt alles geinstalleerd.
title Mulkuik AH-bot
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto geennode

if exist ".geinstalleerd" goto start
echo Eerste keer: de bot wordt geinstalleerd. Dit duurt een paar minuten...
echo.
call npm install --no-fund --no-audit
if errorlevel 1 goto fout
call npx playwright install chromium
if errorlevel 1 goto fout
echo ok> ".geinstalleerd"
echo.
echo Installatie klaar.
echo.

:start
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "(New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path"`) do set "MULKUIK_DOWNLOADS=%%D"
node bot.mjs %*
echo.
pause
exit /b

:geennode
echo Node.js is niet gevonden. Installeer de LTS-versie van nodejs.org
echo en dubbelklik daarna opnieuw op dit bestand.
start "" https://nodejs.org
echo.
pause
exit /b 1

:fout
echo.
echo Installeren is mislukt. Controleer je internetverbinding en probeer het opnieuw.
echo Lukt het niet, stuur dan de tekst hierboven door.
pause
exit /b 1
