# PowerShell sample to upload an audio file to the voice cloning endpoint
$token = "Bearer YOUR_TOKEN"
$filePath = "C:\path\to\your\audio.wav"

$resp = Invoke-RestMethod -Uri "http://localhost:5000/api/voice-cloning/clone" -Method Post -Headers @{ Authorization = $token } -Form @{ audio = Get-Item $filePath; custom_name = 'powershell-test' }

Write-Output "Status: $($resp | ConvertTo-Json -Depth 1)" 
