@echo off
setlocal
pushd "%~dp0"
call python -B serve.py
if errorlevel 1 pause
popd
endlocal
