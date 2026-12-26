@echo off
chcp 65001 >nul
title Lemniscata - equações para Word
setlocal
set "PASTA=%LOCALAPPDATA%\Lemniscata"
set "CHAVE=HKCU\Software\Microsoft\Office\16.0\WEF\Developer"

reg delete "%CHAVE%" /v "{{ID}}" /f >nul 2>&1
if exist "%PASTA%\manifest.xml" del "%PASTA%\manifest.xml"
if exist "%PASTA%" rmdir "%PASTA%"

echo.
echo  O suplemento "Lemniscata" foi removido. Feche o Word e volte a abri-lo.
echo.
pause
