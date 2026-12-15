#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PY_BIN="${PYTHON:-python3}"
if ! command -v "$PY_BIN" >/dev/null 2>&1; then
  echo "[错误] 未检测到 python3，请先安装 Python 3.10+"
  exit 1
fi

if ! "$PY_BIN" -c "import fastapi, uvicorn, openpyxl" >/dev/null 2>&1; then
  echo "[首次启动] 正在安装依赖 fastapi / uvicorn / openpyxl ..."
  "$PY_BIN" -m pip install -r requirements.txt
fi

echo "[启动中] Ryan Studio 运行在 http://127.0.0.1:${RYAN_PORT:-18736}"
exec "$PY_BIN" studio.py
