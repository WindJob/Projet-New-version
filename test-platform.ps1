# Script de test complet pour la plateforme
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Test de la Plateforme de Services   " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$API_GATEWAY = "http://localhost:8000"
$ERROR_COUNT = 0

function Test-Endpoint {
    param(
        [string]$Url,
        [string]$Name,
        [int]$Timeout = 5
    )
    
    Write-Host "Test: $Name..." -NoNewline
    
    try {
        $response = Invoke-WebRequest -Uri $Url -Method Get -TimeoutSec $Timeout -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            Write-Host " ✓ OK" -ForegroundColor Green
            return $true
        } else {
            Write-Host " ✗ Échec (Code: $($response.StatusCode))" -ForegroundColor Red
            $script:ERROR_COUNT++
            return $false
        }
    } catch {
        Write-Host " ✗ Échec ($($_.Exception.Message))" -ForegroundColor Red
        $script:ERROR_COUNT++
        return $false
    }
}

function Test-Service {
    param(
        [string]$ServiceName,
        [string]$Port
    )
    
    $url = "http://localhost:$Port/health"
    return Test-Endpoint -Url $url -Name "Service $ServiceName (Port $Port)"
}

Write-Host "`n1. Tests des services individuels" -ForegroundColor Yellow
Write-Host "-----------------------------------" -ForegroundColor Yellow

Test-Service "Auth" "8001"
Test-Service "User" "8002"
Test-Service "Category" "8003"
Test-Service "Content" "8004"
Test-Service "Messaging" "8005"
Test-Service "Review" "8006"
Test-Service "Payment" "8007"
Test-Service "Verification AI" "8008"
Test-Service "Chatbot" "8009"
Test-Service "Notification" "8010"

Write-Host "`n2. Tests de l'API Gateway" -ForegroundColor Yellow
Write-Host "--------------------------" -ForegroundColor Yellow

Test-Endpoint -Url "$API_GATEWAY/health" -Name "Health Check Global"
Test-Endpoint -Url "$API_GATEWAY/" -Name "Root Endpoint"

Write-Host "`n3. Tests des fonctionnalités métier" -ForegroundColor Yellow
Write-Host "-------------------------------------" -ForegroundColor Yellow

# Test Categories
Test-Endpoint -Url "$API_GATEWAY/api/categories" -Name "Liste des catégories"
Test-Endpoint -Url "$API_GATEWAY/api/subcategories" -Name "Liste des métiers"
Test-Endpoint -Url "$API_GATEWAY/api/categories/tree" -Name "Arborescence complète"

Write-Host "`n4. Vérification des bases de données" -ForegroundColor Yellow
Write-Host "--------------------------------------" -ForegroundColor Yellow

# PostgreSQL
try {
    Write-Host "PostgreSQL... " -NoNewline
    $pgTest = docker exec platform-postgres pg_isready -U postgres 2>&1
    if ($pgTest -like "*accepting connections*") {
        Write-Host "✓ Connecté" -ForegroundColor Green
    } else {
        Write-Host "✗ Non disponible" -ForegroundColor Red
        $script:ERROR_COUNT++
    }
} catch {
    Write-Host "✗ Erreur" -ForegroundColor Red
    $script:ERROR_COUNT++
}

# MongoDB
try {
    Write-Host "MongoDB... " -NoNewline
    $mongoTest = docker exec platform-mongodb mongosh --eval "db.runCommand('ping')" 2>&1
    if ($mongoTest -like "*ok*") {
        Write-Host "✓ Connecté" -ForegroundColor Green
    } else {
        Write-Host "✗ Non disponible" -ForegroundColor Red
        $script:ERROR_COUNT++
    }
} catch {
    Write-Host "✗ Erreur" -ForegroundColor Red
    $script:ERROR_COUNT++
}

# Redis
try {
    Write-Host "Redis... " -NoNewline
    $redisTest = docker exec platform-redis redis-cli ping 2>&1
    if ($redisTest -eq "PONG") {
        Write-Host "✓ Connecté" -ForegroundColor Green
    } else {
        Write-Host "✗ Non disponible" -ForegroundColor Red
        $script:ERROR_COUNT++
    }
} catch {
    Write-Host "✗ Erreur" -ForegroundColor Red
    $script:ERROR_COUNT++
}

Write-Host "`n5. État des conteneurs Docker" -ForegroundColor Yellow
Write-Host "------------------------------" -ForegroundColor Yellow

docker-compose ps

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Résumé des tests                    " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

if ($ERROR_COUNT -eq 0) {
    Write-Host "✓ Tous les tests sont au vert !" -ForegroundColor Green
    Write-Host ""
    Write-Host "Vous pouvez accéder à l'application :" -ForegroundColor Cyan
    Write-Host "  • Frontend: http://localhost:3000" -ForegroundColor Cyan
    Write-Host "  • API Gateway: http://localhost:8000" -ForegroundColor Cyan
    Write-Host "  • Admin Dashboard: http://localhost:3000/admin/dashboard" -ForegroundColor Cyan
} else {
    Write-Host "✗ $ERROR_COUNT test(s) ont échoué" -ForegroundColor Red
    Write-Host ""
    Write-Host "Consultez les logs pour plus de détails :" -ForegroundColor Yellow
    Write-Host "  docker-compose logs [nom-du-service]" -ForegroundColor Yellow
}

Write-Host ""
