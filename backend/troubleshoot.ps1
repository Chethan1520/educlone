# Troubleshooting Script for EduClone Network Issues
Write-Host "EduClone Network Troubleshooting" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if port 5000 is in use
Write-Host "1. Checking if port 5000 is in use..." -ForegroundColor Yellow
try {
    $portCheck = netstat -an | Select-String ":5000"
    if ($portCheck) {
        Write-Host "✅ Port 5000 is in use:" -ForegroundColor Green
        Write-Host $portCheck -ForegroundColor White
    } else {
        Write-Host "❌ Port 5000 is not in use (server not running)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Could not check port status" -ForegroundColor Red
}
Write-Host ""

# Check if we can reach localhost:5000
Write-Host "2. Testing connection to localhost:5000..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5000/health" -TimeoutSec 3 -ErrorAction Stop
    Write-Host "✅ Server is responding!" -ForegroundColor Green
    Write-Host "Status Code:" $response.StatusCode -ForegroundColor Green
    Write-Host "Response:" $response.Content -ForegroundColor Green
} catch {
    Write-Host "❌ Cannot connect to localhost:5000" -ForegroundColor Red
    Write-Host "Error:" $_.Exception.Message -ForegroundColor Red
}
Write-Host ""

# Check MongoDB connection
Write-Host "3. Testing MongoDB connection..." -ForegroundColor Yellow
try {
    $mongoTest = Test-NetConnection -ComputerName "127.0.0.1" -Port 27017 -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($mongoTest.TcpTestSucceeded) {
        Write-Host "✅ MongoDB is accessible on localhost:27017" -ForegroundColor Green
    } else {
        Write-Host "❌ MongoDB is not accessible on localhost:27017" -ForegroundColor Red
        Write-Host "   Make sure MongoDB is installed and running" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Could not test MongoDB connection" -ForegroundColor Red
}
Write-Host ""

# Check frontend connection (if running)
Write-Host "4. Testing frontend connection..." -ForegroundColor Yellow
try {
    $frontendTest = Test-NetConnection -ComputerName "127.0.0.1" -Port 5173 -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($frontendTest.TcpTestSucceeded) {
        Write-Host "✅ Frontend is running on localhost:5173" -ForegroundColor Green
    } else {
        Write-Host "ℹ Frontend is not running on localhost:5173" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Could not test frontend connection" -ForegroundColor Red
}
Write-Host ""

Write-Host "=== TROUBLESHOOTING STEPS ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "If server is not running:" -ForegroundColor Yellow
Write-Host "1. Navigate to backend folder and run:" -ForegroundColor White
Write-Host "   cd 'c:\Users\91869\Downloads\bolt\project\backend'" -ForegroundColor Green
Write-Host "   npm start" -ForegroundColor Green
Write-Host ""
Write-Host "2. Or double-click: start-server.bat" -ForegroundColor White
Write-Host ""
Write-Host "If MongoDB is not running:" -ForegroundColor Yellow
Write-Host "1. Start MongoDB service" -ForegroundColor White
Write-Host "2. Or install MongoDB if not installed" -ForegroundColor White
Write-Host ""
Write-Host "If still having issues:" -ForegroundColor Yellow
Write-Host "1. Check Windows Firewall settings" -ForegroundColor White
Write-Host "2. Try running as Administrator" -ForegroundColor White
Write-Host "3. Check antivirus software blocking ports" -ForegroundColor White