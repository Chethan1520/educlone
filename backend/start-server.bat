@echo off
echo EduClone Server Startup
echo ======================
echo.

cd /d "c:\Users\91869\Downloads\bolt\project\backend"

echo Checking if dependencies are installed...
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    echo.
)

echo Starting the server...
echo Press Ctrl+C to stop the server when done
echo.
echo After server starts, you should see:
echo - Connected to MongoDB
echo - EduClone backend server running on port 5000
echo.

npm start

pause