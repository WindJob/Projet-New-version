# Script de création et activation de l'environnement virtuel
# Pour Windows PowerShell

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "🐍 Création de l'environnement virtuel" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que Python est installé
try {
    $pythonVersion = python --version
    Write-Host "✅ $pythonVersion détecté" -ForegroundColor Green
} catch {
    Write-Host "❌ Python n'est pas installé !" -ForegroundColor Red
    Write-Host "Téléchargez Python 3.11+ sur https://www.python.org/downloads/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Supprimer l'ancien environnement s'il existe
if (Test-Path "venv") {
    Write-Host "⚠️  Un environnement virtuel existe déjà" -ForegroundColor Yellow
    $response = Read-Host "Voulez-vous le recréer ? (o/n)"
    
    if ($response -eq "o" -or $response -eq "O") {
        Write-Host "🗑️  Suppression de l'ancien environnement..." -ForegroundColor Yellow
        Remove-Item -Recurse -Force venv
        Write-Host "✅ Ancien environnement supprimé" -ForegroundColor Green
    } else {
        Write-Host "ℹ️  Conservation de l'environnement existant" -ForegroundColor Yellow
    }
}

# Créer le nouvel environnement
if (-not (Test-Path "venv")) {
    Write-Host "📦 Création du nouvel environnement virtuel..." -ForegroundColor Yellow
    python -m venv venv
    
    if (Test-Path "venv") {
        Write-Host "✅ Environnement virtuel créé avec succès !" -ForegroundColor Green
    } else {
        Write-Host "❌ Échec de la création de l'environnement" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "📝 Activation de l'environnement" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Activer l'environnement
Write-Host "Pour activer l'environnement, exécutez :" -ForegroundColor Yellow
Write-Host ""
Write-Host ".\venv\Scripts\Activate.ps1" -ForegroundColor White
Write-Host ""
Write-Host "Ou utilisez le script d'installation :" -ForegroundColor Yellow
Write-Host ".\install.ps1" -ForegroundColor White
Write-Host ""

# Afficher les prochaines étapes
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "📚 Prochaines étapes" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1️⃣  Activer l'environnement virtuel :" -ForegroundColor White
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor Gray
Write-Host ""
Write-Host "2️⃣  Installer les dépendances :" -ForegroundColor White
Write-Host "   pip install -r requirements.txt" -ForegroundColor Gray
Write-Host ""
Write-Host "3️⃣  Ou lancer le script automatique :" -ForegroundColor White
Write-Host "   .\install.ps1" -ForegroundColor Gray
Write-Host ""
Write-Host "4️⃣  Vérifier que l'environnement est actif :" -ForegroundColor White
Write-Host "   Vous verrez '(venv)' au début de votre ligne de commande" -ForegroundColor Gray
Write-Host ""
