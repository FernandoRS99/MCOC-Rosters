@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Ambiente local ausente. Consulte BANCO-LOCAL.md.
  pause
  exit /b 1
)
echo MCOC Rosters local: http://127.0.0.1:8767
echo Mantenha esta janela aberta enquanto usa o site.
".venv\Scripts\python.exe" -m uvicorn server.app:create_app --factory --host 127.0.0.1 --port 8767
pause
