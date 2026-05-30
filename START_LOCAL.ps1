# ============================================================
# ProLink Enterprise - Local Startup Script
# Run this from the project root: .\START_LOCAL.ps1
# ============================================================

$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Definition
$PG_BIN = "C:\Program Files\PostgreSQL\17\bin"
$PYTHON = "C:\Python314\python.exe"

# Force UTF-8 for all Python subprocesses (fixes Unicode print crashes on Windows)
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  ProLink Enterprise - Local Development Server" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# ── Step 1: Start PostgreSQL service (requires admin) ────────
Write-Host "`n[1/3] Starting PostgreSQL..." -ForegroundColor Yellow
$pgStatus = (Get-Service -Name "postgresql-x64-17" -ErrorAction SilentlyContinue).Status
if ($pgStatus -ne "Running") {
    try {
        Start-Service "postgresql-x64-17" -ErrorAction Stop
        Start-Sleep -Seconds 2
        Write-Host "  ✓ PostgreSQL started" -ForegroundColor Green
    } catch {
        Write-Host "  ✗ Could not start PostgreSQL automatically." -ForegroundColor Red
        Write-Host "    Run this script as Administrator, or start the service manually:" -ForegroundColor Yellow
        Write-Host "    Start-Service postgresql-x64-17" -ForegroundColor Gray
    }
} else {
    Write-Host "  ✓ PostgreSQL already running" -ForegroundColor Green
}

# ── Step 2: Create database if missing ───────────────────────
Write-Host "`n[2/3] Initialising database..." -ForegroundColor Yellow
$env:PGPASSWORD = "12032004"
$dbExists = & "$PG_BIN\psql.exe" -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='platform_db'" 2>$null
if ($dbExists -ne "1") {
    & "$PG_BIN\createdb.exe" -U postgres platform_db 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Database 'platform_db' created" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Could not create database (is PostgreSQL running?)" -ForegroundColor Red
    }
} else {
    Write-Host "  ✓ Database 'platform_db' already exists" -ForegroundColor Green
}

# ── Step 3: Start all microservices ──────────────────────────
Write-Host "`n[3/3] Starting microservices..." -ForegroundColor Yellow

$services = @(
    @{ Name = "API Gateway";       Dir = "api-gateway";            Port = 8000 },
    @{ Name = "Auth Service";      Dir = "auth-service";           Port = 8001 },
    @{ Name = "User Service";      Dir = "user-service";           Port = 8002 },
    @{ Name = "Category Service";  Dir = "category-service";       Port = 8003 },
    @{ Name = "Content Service";   Dir = "content-service";        Port = 8004 },
    @{ Name = "Messaging Service"; Dir = "messaging-service";      Port = 8005 },
    @{ Name = "Review Service";    Dir = "review-service";         Port = 8006 },
    @{ Name = "Payment Service";   Dir = "payment-service";        Port = 8007 },
    @{ Name = "Verify AI Service"; Dir = "verification-ai-service";Port = 8008 },
    @{ Name = "Chatbot Service";   Dir = "chatbot-service";        Port = 8009 },
    @{ Name = "Notification Svc";  Dir = "notification-service";   Port = 8010 },
    @{ Name = "Mission Service";   Dir = "mission-service";         Port = 8011 }
)

foreach ($svc in $services) {
    $svcPath = Join-Path $ROOT $svc.Dir
    $logFile = Join-Path $ROOT "logs\$($svc.Dir).log"

    # Create logs directory
    $logsDir = Join-Path $ROOT "logs"
    if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir | Out-Null }

    $proc = Start-Process -FilePath $PYTHON `
        -ArgumentList "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", $svc.Port, "--reload" `
        -WorkingDirectory $svcPath `
        -RedirectStandardOutput $logFile `
        -RedirectStandardError "$logFile.err" `
        -PassThru -WindowStyle Hidden

    Write-Host "  ✓ $($svc.Name.PadRight(22)) → http://localhost:$($svc.Port)  (PID $($proc.Id))" -ForegroundColor Green
}

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "  All services launched!" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend  : http://localhost:3000  (cd frontend-react && npm start)" -ForegroundColor White
Write-Host "  API Docs  : http://localhost:8001/docs  (auth), /8002/docs, etc." -ForegroundColor White
Write-Host "  Logs      : .\logs\<service>.log" -ForegroundColor White
Write-Host ""
Write-Host "  pgAdmin connection:" -ForegroundColor Yellow
Write-Host "    Host: localhost  Port: 5432  User: postgres  Pass: 12032004  DB: platform_db" -ForegroundColor Gray
Write-Host ""
Write-Host "  Press Ctrl+C to stop (or kill individual PIDs above)." -ForegroundColor DarkGray
Write-Host ""

# Keep script alive so the user sees the output
Read-Host "Press Enter to exit this window (services continue running in background)"
