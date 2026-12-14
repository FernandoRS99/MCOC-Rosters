# Build Windows: .venv\Scripts\python.exe -m PyInstaller --noconfirm SlimRosters.spec
from pathlib import Path
root = Path(SPECPATH)
a = Analysis(
    [str(root / 'slim_rosters.py')], pathex=[str(root)], binaries=[],
    datas=[(str(root / 'assets' / 'app' / 'slim-rosters.ico'), 'assets/app')],
    hiddenimports=['server.app','server.publish','server.database', 'uvicorn.lifespan.on', 'uvicorn.loops.auto', 'uvicorn.protocols.http.h11_impl', 'uvicorn.protocols.websockets.auto', 'webview.platforms.edgechromium'],
    hookspath=[], hooksconfig={}, runtime_hooks=[],
    excludes=['PyQt5','PyQt6','PySide2','PySide6','pytest','tkinter'], noarchive=False, optimize=0,
)
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, a.binaries, a.datas, [], name='SlimRosters-Atualizado',
    debug=False, bootloader_ignore_signals=False, strip=False, upx=False,
    console=False, disable_windowed_traceback=False,
    icon=str(root / 'assets' / 'app' / 'slim-rosters.ico'))
