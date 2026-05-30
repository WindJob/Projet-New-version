# ================================================================
#  START_ALL.ps1  -  MENWork Enterprise : demarrage complet
#  Usage :  .\START_ALL.ps1          (demarrage normal)
#           .\START_ALL.ps1 -Force   (arrete tout et relance)
# ================================================================
param([switch]$Force)

$ROOT   = Split-Path -Parent $MyInvocation.MyCommand.Definition
$PYTHON = "C:\Python314\python.exe"
$LOGS   = Join-Path $ROOT "logs"
if (-not (Test-Path $LOGS)) { New-Item -ItemType Directory -Path $LOGS | Out-Null }

$env:PYTHONUTF8       = "1"
$env:PYTHONIOENCODING = "utf-8"

function Write-Ok   ($m) { Write-Host "  [ OK ]  $m" -ForegroundColor Green  }
function Write-Warn ($m) { Write-Host "  [WARN]  $m" -ForegroundColor Yellow }
function Write-Err  ($m) { Write-Host "  [ KO ]  $m" -ForegroundColor Red    }
function Write-Info ($m) { Write-Host "  [ .. ]  $m" -ForegroundColor Cyan   }

function Kill-Port($port) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 600 }
}

function Wait-Port($port, $maxSec = 60) {
    for ($i = 1; $i -le $maxSec; $i++) {
        try { Invoke-RestMethod "http://localhost:$port/health" -TimeoutSec 1 -ErrorAction Stop | Out-Null; return $true }
        catch { Start-Sleep -Seconds 1 }
    }
    return $false
}

function Start-Svc($name, $dir, $port) {
    $label  = $name.PadRight(24)
    $svcDir = Join-Path $ROOT $dir
    $logOut = Join-Path $LOGS "$dir.log"
    $logErr = Join-Path $LOGS "$dir.err"

    if (-not (Test-Path $svcDir)) { Write-Err "$label dossier '$dir' introuvable"; return }

    if ($Force) { Kill-Port $port }

    $already = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($already -and -not $Force) { Write-Ok "$label deja actif   :$port"; return }

    Write-Info "$label demarrage...  :$port"

    Start-Process -FilePath $PYTHON `
        -ArgumentList "-m","uvicorn","main:app","--host","0.0.0.0","--port",$port `
        -WorkingDirectory $svcDir `
        -RedirectStandardOutput $logOut `
        -RedirectStandardError  $logErr `
        -WindowStyle Hidden -PassThru | Out-Null

    if (Wait-Port $port) {
        Write-Ok "$label pret          :$port"
    } else {
        Write-Err "$label pas de reponse apres 35s - voir logs\$dir.err"
    }
}

# ================================================================
cls
Write-Host ""
Write-Host "  ====================================================" -ForegroundColor Cyan
Write-Host "      MENWork Enterprise - Demarrage complet" -ForegroundColor Cyan
Write-Host "  ====================================================" -ForegroundColor Cyan
Write-Host ""

# -- 1. Redis --
Write-Host "  --- Infrastructure ---" -ForegroundColor DarkGray
$redisCli = "C:\Redis\redis-cli.exe"
$redisExe = "C:\Redis\redis-server.exe"
$redisCfg = "C:\Redis\redis.windows-service.conf"

$pong = & $redisCli -h 127.0.0.1 PING 2>$null
if ($pong -eq "PONG") {
    Write-Ok "Redis                    deja actif       :6379"
} elseif (Test-Path $redisExe) {
    Start-Process $redisExe -ArgumentList $redisCfg -WindowStyle Hidden
    Start-Sleep -Seconds 2
    $pong2 = & $redisCli -h 127.0.0.1 PING 2>$null
    if ($pong2 -eq "PONG") { Write-Ok "Redis                    demarre          :6379" }
    else                    { Write-Warn "Redis                    pas de reponse" }
} else {
    Write-Warn "Redis introuvable dans C:\Redis\ - ignore"
}

# -- 2. PostgreSQL --
$pgSvc = Get-Service "postgresql-x64-17" -ErrorAction SilentlyContinue
if ($pgSvc -and $pgSvc.Status -ne "Running") {
    try { Start-Service "postgresql-x64-17" -ErrorAction Stop; Start-Sleep -Seconds 2; Write-Ok "PostgreSQL               demarre          :5432" }
    catch { Write-Warn "PostgreSQL               lancer ce script en Admin pour le demarrer" }
} else {
    Write-Ok "PostgreSQL               deja actif       :5432"
}

# -- 3. MongoDB --
$mongoSvc = Get-Service "MongoDB" -ErrorAction SilentlyContinue
if ($mongoSvc -and $mongoSvc.Status -ne "Running") {
    try { Start-Service "MongoDB" -ErrorAction Stop; Start-Sleep -Seconds 2; Write-Ok "MongoDB                  demarre          :27017" }
    catch { Write-Warn "MongoDB                  lancer ce script en Admin pour le demarrer" }
} else {
    Write-Ok "MongoDB                  deja actif       :27017"
}

Write-Host ""
Write-Host "  --- Microservices (demarrage sequentiel) ---" -ForegroundColor DarkGray

# -- 4. Microservices (auth en premier, gateway en dernier) --
Start-Svc "Auth Service"         "auth-service"            8001
Start-Svc "User Service"         "user-service"            8002
Start-Svc "Category Service"     "category-service"        8003
Start-Svc "Content Service"      "content-service"         8004
Start-Svc "Messaging Service"    "messaging-service"       8005
Start-Svc "Review Service"       "review-service"          8006
Start-Svc "Payment Service"      "payment-service"         8007
Start-Svc "Verification AI"      "verification-ai-service" 8008
Start-Svc "Notification Service" "notification-service"    8010
Start-Svc "Mission Service"      "mission-service"         8011
Start-Svc "Chatbot Service"      "chatbot-service"         8019
Start-Svc "API Gateway"          "api-gateway"             8000

# -- 5. Frontend React --
Write-Host ""
Write-Host "  --- Frontend ---" -ForegroundColor DarkGray

$feDir = Join-Path $ROOT "frontend-react"
$fe    = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($fe) {
    Write-Ok "Frontend React           deja actif       :3000"
} elseif (-not (Test-Path $feDir)) {
    Write-Err "Frontend React           dossier introuvable"
} else {
    Write-Info "Frontend React           demarrage...  :3000"
    $feLog = Join-Path $LOGS "react.log"
    $feErr = Join-Path $LOGS "react.err"
    Start-Process "cmd.exe" `
        -ArgumentList "/c","npm","start" `
        -WorkingDirectory $feDir `
        -RedirectStandardOutput $feLog `
        -RedirectStandardError  $feErr `
        -WindowStyle Hidden

    # Wait up to 120s for React to bind on :3000
    $bound = $false
    for ($i = 1; $i -le 120; $i++) {
        if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
            $bound = $true; break
        }
        Start-Sleep -Seconds 1
    }
    if ($bound) { Write-Ok "Frontend React           pret          :3000" }
    else        { Write-Err "Frontend React           pas de reponse apres 120s - voir logs\react.log" }
}

# -- Recapitulatif --
Write-Host ""
Write-Host "  --- Recapitulatif ---" -ForegroundColor DarkGray

$summary = @(
    @{l="Frontend React";       p=3000},
    @{l="API Gateway";          p=8000},
    @{l="Auth Service";         p=8001},
    @{l="User Service";         p=8002},
    @{l="Category Service";     p=8003},
    @{l="Content Service";      p=8004},
    @{l="Messaging Service";    p=8005},
    @{l="Review Service";       p=8006},
    @{l="Payment Service";      p=8007},
    @{l="Verification AI";      p=8008},
    @{l="Notification Service"; p=8010},
    @{l="Mission Service";      p=8011},
    @{l="Chatbot Service";      p=8019}
)

$upCount = 0
foreach ($s in $summary) {
    $up = $null -ne (Get-NetTCPConnection -LocalPort $s.p -State Listen -ErrorAction SilentlyContinue)
    if ($up) {
        $upCount++
        Write-Host ("  [ OK ]  {0,-24} http://localhost:{1}" -f $s.l, $s.p) -ForegroundColor Green
    } else {
        Write-Host ("  [ KO ]  {0,-24} :$($s.p) non actif" -f $s.l) -ForegroundColor Red
    }
}

Write-Host ""
$total = $summary.Count
$color = if ($upCount -eq $total) {"Green"} elseif ($upCount -ge $total-2) {"Yellow"} else {"Red"}
Write-Host "  $upCount / $total composants actifs" -ForegroundColor $color
Write-Host ""
Write-Host "  Application  ->  http://localhost:3000"    -ForegroundColor White
Write-Host "  API Docs     ->  http://localhost:8000/docs" -ForegroundColor White
Write-Host "  Logs         ->  $LOGS"                     -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Pour arreter : double-clique ARRETER_MENWORK.bat" -ForegroundColor Yellow
Write-Host ""
