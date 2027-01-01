@echo off
title Bingo Bingold - deixe esta janela aberta
cd /d "%~dp0"

rem Se o bingo ja estiver ligado, so abre o navegador.
curl -s -m 3 http://127.0.0.1:5173 | findstr /c:"Bingold" >nul
if not errorlevel 1 (
  start "" http://127.0.0.1:5173
  exit /b
)

echo Ligando o bingo... deixe esta janela aberta enquanto estiver jogando.
echo Para desligar, feche esta janela.
echo.
call npm run dev -- --strictPort --open

echo.
echo O bingo parou. Se apareceu "Port 5173 is already in use", feche o outro sistema que esta aberto e tente de novo.
pause
