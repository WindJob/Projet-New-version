#!/usr/bin/env powershell
# Script automatisé pour rebuilder l'application Docker

param(
    [ValidateSet('quick', 'full', 'clean')]
    [string]$Mode = 'quick',
    [switch]$Verbose = $false
)

# Couleurs pour l'affichage
$colors = @{
    "Green"   = "`e[32m"
    "Red"     = "`e[31m"
    "Yellow"  = "`e[33m"
    "Blue"    = "`e[34m"
    "Reset"   = "`e[0m"
}

function Write-Step {
    param([string]$Message, [string]$Color = "Blue")
    Write-Host "$($colors[$Color])► $Message$($colors["Reset"])"
}

function Write-Success {
    param([string]$Message)
    Write-Step $Message "Green"
}

function Write-Error {
    param([string]$Message)
    Write-Step $Message "Red"
}

function Write-Warning {
    param([string]$Message)
    Write-Step $Message "Yellow"
}

Write-Host "`n═══════════════════════════════════════════════════════════"
Write-Host "🐳 Docker Rebuild Script - ServiceHub"
Write-Host "═══════════════════════════════════════════════════════════`n"

# Mode sélectionné
Write-Step "Mode sélectionné: $Mode"

switch ($Mode) {
    'quick' {
        Write-Host "`n🚀 Mode Rebuild QUICK (Frontend seulement)"
        Write-Host "───────────────────────────────────────────────────────`n"

        Write-Step "1/3 Building frontend image..."
        docker-compose build --no-cache frontend
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Build échoué!"
            exit 1
        }
        Write-Success "Frontend build réussi!"

        Write-Step "2/3 Restarting frontend container..."
        docker-compose restart frontend
        Write-Success "Frontend restarté!"

        Write-Step "3/3 Vérification..."
        Start-Sleep -Seconds 5
        docker-compose ps
        Write-Success "✅ Rebuild QUICK complété!"
        Write-Step "Frontend disponible: http://localhost:3000"
    }

    'full' {
        Write-Host "`n🔨 Mode Rebuild FULL (Complet - 30-45 minutes)"
        Write-Host "───────────────────────────────────────────────────────`n"

        Write-Warning "⏱️  Ceci peut prendre 30-45 minutes. Patience..."
        Start-Sleep -Seconds 3

        Write-Step "1/5 Stopping all containers..."
        docker-compose down
        Write-Success "Containers arrêtés!"

        Write-Step "2/5 Rebuilding all images (SANS cache)..."
        docker-compose build --no-cache
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Build échoué!"
            exit 1
        }
        Write-Success "Build complet réussi!"

        Write-Step "3/5 Starting databases..."
        docker-compose up -d postgres mongodb redis
        Write-Success "Bases de données démarrées!"

        Write-Step "4/5 Waiting for databases to be ready..."
        Write-Warning "Attente 15 secondes pour initialisation..."
        Start-Sleep -Seconds 15

        Write-Step "5/5 Starting all services..."
        docker-compose up -d
        Write-Success "Services démarrés!"

        Write-Warning "Attente 30 secondes pour démarrage complet..."
        Start-Sleep -Seconds 30

        Write-Step "Vérification finale..."
        docker-compose ps

        Write-Step "Testing API Gateway..."
        $response = curl -s http://localhost:8000/health
        if ($response) {
            Write-Success "✅ API Gateway répond!"
            Write-Host $response
        } else {
            Write-Warning "⚠️  API Gateway ne répond pas encore, réessayez dans 10s"
        }

        Write-Success "✅ Rebuild FULL complété!"
        Write-Step "Frontend disponible: http://localhost:3000"
        Write-Step "API Gateway: http://localhost:8000/health"
    }

    'clean' {
        Write-Host "`n🧹 Mode CLEAN (Nettoyage complet + Rebuild)"
        Write-Host "───────────────────────────────────────────────────────`n"

        Write-Warning "⚠️  ATTENTION: Ceci supprimera TOUTES les données Docker!"
        Write-Warning "Les volumes de BD seront SUPPRIMÉS"
        $confirmation = Read-Host "Êtes-vous sûr? (oui/non)"

        if ($confirmation -ne 'oui') {
            Write-Step "Opération annulée"
            exit 0
        }

        Write-Step "1/6 Stopping all containers..."
        docker-compose down
        Write-Success "Containers arrêtés!"

        Write-Step "2/6 Removing all images..."
        docker-compose down --rmi all
        Write-Success "Images supprimées!"

        Write-Step "3/6 Cleaning Docker system..."
        docker system prune -f
        Write-Success "Système nettoyé!"

        Write-Step "4/6 Rebuilding all images..."
        docker-compose build --no-cache
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Build échoué!"
            exit 1
        }
        Write-Success "Build réussi!"

        Write-Step "5/6 Starting databases..."
        docker-compose up -d postgres mongodb redis
        Write-Success "BDs démarrées!"

        Write-Step "6/6 Starting all services..."
        Write-Warning "Attente 15 secondes..."
        Start-Sleep -Seconds 15
        docker-compose up -d

        Write-Warning "Attente 30 secondes pour démarrage..."
        Start-Sleep -Seconds 30

        docker-compose ps
        Write-Success "✅ CLEAN Rebuild complété!"
    }
}

Write-Host "`n═══════════════════════════════════════════════════════════"
Write-Host "🎉 Rebuild Script Terminé!"
Write-Host "═══════════════════════════════════════════════════════════`n"

Write-Step "📚 Vérifications recommandées:"
Write-Host "   1. Ouvrir http://localhost:3000 pour voir le frontend"
Write-Host "   2. Tester http://localhost:8000/health pour l'API"
Write-Host "   3. Vérifier docker-compose logs pour les erreurs"
Write-Host "   4. Lire DOCKER_REBUILD_GUIDE.md pour le dépannage`n"

