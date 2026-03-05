@echo off
REM Real Estate Backend Deployment Script for Windows
REM This script helps deploy the application to production

echo 🚀 Starting Real Estate Backend Deployment...

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed. Please install Node.js 18+ first.
    exit /b 1
)

echo [INFO] Node.js version check passed: 
node --version

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm is not installed. Please install npm first.
    exit /b 1
)

REM Install dependencies
echo [INFO] Installing dependencies...
npm ci --production
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies.
    exit /b 1
)

REM Check if .env file exists
if not exist ".env" (
    echo [WARNING] .env file not found. Copying from .env.example...
    if exist ".env.example" (
        copy ".env.example" ".env"
        echo [WARNING] Please configure your .env file with proper values before running the application.
    ) else (
        echo [ERROR] .env.example file not found. Please create .env file manually.
        exit /b 1
    )
)

REM Build the application
echo [INFO] Building the application...
npm run build
if errorlevel 1 (
    echo [ERROR] Build failed.
    exit /b 1
)

REM Check if build was successful
if not exist "dist" (
    echo [ERROR] Build failed. dist directory not found.
    exit /b 1
)

echo [INFO] Build completed successfully.

REM Create logs directory if it doesn't exist
if not exist "logs" (
    echo [INFO] Creating logs directory...
    mkdir logs
)

REM Create PM2 ecosystem file
echo [INFO] Creating PM2 ecosystem file...
(
echo module.exports = {
echo   apps: [{
echo     name: 'real-estate-backend',
echo     script: './dist/index.js',
echo     instances: 'max',
echo     exec_mode: 'cluster',
echo     env: {
echo       NODE_ENV: 'production',
echo       PORT: process.env.PORT ^|^| 3000
echo     },
echo     error_file: './logs/pm2-error.log',
echo     out_file: './logs/pm2-out.log',
echo     log_file: './logs/pm2-combined.log',
echo     time: true,
echo     max_memory_restart: '1G',
echo     node_args: '--max-old-space-size=1024'
echo   }]
echo };
) > ecosystem.config.js

echo [INFO] PM2 ecosystem file created.

echo.
echo [INFO] 🎉 Deployment completed successfully!
echo.
echo Next steps:
echo 1. Configure your .env file with proper values
echo 2. Start the application using one of these methods:
echo    - Direct: npm start
echo    - PM2: pm2 start ecosystem.config.js
echo.
echo 3. Check application status:
echo    - Health: curl http://localhost:3000/health
echo    - Info: curl http://localhost:3000/
echo.
echo [INFO] Happy coding! 🚀

pause