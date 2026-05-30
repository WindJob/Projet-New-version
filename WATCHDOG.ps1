# ================================================================
#  WATCHDOG.ps1  -  MENWork Enterprise : surveillance auto
#  Surveille chaque service toutes les 30s. Relance si mort.
# ================================================================

$ROOT   = "E:\Projet New version"
$PYTHON = "C:\Python314\python.exe"
$LOGS   = Join-Path $ROOT "logs"
if (-not (Test-Path $LOGS)) { New-Item -ItemType Directory -Path $LOGS | Out-Null }

$env:PYTHONUTF8       = "1"
$env:PYTHONIOENCODING = "utf-8"

$WATCHDOG_LOG = Join-Path $LOGS "watchdog.log"

function WD-Log($msg) {
    try {
        $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        Add-Content -Path $WATCHDOG_LOG -Value "$ts  $msg" -Encoding UTF8
    } catch { }
}

function WD-PortActive([int]$port) {
    try {
        $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        return ($null -ne $conn)
    } catch { return $false }
}

function WD-RestartSvc([string]$name, [string]$dir, [int]$port) {
    try {
        $svcDir = Join-Path $ROOT $dir
        if (-not (Test-Path $svcDir)) {
            WD-Log "SKIP $name : dossier introuvable"
            return
        }

        WD-Log "RESTART $name :$port"

        # Kill any process on the port
        try {
            $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
            if ($conn) {
                Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
                Start-Sleep -Milliseconds 800
            }
        } catch { }

        # Start new instance
        $logOut = Join-Path $LOGS "$dir.log"
        $logErr = Join-Path $LOGS "$dir.err"

        try {
            Start-Process -FilePath $PYTHON `
                -ArgumentList @("-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "$port") `
                -WorkingDirectory $svcDir `
                -RedirectStandardOutput $logOut `
                -RedirectStandardError  $logErr `
                -WindowStyle Hidden -ErrorAction Stop
        } catch {
            WD-Log "ERR Start-Process $name : $_"
            return
        }

        # Wait for health
        $ok = $false
        for ($i = 1; $i -le 60; $i++) {
            try {
                $null = Invoke-RestMethod "http://localhost:$port/health" -TimeoutSec 1 -ErrorAction Stop
                $ok = $true
                WD-Log "OK $name :$port en $($i)s"
                break
            } catch { Start-Sleep -Seconds 1 }
        }
        if (-not $ok) { WD-Log "FAIL $name :$port non repond apres 60s" }

    } catch {
        WD-Log "EXCEPTION WD-RestartSvc $name : $_"
    }
}

function WD-RestartReact() {
    try {
        $feDir = Join-Path $ROOT "frontend-react"
        if (-not (Test-Path $feDir)) { WD-Log "SKIP React : dossier introuvable"; return }

        WD-Log "RESTART React :3000"

        try {
            $conn = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
            if ($conn) {
                Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
                Start-Sleep -Milliseconds 800
            }
        } catch { }

        $feLog = Join-Path $LOGS "react.log"
        $feErr = Join-Path $LOGS "react.err"

        try {
            Start-Process "cmd.exe" `
                -ArgumentList @("/c", "npm", "start") `
                -WorkingDirectory $feDir `
                -RedirectStandardOutput $feLog `
                -RedirectStandardError  $feErr `
                -WindowStyle Hidden -ErrorAction Stop
        } catch {
            WD-Log "ERR Start-Process React : $_"
            return
        }

        $ok = $false
        for ($i = 1; $i -le 120; $i++) {
            if (WD-PortActive 3000) { WD-Log "OK React :3000 en $($i)s"; $ok = $true; break }
            Start-Sleep -Seconds 1
        }
        if (-not $ok) { WD-Log "FAIL React :3000 non repond apres 120s" }

    } catch {
        WD-Log "EXCEPTION WD-RestartReact : $_"
    }
}

$SERVICES = @(
    @{ name="Auth Service";         dir="auth-service";            port=[int]8001 },
    @{ name="User Service";         dir="user-service";            port=[int]8002 },
    @{ name="Category Service";     dir="category-service";        port=[int]8003 },
    @{ name="Content Service";      dir="content-service";         port=[int]8004 },
    @{ name="Messaging Service";    dir="messaging-service";       port=[int]8005 },
    @{ name="Review Service";       dir="review-service";          port=[int]8006 },
    @{ name="Payment Service";      dir="payment-service";         port=[int]8007 },
    @{ name="Verification AI";      dir="verification-ai-service"; port=[int]8008 },
    @{ name="Notification Service"; dir="notification-service";    port=[int]8010 },
    @{ name="Mission Service";      dir="mission-service";         port=[int]8011 },
    @{ name="Chatbot Service";      dir="chatbot-service";         port=[int]8019 },
    @{ name="API Gateway";          dir="api-gateway";             port=[int]8000 }
)

WD-Log "=== Watchdog demarre ==="

while ($true) {
    try {
        foreach ($svc in $SERVICES) {
            [string]$svcName = $svc["name"]
            [string]$svcDir  = $svc["dir"]
            [int]$svcPort    = $svc["port"]
            if (-not (WD-PortActive $svcPort)) {
                WD-RestartSvc $svcName $svcDir $svcPort
            }
        }
        if (-not (WD-PortActive 3000)) {
            WD-RestartReact
        }
    } catch {
        WD-Log "EXCEPTION boucle principale : $_"
    }

    Start-Sleep -Seconds 30
}
