@echo off
REM Deployment script for Server Monitor (Windows)

setlocal enabledelayedexpansion

echo 🚀 Deploying Server Monitor...

set ENVIRONMENT=%1
if "%ENVIRONMENT%"=="" set ENVIRONMENT=production

set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

echo 📦 Environment: %ENVIRONMENT%
echo 📁 Project Directory: %PROJECT_DIR%

REM Backend setup
echo.
echo ================================
echo 🔧 Setting up Backend
echo ================================

cd /d "%PROJECT_DIR%backend"

if not exist "venv" (
    echo 📝 Creating Python virtual environment...
    python -m venv venv
)

echo 📦 Installing backend dependencies...
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet

if not exist ".env" (
    echo ⚠️  .env file not found. Copying from .env.example...
    copy .env.example .env
    echo ✏️  Please edit backend\.env with your configuration
)

echo ✅ Backend setup complete!

REM Frontend setup
echo.
echo ================================
echo 🔧 Setting up Frontend
echo ================================

cd /d "%PROJECT_DIR%frontend"

if not exist "node_modules" (
    echo 📦 Installing frontend dependencies...
    call npm install --silent
) else (
    echo 📦 Frontend dependencies already installed
)

if not exist ".env.local" (
    echo ⚠️  .env.local file not found. Copying from .env.example...
    copy .env.example .env.local
    echo ✏️  Please edit frontend\.env.local with your configuration
)

echo 🔨 Building frontend...
call npm run build

echo ✅ Frontend setup complete!

REM Production or development output
if /i "%ENVIRONMENT%"=="production" (
    echo.
    echo ================================
    echo 📊 Production Build Summary
    echo ================================
    
    echo Backend:
    echo    - Start with: gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000
    echo    - Or use: docker-compose up -d
    echo.
    echo Frontend:
    echo    - Ready in: frontend\dist
    echo    - Serve with: npm install -g serve ^& serve -s dist -l 3000
    echo    - Or deploy to: Vercel, Netlify, or your static host
) else (
    echo.
    echo ================================
    echo 🚀 Development Setup Complete
    echo ================================
    echo.
    echo 🚀 To start development:
    echo.
    echo Terminal 1 ^(Backend^):
    echo   cd backend
    echo   venv\Scripts\activate.bat
    echo   uvicorn main:app --reload
    echo.
    echo Terminal 2 ^(Frontend^):
    echo   cd frontend
    echo   npm run dev
    echo.
    echo Then open: http://localhost:5173
)

echo.
echo ================================
echo Deployment Complete! ✨
echo ================================

pause
