@echo off
chcp 65001 >nul
title Lemniscata - equações para Word
setlocal
set "PASTA=%LOCALAPPDATA%\Lemniscata"
set "CHAVE=HKCU\Software\Microsoft\Office\16.0\WEF\Developer"

echo.
echo  A instalar "Lemniscata" no Word...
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
echo  Instalado. FALTA UM PASSO, dentro do Word:
echo.
echo    1. Feche o Word, se estiver aberto, volte a abri-lo e abra um documento.
echo    2. Vá aos Suplementos (Add-ins) e escolha "Lemniscata":
echo         Microsoft 365 ........ separador Base, botão Suplementos
echo         Office 2016 a 2024 ... separador Inserir, Os Meus Suplementos
echo.
echo  O painel não aparece sozinho. Se não vir "Lemniscata", procure em
echo  "Suplementos de programador".
echo.
pause
