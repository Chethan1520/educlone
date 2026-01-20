# Startup script for EduClone backend
# This script will help you start the server and run tests

Write-Host "Starting EduClone Backend Server..."
Write-Host "=================================="

# Navigate to backend directory
Set-Location "c:\Users\91869\Downloads\bolt\project\backend"

# Check if MongoDB is running (optional)
Write-Host "Checking if MongoDB is accessible..."
try {
    $mongoTest = Test-NetConnection -ComputerName "127.0.0.1" -Port 27017 -InformationLevel Quiet
    if ($mongoTest.TcpTestSucceeded) {
        Write-Host "✓ MongoDB is accessible on localhost:27017"
    } else {
        Write-Host "⚠ MongoDB may not be running on localhost:27017"
        Write-Host "  Please make sure MongoDB is started"
    }
} catch {
    Write-Host "⚠ Could not test MongoDB connection"
}

Write-Host ""

# Install dependencies if needed
if (!(Test-Path "node_modules")) {
    Write-Host "Installing dependencies..."
    npm install
    Write-Host ""
}

# Start the server
Write-Host "Starting server..."
Write-Host "Press Ctrl+C to stop the server"
Write-Host ""

npm start