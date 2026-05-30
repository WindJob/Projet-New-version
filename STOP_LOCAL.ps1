# Stop all uvicorn processes started by START_LOCAL.ps1
Write-Host "Stopping all ProLink microservices..." -ForegroundColor Yellow
Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like "*uvicorn*" -or $_.MainWindowTitle -like "*uvicorn*"
} | ForEach-Object {
    Write-Host "  Stopping PID $($_.Id)" -ForegroundColor Gray
    $_ | Stop-Process -Force
}
# Fallback: kill all python processes running uvicorn by checking their arguments via WMI
$procs = Get-WmiObject Win32_Process -Filter "Name='python.exe'" | Where-Object { $_.CommandLine -like "*uvicorn*" }
foreach ($p in $procs) {
    Write-Host "  Stopping PID $($p.ProcessId)" -ForegroundColor Gray
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
}
Write-Host "Done." -ForegroundColor Green
