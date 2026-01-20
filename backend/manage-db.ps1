# User Management Helper Script for EduClone
param(
    [string]$Action = "",
    [string]$Email = ""
)

# Navigate to backend directory
Set-Location "c:\Users\91869\Downloads\bolt\project\backend"

Write-Host "EduClone User Management Tool" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan
Write-Host ""

if ($Action -eq "") {
    Write-Host "Available commands:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. List all users:" -ForegroundColor Green
    Write-Host "   .\manage-db.ps1 -Action list" -ForegroundColor White
    Write-Host ""
    Write-Host "2. Check if email exists:" -ForegroundColor Green
    Write-Host "   .\manage-db.ps1 -Action check -Email 'gagan@gmail.com'" -ForegroundColor White
    Write-Host ""
    Write-Host "3. Delete a user:" -ForegroundColor Red
    Write-Host "   .\manage-db.ps1 -Action delete -Email 'gagan@gmail.com'" -ForegroundColor White
    Write-Host ""
    Write-Host "4. Quick check for gagan@gmail.com:" -ForegroundColor Green
    Write-Host "   .\manage-db.ps1 -Action gagan" -ForegroundColor White
    Write-Host ""
    return
}

switch ($Action.ToLower()) {
    "list" {
        Write-Host "Listing all users in database..." -ForegroundColor Yellow
        node manage-users.js list
    }
    "check" {
        if ($Email -eq "") {
            Write-Host "Error: Please provide an email address" -ForegroundColor Red
            Write-Host "Example: .\manage-db.ps1 -Action check -Email 'gagan@gmail.com'" -ForegroundColor Yellow
            return
        }
        Write-Host "Checking if email exists: $Email" -ForegroundColor Yellow
        node manage-users.js check $Email
    }
    "delete" {
        if ($Email -eq "") {
            Write-Host "Error: Please provide an email address" -ForegroundColor Red
            Write-Host "Example: .\manage-db.ps1 -Action delete -Email 'gagan@gmail.com'" -ForegroundColor Yellow
            return
        }
        Write-Host "WARNING: This will permanently delete the user!" -ForegroundColor Red
        $confirm = Read-Host "Are you sure you want to delete user '$Email'? (yes/no)"
        if ($confirm.ToLower() -eq "yes") {
            node manage-users.js delete $Email
        } else {
            Write-Host "Deletion cancelled." -ForegroundColor Yellow
        }
    }
    "gagan" {
        Write-Host "Quick check for gagan@gmail.com..." -ForegroundColor Yellow
        node manage-users.js check "gagan@gmail.com"
    }
    default {
        Write-Host "Unknown action: $Action" -ForegroundColor Red
        Write-Host "Use: list, check, delete, or gagan" -ForegroundColor Yellow
    }
}