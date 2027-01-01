@echo off
chcp 65001 >nul
title Devre kaldırma
if exist "%~dp0sistem\devre.ps1" goto var
echo.
echo   Önce ZIP dosyasını bir klasöre çıkarman gerekiyor.
echo   İndirdiğin ZIP'e sağ tıkla, "Tümünü ayıkla" de, sonra çıkan klasörde bu dosyaya yeniden çift tıkla.
echo.
goto son
:var
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sistem\devre.ps1" -Kaldir
:son
pause
