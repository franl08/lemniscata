@echo off
chcp 65001 >nul
title Equações para Word
setlocal
set "PASTA=%LOCALAPPDATA%\Lemniscata"
set "CHAVE=HKCU\Software\Microsoft\Office\16.0\WEF\Developer"

echo.
echo  A instalar "Equações" no Word...
echo.
if not exist "%PASTA%" mkdir "%PASTA%"
curl.exe -fsSL "{{BASE_URL}}manifest.xml" -o "%PASTA%\manifest.xml"
if errorlevel 1 (
  echo  Não foi possível descarregar o suplemento. Verifique a ligação à Internet e tente de novo.
  echo.
  pause
  exit /b 1
)
reg add "%CHAVE%" /v "{{ID}}" /t REG_SZ /d "%PASTA%\manifest.xml" /f >nul
if errorlevel 1 (
  echo  O Windows não deixou registar o suplemento. O computador pode ter restrições.
  echo.
  pause
  exit /b 1
)
echo  Pronto. Feche o Word, se estiver aberto, e volte a abri-lo.
echo  O botão "Escrever equação" fica no separador Base.
echo.
pause
