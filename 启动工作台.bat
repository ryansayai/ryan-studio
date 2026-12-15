@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Ryan Studio · 本地启动器

where python >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Python，请先安装 Python 3.10 或更高版本：https://www.python.org/downloads/
  echo 安装时请务必勾选 "Add Python to PATH"。
  pause
  exit /b 1
)

python -c "import fastapi, uvicorn, openpyxl" >nul 2>nul
if errorlevel 1 (
  echo [首次启动] 正在安装依赖 fastapi / uvicorn / openpyxl ...
  python -m pip install -r requirements.txt
  if errorlevel 1 (
    echo [提示] 官方源安装失败，尝试使用清华镜像源...
    python -m pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
  )
)

echo [启动中] 正在打开 Ryan Studio（本机地址 http://127.0.0.1:18736）...
where pythonw >nul 2>nul
if not errorlevel 1 (
  start "" pythonw "%~dp0Ryan Studio.pyw"
) else (
  python "%~dp0studio.py"
  if errorlevel 1 pause
)
