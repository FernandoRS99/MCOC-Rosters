"""Janela Windows do Slim Rosters; banco e Git permanecem na pasta do projeto."""
import ctypes
import json
import logging
import os
import socket
import sys
import threading
import time
import traceback
from pathlib import Path
from urllib.request import urlopen


def project_root():
    candidates = [Path(sys.executable).resolve().parent.parent] if getattr(sys, "frozen", False) else [Path(__file__).resolve().parent]
    for path in candidates:
        if (path / "index.html").is_file() and (path / ".git").exists():
            return path
    raise RuntimeError("Não foi encontrada a pasta do projeto. Mantenha SlimRosters.exe dentro da pasta dist e use o atalho da área de trabalho.")


def main():
    root = project_root()
    os.environ["MCOC_PROJECT_ROOT"] = str(root)
    os.environ["MCOC_DB_PATH"] = str(root / "local-data" / "rosters.sqlite3")
    os.chdir(root)
    data = root / "local-data"
    data.mkdir(exist_ok=True)
    logging.basicConfig(filename=data / "slim-rosters.log", level=logging.INFO, encoding="utf-8")
    ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("Fernando.SlimRosters")
    kernel = ctypes.windll.kernel32
    kernel.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_bool, ctypes.c_wchar_p]
    kernel.CreateMutexW.restype = ctypes.c_void_p
    mutex = kernel.CreateMutexW(None, False, "Local\\FernandoSlimRosters")
    if kernel.GetLastError() == 183:
        user = ctypes.windll.user32
        user.FindWindowW.restype = ctypes.c_void_p
        handle = user.FindWindowW(None, "Slim Rosters")
        if handle:
            user.ShowWindow(ctypes.c_void_p(handle), 9)
            user.SetForegroundWindow(ctypes.c_void_p(handle))
        return
    import uvicorn
    import webview
    from server.app import create_app

    # Refuse to attach to an unrelated listener; the app owns its server lifecycle.
    with socket.socket() as probe:
        try:
            probe.bind(("127.0.0.1", 8767))
        except OSError:
            raise RuntimeError("A porta 8767 já está em uso. Feche o iniciar-local.cmd antes de abrir o aplicativo.")
    app = create_app()
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8767, log_config=None, access_log=False))
    worker = threading.Thread(target=server.run, daemon=True)
    worker.start()
    for attempt in range(100):
        try:
            with urlopen("http://127.0.0.1:8767/api/status", timeout=1) as response:
                if json.load(response).get("mode") == "local":
                    break
        except OSError:
            time.sleep(.1)
    else:
        raise RuntimeError("O banco local não iniciou. Confira local-data/slim-rosters.log.")

    frontend_version = (root / "index.html").stat().st_mtime_ns
    window = webview.create_window("Slim Rosters", f"http://127.0.0.1:8767/?v={frontend_version}#slimcrazy99", width=1320, height=900, min_size=(850, 650), background_color="#080d12")

    def closing():
        if app.state.publish_job["state"] == "running":
            ctypes.windll.user32.MessageBoxW(None, "Aguarde a conclusão da publicação antes de fechar o Slim Rosters.", "Publicação em andamento", 0x40)
            return False

    window.events.closing += closing
    try:
        # Keep WebView2's writable user-data folder on the local profile drive.
        # Preserve the former workspace profile for recovery; do not delete it.
        webview_profile = Path(os.environ.get("LOCALAPPDATA", str(data))) / "SlimRosters" / "WebView"
        webview_profile.mkdir(parents=True, exist_ok=True)
        webview.start(gui="edgechromium", private_mode=False, storage_path=str(webview_profile), icon=str(root / "assets" / "app" / "slim-rosters.ico"))
    finally:
        server.should_exit = True
        worker.join(timeout=5)
        kernel.CloseHandle.argtypes = [ctypes.c_void_p]
        kernel.CloseHandle(mutex)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        logging.error(traceback.format_exc())
        ctypes.windll.user32.MessageBoxW(None, str(error), "Slim Rosters — não foi possível iniciar", 0x10)
        raise SystemExit(1)
