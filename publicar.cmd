@echo off
cd /d "%~dp0"
".venv\Scripts\python.exe" -m server.publish %*
if errorlevel 1 pause
