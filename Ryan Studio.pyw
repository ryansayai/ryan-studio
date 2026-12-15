import sys
from pathlib import Path

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root))
(root / 'data').mkdir(exist_ok=True)
sys.stderr = sys.stdout = (root / 'data' / 'run.log').open('a', encoding='utf-8', buffering=1)
try:
    from studio import launch
    launch()
except Exception:
    import traceback
    traceback.print_exc()
    if '--serve' not in sys.argv:
        import ctypes
        ctypes.windll.user32.MessageBoxW(0, '启动失败，请查看 data/run.log 中的错误信息。', 'Ryan Studio', 16)
