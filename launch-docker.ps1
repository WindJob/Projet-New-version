# Script PowerShell - Lancer l'application avec Docker
# Usage: .\launch-docker.ps1

param(
    [switch]$Clean,      # Nettoyer avant (docker-compose down)
    [switch]$Build,      # Rebuild les images (--no-cache)
    [switch]$Logs,       # Afficher les logs en temps réel
    [switch]$Help        # Afficher l'aide
)

# Couleurs
$InfoColor = "Cyan"
$SuccessColor = "Green"
$ErrorColor = "Red"
$WarningColor = "Yellow"

function Write-Info {
    param([string]$Message)
    Write-Host "ℹ️  $Message" -ForegroundColor $InfoColor
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor $SuccessColor
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor $WarningColor
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor $ErrorColor
}

# Afficher l'aide
if ($Help) {
    Write-Host "
🐳 Script de Lancement Docker

Usage: .\launch-docker.ps1 [Options]

Options:
  -Clean     Nettoyer (docker-compose down) avant le lancement
  -Build     Rebuilder les images (--no-cache)
  -Logs      Afficher les logs en temps réel après le lancement
  -Help      Afficher cette aide

Exemples:
  .\launch-docker.ps1                    # Lancer normalement
  .\launch-docker.ps1 -Clean -Build      # Nettoyer et rebuilder
  .\launch-docker.ps1 -Logs              # Lancer et voir les logs
    " -ForegroundColor $InfoColor
    exit 0
}

Write-Host "
╔════════════════════════════════════════════════════════════════╗
║  🐳 Lancer l'Application avec Docker                          ║
╚════════════════════════════════════════════════════════════════╝
" -ForegroundColor $InfoColor

# Étape 1 : Vérifier que .env existe
Write-Info "Étape 1 : Vérifier la configuration"
if (-not (Test-Path ".env")) {
    Write-Warning "Fichier .env non trouvé !"
    Write-Info "Veuillez créer le fichier .env avant de continuer."
    Write-Info "Consultez GUIDE_DOCKER_COMPLET.md pour les instructions."
    exit 1
} else {
    Write-Success ".env trouvé"
}

# Étape 2 : Vérifier Docker
Write-Info "Étape 2 : Vérifier Docker"
try {
    $dockerVersion = docker --version
    Write-Success "Docker détecté: $dockerVersion"
} catch {
    Write-Error "Docker n'est pas installé ou ne fonctionne pas"
    exit 1
}

# Étape 3 : Vérifier Docker Compose
Write-Info "Étape 3 : Vérifier Docker Compose"
try {
    $dockerComposeVersion = docker-compose --version
    Write-Success "Docker Compose détecté: $dockerComposeVersion"
} catch {
    Write-Error "Docker Compose n'est pas installé"
    exit 1
}

# Étape 4 : Nettoyer si demandé
if ($Clean) {
    Write-Warning "Étape 4 : Nettoyer les anciens conteneurs"
    Write-Info "Exécution: docker-compose down"
    docker-compose down
    Write-Success "Ancien conteneurs supprimés"
} else {
    Write-Info "Étape 4 : (Sauté) Nettoyage"
}

# Étape 5 : Valider la configuration
Write-Info "Étape 5 : Valider docker-compose.yml"
try {
    docker-compose config > $null
    Write-Success "Configuration Docker Compose valide"
} catch {
    Write-Error "Configuration Docker Compose invalide"
    exit 1
}

# Étape 6 : Builder si demandé
if ($Build) {
    Write-Warning "Étape 6 : Rebuilder les images (--no-cache)"
    Write-Info "Cela peut prendre 5-15 minutes..."
    docker-compose build --no-cache
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Erreur lors du build"
        exit 1
    }
    Write-Success "Images rebuilders"
} else {
    Write-Info "Étape 6 : (Sauté) Build"
}

# Étape 7 : Démarrer les BD
Write-Warning "Étape 7 : Lancer les bases de données"
Write-Info "Exécution: docker-compose up -d postgres mongodb redis"
docker-compose up -d postgres mongodb redis
Write-Info "Attendre 15 secondes que les BD démarrent..."
Start-Sleep -Seconds 15
Write-Success "Bases de données lancées"

# Étape 8 : Démarrer tous les services
Write-Warning "Étape 8 : Lancer tous les services"
Write-Info "Exécution: docker-compose up -d"
docker-compose up -d
Write-Info "Attendre 30 secondes que les services démarrent..."
Start-Sleep -Seconds 30

# Étape 9 : Vérifier le statut
Write-Info "Étape 9 : Vérifier le statut des conteneurs"
docker-compose ps

# Étape 10 : Tester l'application
Write-Info "Étape 10 : Tester l'API Gateway"
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8000/health" -ErrorAction Stop
    $statusCode = $response.StatusCode
    if ($statusCode -eq 200) {
        Write-Success "API Gateway fonctionne (HTTP $statusCode)"
    }
} catch {
    Write-Warning "API Gateway ne répond pas encore, attendez un peu plus..."
}

# Résumé
Write-Host "
╔════════════════════════════════════════════════════════════════╗
║  ✅ Application Lancée !                                      ║
╚════════════════════════════════════════════════════════════════╝

📌 URLs d'Accès:
   Frontend React: http://localhost:3000
   API Gateway:    http://localhost:8000
   Health Check:   http://localhost:8000/health

🐳 Commandes Utiles:
   Voir les logs:         docker-compose logs -f
   Arrêter:              docker-compose down
   Redémarrer:           docker-compose restart
   Redémarrer un service: docker-compose restart api-gateway

📚 Documentation:
   Consultez GUIDE_DOCKER_COMPLET.md pour plus d'infos

⚠️  Important:
   Ne pas committer le fichier .env sur Git
    " -ForegroundColor $SuccessColor

# Afficher les logs si demandé
if ($Logs) {
    Write-Info "Affichage des logs en temps réel (Ctrl+C pour arrêter)..."
    Start-Sleep -Seconds 2
    docker-compose logs -f
}

exit 0

