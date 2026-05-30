Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "🚀 Installation des dépendances" -ForegroundColor Cyan
Write-Host "    Plateforme Marketplace de Services" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier Python
Write-Host "📦 Vérification de Python..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version
    Write-Host "✅ $pythonVersion détecté" -ForegroundColor Green
} catch {
    Write-Host "❌ Python n'est pas installé. Veuillez installer Python 3.11+" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Vérifier pip
Write-Host "📦 Vérification de pip..." -ForegroundColor Yellow
try {
    $pipVersion = pip --version
    Write-Host "✅ pip détecté" -ForegroundColor Green
} catch {
    Write-Host "❌ pip n'est pas installé." -ForegroundColor Red
    exit 1
}
Write-Host ""

# Vérifier Node.js
Write-Host "📦 Vérification de Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✅ $nodeVersion détecté" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js n'est pas installé. Veuillez installer Node.js 18+" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Créer un environnement virtuel
Write-Host "📦 Création d'un environnement virtuel..." -ForegroundColor Yellow
if (-not (Test-Path "venv")) {
    python -m venv venv
    Write-Host "✅ Environnement virtuel créé" -ForegroundColor Green
} else {
    Write-Host "ℹ️  L'environnement virtuel existe déjà" -ForegroundColor Yellow
}
Write-Host ""

# Activer l'environnement virtuel
Write-Host "📦 Activation de l'environnement virtuel..." -ForegroundColor Yellow
.\venv\Scripts\Activate.ps1
Write-Host "✅ Environnement activé" -ForegroundColor Green
Write-Host ""

# Installer les dépendances partagées
Write-Host "📦 Installation des dépendances partagées..." -ForegroundColor Yellow
pip install sqlalchemy==2.0.25 psycopg2-binary==2.9.9 python-dotenv==1.0.0
Write-Host "✅ Dépendances partagées installées" -ForegroundColor Green
Write-Host ""

# Installer les dépendances pour chaque microservice
$services = @(
    "api-gateway",
    "auth-service",
    "user-service",
    "category-service",
    "content-service",
    "messaging-service",
    "review-service",
    "payment-service",
    "verification-ai-service",
    "chatbot-service",
    "notification-service"
)

foreach ($service in $services) {
    Write-Host "📦 Installation des dépendances pour $service..." -ForegroundColor Yellow
    $requirementsPath = Join-Path $service "requirements.txt"
    
    if (Test-Path $requirementsPath) {
        Push-Location $service
        pip install -r requirements.txt
        Pop-Location
        Write-Host "✅ $service - terminé" -ForegroundColor Green
    } else {
        Write-Host "⚠️  requirements.txt non trouvé pour $service" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "🎯 Installation Backend terminée !" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Installation Frontend
Write-Host "📦 Installation des dépendances Frontend..." -ForegroundColor Yellow
Push-Location frontend-react

if (Test-Path "package.json") {
    npm install
    Write-Host "✅ Dépendances Frontend installées" -ForegroundColor Green
} else {
    Write-Host "❌ package.json non trouvé" -ForegroundColor Red
    Pop-Location
    exit 1
}

Pop-Location

Write-Host ""
Write-Host "=========================================" -ForegroundColor Green
Write-Host "🎉 INSTALLATION TERMINÉE !" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green
Write-Host ""
Write-Host "✅ Backend : Tous les microservices sont prêts" -ForegroundColor Green
Write-Host "✅ Frontend : React est prêt" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Prochaines étapes :" -ForegroundColor Cyan
Write-Host "   1. S'assurer que PostgreSQL est démarré (service postgresql-x64-17)" -ForegroundColor White
Write-Host "   2. Lancer tous les microservices : .\START_LOCAL.ps1" -ForegroundColor White
Write-Host "   3. Démarrer le frontend : cd frontend-react && npm start" -ForegroundColor White
Write-Host "   4. Accéder au frontend : http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "📚 Documentation :" -ForegroundColor Cyan
Write-Host "   - README.md" -ForegroundColor White
Write-Host "   - DATABASE.md" -ForegroundColor White
Write-Host "   - DEPLOYMENT.md" -ForegroundColor White
Write-Host ""
