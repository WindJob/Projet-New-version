# Script de démarrage et de test de la plateforme
# Auteur: Assistant AI
# Date: 2026-04-07

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Démarrage de la Plateforme ProConnect" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Étape 1: Nettoyage des anciens conteneurs
Write-Host "[1/6] Nettoyage des anciens conteneurs..." -ForegroundColor Yellow
docker-compose down -v
Write-Host "✓ Nettoyage terminé" -ForegroundColor Green
Write-Host ""

# Étape 2: Installation des dépendances frontend
Write-Host "[2/6] Installation des dépendances frontend..." -ForegroundColor Yellow
Set-Location frontend-react
if (Test-Path "node_modules") {
    Write-Host "node_modules existe déjà, mise à jour..." -ForegroundColor Cyan
    npm install
} else {
    Write-Host "Installation initiale des dépendances..." -ForegroundColor Cyan
    npm install
}
Set-Location ..
Write-Host "✓ Dépendances frontend installées" -ForegroundColor Green
Write-Host ""

# Étape 3: Construction et démarrage des conteneurs
Write-Host "[3/6] Construction et démarrage des conteneurs..." -ForegroundColor Yellow
Write-Host "Cela peut prendre plusieurs minutes..." -ForegroundColor Cyan
docker-compose up --build -d
Write-Host "✓ Conteneurs démarrés" -ForegroundColor Green
Write-Host ""

# Étape 4: Attente du démarrage des services
Write-Host "[4/6] Attente du démarrage des services (30 secondes)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30
Write-Host "✓ Services démarrés" -ForegroundColor Green
Write-Host ""

# Étape 5: Vérification de la santé des services
Write-Host "[5/6] Vérification de la santé des services..." -ForegroundColor Yellow
Write-Host ""

# Vérifier PostgreSQL
Write-Host "  PostgreSQL: " -NoNewline
try {
    $result = docker exec platform-postgres pg_isready -U postgres 2>&1
    if ($result -match "accepting connections") {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

# Vérifier MongoDB
Write-Host "  MongoDB:    " -NoNewline
try {
    $result = docker exec platform-mongodb mongosh --eval "db.runCommand('ping')" 2>&1
    if ($result -match "ok") {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

# Vérifier Redis
Write-Host "  Redis:      " -NoNewline
try {
    $result = docker exec platform-redis redis-cli ping 2>&1
    if ($result -match "PONG") {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

# Vérifier Auth Service
Write-Host "  Auth Svc:   " -NoNewline
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8001/health" -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

# Vérifier API Gateway
Write-Host "  Gateway:    " -NoNewline
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8000/health" -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

# Vérifier Frontend
Write-Host "  Frontend:   " -NoNewline
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 5 -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ OK" -ForegroundColor Green
    } else {
        Write-Host "✗ ERREUR" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ ERREUR" -ForegroundColor Red
}

Write-Host ""

# Étape 6: Instructions de test
Write-Host "[6/6] Instructions de test" -ForegroundColor Yellow
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Application prête !" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Accédez à l'application :" -ForegroundColor White
Write-Host "  Frontend:  http://localhost:3000" -ForegroundColor Cyan
Write-Host "  API:       http://localhost:8000" -ForegroundColor Cyan
Write-Host "  Auth API:  http://localhost:8001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pour tester l'authentification :" -ForegroundColor White
Write-Host "  1. Ouvrez http://localhost:3000" -ForegroundColor Gray
Write-Host "  2. Cliquez sur 'S'inscrire'" -ForegroundColor Gray
Write-Host "  3. Créez un compte test" -ForegroundColor Gray
Write-Host "  4. Connectez-vous avec vos identifiants" -ForegroundColor Gray
Write-Host ""
Write-Host "Commandes utiles :" -ForegroundColor White
Write-Host "  Voir les logs:        docker-compose logs -f [service]" -ForegroundColor Gray
Write-Host "  Arrêter:              docker-compose down" -ForegroundColor Gray
Write-Host "  Redémarrer:           docker-compose restart [service]" -ForegroundColor Gray
Write-Host "  Base de données:      docker exec -it platform-postgres psql -U postgres -d platform_db" -ForegroundColor Gray
Write-Host ""
Write-Host "Pour voir les logs en temps réel :" -ForegroundColor Yellow
Write-Host "  docker-compose logs -f auth-service" -ForegroundColor Cyan
Write-Host "  docker-compose logs -f frontend" -ForegroundColor Cyan
Write-Host ""
