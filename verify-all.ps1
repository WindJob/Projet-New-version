# Script de vérification complète de la plateforme
# Ce script vérifie TOUS les points critiques avant le démarrage

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  VÉRIFICATION COMPLÈTE DE LA PLATEFORME" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

$global:ErrorsFound = 0
$global:WarningsFound = 0
$global:ChecksPassed = 0

function Write-CheckResult {
    param(
        [string]$Service,
        [string]$Check,
        [bool]$Passed,
        [string]$Message
    )
    
    if ($Passed) {
        Write-Host "  ✓ [$Service] $Check" -ForegroundColor Green
        Write-Host "    → $Message" -ForegroundColor DarkGray
        $global:ChecksPassed++
    } else {
        Write-Host "  ✗ [$Service] $Check" -ForegroundColor Red
        Write-Host "    → $Message" -ForegroundColor Yellow
        $global:ErrorsFound++
    }
}

function Write-Warning {
    param([string]$Message)
    Write-Host "  ⚠ $Message" -ForegroundColor Yellow
    $global:WarningsFound++
}

# ==========================================
# 1. VÉRIFICATION DES FICHIERS
# ==========================================
Write-Host "[1/6] Vérification des fichiers critiques..." -ForegroundColor Yellow
Write-Host ""

# Auth Service models.py
$authModels = Get-Content "auth-service\models.py" -Raw
$hasUserSession = $authModels -match "class UserSession\(Base\)"
$hasCorrectRelation = $authModels -match 'relationship\("UserSession"'
Write-CheckResult -Service "Auth Models" -Check "Classe UserSession" -Passed $hasUserSession -Message "Classe UserSession définie correctement"
Write-CheckResult -Service "Auth Models" -Check "Relation User" -Passed $hasCorrectRelation -Message "Relation pointe vers UserSession"

# Auth Service main.py
$authMain = Get-Content "auth-service\main.py" -Raw
$hasCorrectImport = $authMain -match "from models import User, UserSession, Role"
$hasPostgresRegistry = $authMain -match "db\.query\(User\)"
$hasNoMemoryDB = !($authMain -match "users_db\s*=\s*\{\}")
Write-CheckResult -Service "Auth Main" -Check "Imports" -Passed $hasCorrectImport -Message "Imports corrects (UserSession)"
Write-CheckResult -Service "Auth Main" -Check "Utilisation PostgreSQL" -Passed $hasPostgresRegistry -Message "Utilise db.query(User)"
Write-CheckResult -Service "Auth Main" -Check "Pas de DB mémoire" -Passed $hasNoMemoryDB -Message "Ne utilise pas users_db en mémoire"

# Login.js
$loginJs = Get-Content "frontend-react\src\pages\Login.js" -Raw
$hasCorrectPasswordType = $loginJs -match "type=\{showPassword \? 'text' : 'password'\}"
Write-CheckResult -Service "Login.js" -Check "Type mot de passe" -Passed $hasCorrectPasswordType -Message "Type 'text' pour afficher le mot de passe"

# authSlice.js
$authSlice = Get-Content "frontend-react\src\store\slices\authSlice.js" -Raw
$hasTokenFallback = $authSlice -match "action\.payload\.token \|\| action\.payload\.access_token"
Write-CheckResult -Service "authSlice.js" -Check "Fallback token" -Passed $hasTokenFallback -Message "Supporte token et access_token"

# Docker Compose
$dockerCompose = Get-Content "docker-compose.yml" -Raw
$hasAuthVolume = $dockerCompose -match "\.\/shared:\/app\/shared"
Write-CheckResult -Service "docker-compose" -Check "Volume shared" -Passed $hasAuthVolume -Message "Volume ./shared monté dans auth-service"

Write-Host ""

# ==========================================
# 2. VÉRIFICATION DE DOCKER
# ==========================================
Write-Host "[2/6] Vérification de Docker..." -ForegroundColor Yellow
Write-Host ""

try {
    $dockerVersion = docker --version
    Write-CheckResult -Service "Docker" -Check "Version" -Passed $true -Message $dockerVersion
} catch {
    Write-CheckResult -Service "Docker" -Check "Installation" -Passed $false -Message "Docker n'est pas installé ou pas dans le PATH"
}

try {
    $composeVersion = docker-compose --version
    Write-CheckResult -Service "Docker Compose" -Check "Version" -Passed $true -Message $composeVersion
} catch {
    Write-CheckResult -Service "Docker Compose" -Check "Installation" -Passed $false -Message "Docker Compose n'est pas installé"
}

Write-Host ""

# ==========================================
# 3. VÉRIFICATION DE NODE.JS
# ==========================================
Write-Host "[3/6] Vérification de Node.js..." -ForegroundColor Yellow
Write-Host ""

try {
    $nodeVersion = node --version
    Write-CheckResult -Service "Node.js" -Check "Version" -Passed $true -Message $nodeVersion
} catch {
    Write-CheckResult -Service "Node.js" -Check "Installation" -Passed $false -Message "Node.js n'est pas installé"
}

try {
    $npmVersion = npm --version
    Write-CheckResult -Service "npm" -Check "Version" -Passed $true -Message "v$npmVersion"
} catch {
    Write-CheckResult -Service "npm" -Check "Installation" -Passed $false -Message "npm n'est pas installé"
}

# Vérifier node_modules
$hasNodeModules = Test-Path "frontend-react\node_modules"
if ($hasNodeModules) {
    Write-CheckResult -Service "Frontend" -Check "node_modules" -Passed $true -Message "Dépendances installées"
} else {
    Write-Warning "node_modules absent - npm install sera nécessaire"
}

Write-Host ""

# ==========================================
# 4. VÉRIFICATION DES PORTS
# ==========================================
Write-Host "[4/6] Vérification des ports..." -ForegroundColor Yellow
Write-Host ""

$ports = @{
    "PostgreSQL" = 5432
    "MongoDB" = 27017
    "Redis" = 6379
    "API Gateway" = 8000
    "Auth Service" = 8001
    "Frontend" = 3000
}

foreach ($service in $ports.Keys) {
    $port = $ports[$service]
    $connection = $null
    try {
        $connection = New-Object System.Net.Sockets.TcpClient("localhost", $port)
        Write-Warning "$service utilise déjà le port $port"
    } catch {
        Write-CheckResult -Service "Ports" -Check "$service ($port)" -Passed $true -Message "Port disponible"
    } finally {
        if ($connection) { $connection.Close() }
    }
}

Write-Host ""

# ==========================================
# 5. VÉRIFICATION DES VARIABLES D'ENV
# ==========================================
Write-Host "[5/6] Vérification des variables d'environnement..." -ForegroundColor Yellow
Write-Host ""

$envFile = Get-Content ".env" -ErrorAction SilentlyContinue
if ($envFile) {
    Write-CheckResult -Service "Env" -Check "Fichier .env" -Passed $true -Message "Fichier .env présent"
    
    $hasJWT = $envFile -match "JWT_SECRET_KEY="
    Write-CheckResult -Service "Env" -Check "JWT_SECRET_KEY" -Passed $hasJWT -Message "Clé JWT définie"
    
    $hasDB = $envFile -match "DATABASE_URL="
    Write-CheckResult -Service "Env" -Check "DATABASE_URL" -Passed $hasDB -Message "URL PostgreSQL définie"
    
    $hasMongo = $envFile -match "MONGODB_URL="
    Write-CheckResult -Service "Env" -Check "MONGODB_URL" -Passed $hasMongo -Message "URL MongoDB définie"
} else {
    Write-CheckResult -Service "Env" -Check "Fichier .env" -Passed $false -Message "Fichier .env manquant"
}

Write-Host ""

# ==========================================
# 6. VÉRIFICATION DE LA SYNTAXE PYTHON
# ==========================================
Write-Host "[6/6] Vérification de la syntaxe Python..." -ForegroundColor Yellow
Write-Host ""

$pythonFiles = @(
    "auth-service\main.py",
    "auth-service\models.py",
    "api-gateway\main.py"
)

foreach ($file in $pythonFiles) {
    if (Test-Path $file) {
        try {
            $result = python -m py_compile $file 2>&1
            if ($LASTEXITCODE -eq 0) {
                Write-CheckResult -Service "Syntaxe" -Check $file -Passed $true -Message "Syntaxe valide"
            } else {
                Write-CheckResult -Service "Syntaxe" -Check $file -Passed $false -Message "Erreur de syntaxe détectée"
            }
        } catch {
            Write-Warning "Impossible de vérifier $file (Python pas installé ?)"
        }
    }
}

Write-Host ""

# ==========================================
# RÉSUMÉ FINAL
# ==========================================
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  RÉSUMÉ DE LA VÉRIFICATION" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "  Checks passés :    $($global:ChecksPassed)" -ForegroundColor Green
Write-Host "  Erreurs trouvées : $($global:ErrorsFound)" -ForegroundColor $(if ($global:ErrorsFound -gt 0) { "Red" } else { "Green" })
Write-Host "  Avertissements :   $($global:WarningsFound)" -ForegroundColor Yellow
Write-Host ""

if ($global:ErrorsFound -eq 0) {
    Write-Host "================================================" -ForegroundColor Green
    Write-Host "  ✅ TOUT EST CONFORME !" -ForegroundColor Green
    Write-Host "================================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Vous pouvez démarrer l'application en toute confiance." -ForegroundColor White
    Write-Host ""
    Write-Host "Commande :" -ForegroundColor Yellow
    Write-Host "  .\start-and-test.ps1" -ForegroundColor Cyan
    Write-Host ""
} else {
    Write-Host "================================================" -ForegroundColor Red
    Write-Host "  ❌ ERREURS DÉTECTÉES" -ForegroundColor Red
    Write-Host "================================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Veuillez corriger les erreurs ci-dessus avant de démarrer." -ForegroundColor White
    Write-Host ""
}

if ($global:WarningsFound -gt 0) {
    Write-Host "Notes :" -ForegroundColor Yellow
    Write-Host "  Les avertissements ne bloquent pas le démarrage mais méritent attention." -ForegroundColor DarkGray
    Write-Host ""
}

Write-Host "Appuyez sur une touche pour quitter..." -ForegroundColor DarkGray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
