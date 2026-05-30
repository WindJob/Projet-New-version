# ================================================================
#  STOP_ALL.ps1  -  MENWork Enterprise : arret complet
# ================================================================

function Write-Ok   ($m) { Write-Host "  [ OK ]  $m" -ForegroundColor Green   }
function Write-Skip ($m) { Write-Host "  [    ]  $m" -ForegroundColor DarkGray }

cls
Write-Host ""
Write-Host "  ====================================================" -ForegroundColor Red
Write-Host "      MENWork Enterprise - Arret de la plateforme" -ForegroundColor Red
Write-Host "  ====================================================" -ForegroundColor Red
Write-Host ""

# -- Microservices --
Write-Host "  --- Microservices ---" -ForegroundColor DarkGray

$servicePorts = @(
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

foreach ($s in $servicePorts) {
    $conn = Get-NetTCPConnection -LocalPort $s.p -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 300
        Write-Ok ("$($s.l.PadRight(24)) arrete  :$($s.p)")
    } else {
        Write-Skip ("$($s.l.PadRight(24)) deja inactif")
    }
}

# -- Frontend React --
Write-Host ""
Write-Host "  --- Frontend ---" -ForegroundColor DarkGray

$fe = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($fe) {
    Stop-Process -Id $fe.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
    Write-Ok "Frontend React           arrete  :3000"
} else {
    Write-Skip "Frontend React           deja inactif"
}

# Fermer les fenetres PowerShell npm start
Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.CommandLine -like "*npm start*" -or $_.CommandLine -like "*frontend-react*") {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        Write-Ok "Fenetre npm              fermee"
    }
}

# -- Watchdog --
Write-Host ""
Write-Host "  --- Watchdog ---" -ForegroundColor DarkGray

$watchdogs = Get-WmiObject Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like "*WATCHDOG.ps1*" }

if ($watchdogs) {
    foreach ($w in $watchdogs) {
        Stop-Process -Id $w.ProcessId -Force -ErrorAction SilentlyContinue
        Write-Ok "Watchdog                 arrete  (PID $($w.ProcessId))"
    }
} else {
    Write-Skip "Watchdog                 deja inactif"
}

# -- Nettoyage processus uvicorn residuels --
Write-Host ""
Write-Host "  --- Nettoyage ---" -ForegroundColor DarkGray

$uvicorn = Get-WmiObject Win32_Process -Filter "Name='python.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like "*uvicorn*" }

if ($uvicorn) {
    foreach ($p in $uvicorn) {
        Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        Write-Ok "Processus uvicorn        tue  (PID $($p.ProcessId))"
    }
} else {
    Write-Skip "Aucun processus uvicorn residuel"
}

Write-Host ""
Write-Host "  ====================================================" -ForegroundColor Green
Write-Host "   Plateforme arretee. Pour relancer :" -ForegroundColor Green
Write-Host "   double-clique LANCER_MENWORK.bat" -ForegroundColor Green
Write-Host "  ====================================================" -ForegroundColor Green
Write-Host ""
