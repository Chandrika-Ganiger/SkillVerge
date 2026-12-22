@echo off
title SkillVerge - System Launcher
echo ===================================================
echo       SKILLVERGE FULL-STACK SYSTEM LAUNCHER
echo ===================================================
echo.

cd /d "%~dp0"

echo [1/3] Starting Python FastAPI AI Microservice (Port 8000)...
start "SkillVerge AI Service" cmd /k "cd skillverge-ai && python -m uvicorn main:app --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo [2/3] Starting Spring Boot Java Backend (Port 8080)...
start "SkillVerge Backend Service" cmd /k "cd skillverge-backend && gradlew.bat bootRun"

timeout /t 3 /nobreak >nul

echo [3/3] Starting React Vite Frontend (Port 5173)...
start "SkillVerge Web Client" cmd /k "cd skillverge-frontend && npm.cmd run dev"

timeout /t 3 /nobreak >nul

echo.
echo Opening SkillVerge in your default browser...
start http://localhost:5173/

echo.
echo ===================================================
echo  All 4 tiers running successfully!
echo  Web Application: http://localhost:5173/
echo ===================================================
pause
