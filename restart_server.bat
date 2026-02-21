@echo off
echo Stopping Node processes...
taskkill /F /IM node.exe
echo Starting DILON AI Server...
cd backend
start cmd /k "node server.js"
echo Done! Please refresh your browser.
pause
