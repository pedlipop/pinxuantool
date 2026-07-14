@echo off
title OmniSuite - Sinatra Web Service Launcher
echo ===================================================
echo [OmniSuite] Booting up Sinatra Ruby Web Service...
echo ===================================================
set PATH=C:\Ruby33-x64\bin;%PATH%
cd "%~dp0\backend"

:: Verify Ruby is installed
ruby -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Ruby is not installed or not in your system PATH!
    echo Please install Ruby from: https://rubyinstaller.org/
    echo and ensure 'ruby' is added to your environment variables.
    pause
    exit /b
)

:: Check if bundler is installed and install gems
echo [OmniSuite] Verifying Ruby Gems...
gem list -i bundler >nul 2>&1
if %errorlevel% neq 0 (
    echo [OmniSuite] Installing Bundler...
    gem install bundler
)

echo [OmniSuite] Running bundle install...
call bundle install

:: Start Sinatra API App
echo.
echo [OmniSuite] Starting Sinatra Server on http://localhost:4567 ...
echo Press Ctrl+C in this window to stop the server.
echo.
ruby app.rb
pause
