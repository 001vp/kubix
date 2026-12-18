@echo off
setlocal EnableExtensions DisableDelayedExpansion
if exist "%~dp0runtime\node.exe" goto portable
where.exe node.exe >nul 2>nul
if errorlevel 1 goto missing
node.exe -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto missing
node.exe "%~dp0cli.js" %*
exit /b %errorlevel%

:portable
"%~dp0runtime\node.exe" "%~dp0cli.js" %*
exit /b %errorlevel%

:missing
if /i "%~1"=="studio" goto studio
if "%~1"=="" goto browser
echo KUBIX CMD requires Node.js 22 or newer for command-line arguments. 1>&2
echo Run kubix.cmd without arguments for the offline browser console. 1>&2
exit /b 2

:browser
start "" "%~dp0KUBIX-CMD.html"
exit /b %errorlevel%

:studio
start "" "%~dp0index.html"
exit /b %errorlevel%
