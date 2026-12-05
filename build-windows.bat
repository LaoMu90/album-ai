@echo off
chcp 65001 >nul
title Dong goi Lumina Album Studio cho Windows (.exe)

echo ============================================================
echo   LUMINA ALBUM STUDIO - DONG GOI PHAN MEM WINDOWS (.EXE)
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [LOI] May tinh chua cai dat Node.js.
  echo Vui long tai Node.js LTS tai: https://nodejs.org/
  echo Sau khi cai xong, chay lai tep build-windows.bat nay.
  pause
  exit /b 1
)

echo [1/3] Dang cai dat thu vien va cong cu dong goi Electron...
call npm install
if %errorlevel% neq 0 goto :error

call npm install -D electron electron-builder
if %errorlevel% neq 0 goto :error

echo.
echo [2/3] Dang bien dich giao dien ung dung...
call npm run build
if %errorlevel% neq 0 goto :error

echo.
echo [3/3] Dang dong goi file cai dat .EXE va ban Portable...
call npx electron-builder --config electron-builder.json --win
if %errorlevel% neq 0 goto :error

echo.
echo ============================================================
echo   HOAN TAT! File .EXE nam trong thu muc: release\
echo   - Lumina Album Studio-1.0.0-nsis.exe     (Bo cai dat)
echo   - Lumina Album Studio-1.0.0-portable.exe (Chay ngay)
echo ============================================================
explorer release
pause
exit /b 0

:error
echo.
echo [LOI] Qua trinh dong goi gap su co. Vui long kiem tra ket noi mang va thu lai.
pause
exit /b 1
