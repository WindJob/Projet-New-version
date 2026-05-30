# START_REDIS.ps1 - Lance Redis pour ProLink
# A executer avant de demarrer les services

$redisExe  = "C:\Redis\redis-server.exe"
$redisConf = "C:\Redis\redis.windows-service.conf"
$redisCli  = "C:\Redis\redis-cli.exe"

# Verifier si Redis tourne deja
$existing = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "Redis deja actif (PID $($existing.OwningProcess))"
    & $redisCli ping
    exit 0
}

Write-Host "Demarrage de Redis..."
Start-Process $redisExe -ArgumentList $redisConf -WindowStyle Hidden

$timeout = 10
$elapsed = 0
while ($elapsed -lt $timeout) {
    Start-Sleep -Seconds 1
    $elapsed++
    $ping = & $redisCli ping 2>$null
    if ($ping -eq "PONG") {
        Write-Host "Redis OK (port 6379)"
        exit 0
    }
}

Write-Host "ERREUR: Redis n a pas demarre en $timeout secondes"
exit 1
