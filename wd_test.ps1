"step1" | Out-File "E:\Projet New version\logs\wd_test.log" -Encoding utf8
$ROOT = "E:\Projet New version"
$LOGS = Join-Path $ROOT "logs"
$WL   = Join-Path $LOGS "wd_test.log"
Add-Content $WL "step2"
$SERVICES = @(
    @{ name="Auth"; dir="auth-service"; port=8001 },
    @{ name="Gateway"; dir="api-gateway"; port=8000 }
)
Add-Content $WL "step3 services defined: $($SERVICES.Count)"
foreach ($svc in $SERVICES) {
    [string]$n = $svc["name"]
    [int]$p    = $svc["port"]
    Add-Content $WL "check $n :$p"
}
Add-Content $WL "step4 done"
