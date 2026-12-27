@echo off
setlocal
pushd "%~dp0" || exit /b 1

where.exe npm.cmd >nul 2>&1
if errorlevel 1 (
    echo Node.js and npm are required to start Cortexa AI.
    goto :failed
)

if not exist "node_modules\electron\dist\electron.exe" (
    echo Installing Cortexa AI dependencies...
    call npm.cmd ci --include=dev
    if errorlevel 1 goto :failed
)

echo Building Cortexa AI...
call npm.cmd run build
if errorlevel 1 goto :failed

set "NODE_ENV=production"
set "ELECTRON_RUN_AS_NODE="
start "Cortexa AI" "%CD%\node_modules\electron\dist\electron.exe" .
if errorlevel 1 goto :failed

popd
exit /b 0

:failed
echo.
echo Cortexa AI could not start. Review the error above.
popd
pause
exit /b 1
