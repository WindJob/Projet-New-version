Write-Host "🚀 Démarrage de la plateforme..." -ForegroundColor Cyan
Write-Host ""

# Vérifier si Docker est installé
try {
    $dockerVersion = docker --version
    Write-Host "✅ Docker est installé: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker n'est pas installé. Veuillez installer Docker Desktop." -ForegroundColor Red
    exit 1
}

# Vérifier si Docker Compose est installé
try {
    $composeVersion = docker-compose --version
    Write-Host "✅ Docker Compose est installé: $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker Compose n'est pas installé." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📦 Construction des images Docker..." -ForegroundColor Yellow
docker-compose build

Write-Host ""
Write-Host "🚀 Lancement des services..." -ForegroundColor Yellow
docker-compose up -d

Write-Host ""
Write-Host "⏳ Attente du démarrage des services (10 secondes)..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "✅ Plateforme démarrée avec succès !" -ForegroundColor Green
Write-Host ""
Write-Host "📍 Accès aux services :" -ForegroundColor Cyan
Write-Host "   Frontend React: http://localhost:3000"
Write-Host "   API Gateway: http://localhost:8000"
Write-Host "   Auth Service: http://localhost:8001"
Write-Host "   User Service: http://localhost:8002"
Write-Host "   Category Service: http://localhost:8003"
Write-Host "   Content Service: http://localhost:8004"
Write-Host "   Messaging Service: http://localhost:8005"
Write-Host "   Review Service: http://localhost:8006"
Write-Host "   Payment Service: http://localhost:8007"
Write-Host "   Verification AI: http://localhost:8008"
Write-Host "   Chatbot AI: http://localhost:8009"
Write-Host "   Notification Service: http://localhost:8010"
Write-Host ""
Write-Host "📝 Pour voir les logs : docker-compose logs -f" -ForegroundColor Yellow
Write-Host "🛑 Pour arrêter : docker-compose down" -ForegroundColor Yellow
Write-Host ""
