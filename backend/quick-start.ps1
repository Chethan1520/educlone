# Quick Server Check and Start Script
Write-Host "EduClone Server Check & Start" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

# Navigate to backend directory
Set-Location "c:\Users\91869\Downloads\bolt\project\backend"

# Check if server is already running
Write-Host "Checking if server is already running..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5000/health" -TimeoutSec 3 -ErrorAction Stop
    Write-Host "✅ Server is already running on localhost:5000" -ForegroundColor Green
    Write-Host "Status:" $response.StatusCode -ForegroundColor Green
} catch {
    Write-Host "❌ Server is not running on localhost:5000" -ForegroundColor Red
    Write-Host ""
    
    # Check if dependencies are installed
    if (!(Test-Path "node_modules")) {
        Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
        npm install
        Write-Host ""
    }
    
    Write-Host "🚀 Starting the server..." -ForegroundColor Yellow
    Write-Host "Press Ctrl+C to stop the server when done" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "After server starts, you should see:" -ForegroundColor Green
    Write-Host "- 'Connected to MongoDB'" -ForegroundColor Green
    Write-Host "- 'EduClone backend server running on port 5000'" -ForegroundColor Green
    Write-Host ""
    
    # Start the server
    npm start
}