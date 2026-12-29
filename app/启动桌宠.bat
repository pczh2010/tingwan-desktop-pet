# 启动.bat —— 双击启动听晚桌宠
@echo off
cd /d "%~dp0"
start "" "node_modules\electron\dist\electron.exe" .
