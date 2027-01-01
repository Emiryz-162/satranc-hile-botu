@echo off
rem Bunu tarayıcı çalıştırır, sen çift tıklama. Kurulum için üst klasördeki DEVRE-KUR.bat dosyasını kullan.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0devre.ps1"
