#!/bin/bash

echo "========================================="
echo "🚀 Installation des dépendances"
echo "    Plateforme Marketplace de Services"
echo "========================================="
echo ""

# Vérifier Python
echo "📦 Vérification de Python..."
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 n'est pas installé. Veuillez installer Python 3.11+"
    exit 1
fi
python_version=$(python3 --version)
echo "✅ $python_version détecté"
echo ""

# Vérifier Node.js
echo "📦 Vérification de Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé. Veuillez installer Node.js 18+"
    exit 1
fi
node_version=$(node --version)
echo "✅ $node_version détecté"
echo ""

# Vérifier pip
echo "📦 Vérification de pip..."
if ! command -v pip3 &> /dev/null; then
    echo "❌ pip3 n'est pas installé."
    exit 1
fi
echo "✅ pip3 détecté"
echo ""

# Créer un environnement virtuel global (optionnel)
echo "📦 Création d'un environnement virtuel..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "✅ Environnement virtuel créé"
else
    echo "ℹ️  L'environnement virtuel existe déjà"
fi
echo ""

# Activer l'environnement virtuel
echo "📦 Activation de l'environnement virtuel..."
source venv/bin/activate || source venv/Scripts/activate
echo "✅ Environnement activé"
echo ""

# Installer les dépendances partagées
echo "📦 Installation des dépendances partagées..."
pip install sqlalchemy==2.0.25 psycopg2-binary==2.9.9 pymongo==4.6.1 motor==3.4.0 redis==5.0.1
echo "✅ Dépendances partagées installées"
echo ""

# Installer les dépendances pour chaque microservice
services=(
    "api-gateway"
    "auth-service"
    "user-service"
    "category-service"
    "content-service"
    "messaging-service"
    "review-service"
    "payment-service"
    "verification-ai-service"
    "chatbot-service"
    "notification-service"
)

for service in "${services[@]}"; do
    echo "📦 Installation des dépendances pour $service..."
    if [ -f "$service/requirements.txt" ]; then
        cd "$service"
        pip install -r requirements.txt
        cd ..
        echo "✅ $service - terminé"
    else
        echo "⚠️  requirements.txt non trouvé pour $service"
    fi
done

echo ""
echo "========================================="
echo "🎯 Installation Backend terminée !"
echo "========================================="
echo ""

# Installation Frontend
echo "📦 Installation des dépendances Frontend..."
cd frontend-react

if [ -f "package.json" ]; then
    npm install
    echo "✅ Dépendances Frontend installées"
else
    echo "❌ package.json non trouvé"
    exit 1
fi

cd ..

echo ""
echo "========================================="
echo "🎉 INSTALLATION TERMINÉE !"
echo "========================================="
echo ""
echo "✅ Backend : Tous les microservices sont prêts"
echo "✅ Frontend : React est prêt"
echo ""
echo "📝 Prochaines étapes :"
echo "   1. Lancer les bases de données : docker-compose up -d postgres mongodb redis"
echo "   2. Lancer tous les services : docker-compose up -d"
echo "   3. Accéder au frontend : http://localhost:3000"
echo ""
echo "📚 Documentation :"
echo "   - README.md"
echo "   - DATABASE.md"
echo "   - DEPLOYMENT.md"
echo ""
