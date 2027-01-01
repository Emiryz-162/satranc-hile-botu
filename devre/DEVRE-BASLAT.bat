@echo off
chcp 65001 >nul
title Devre (oynarken kapatma)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0devre.ps1"
pause
