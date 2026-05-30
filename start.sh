#!/bin/bash

echo "🚀 Démarrage de la plateforme..."
echo ""

# Vérifier si Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé. Veuillez installer Docker Desktop."
    exit 1
fi

# Vérifier si Docker Compose est installé
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé."
    exit 1
fi

echo "✅ Docker et Docker Compose sont installés"
echo ""

# Build des images
echo "📦 Construction des images Docker..."
docker-compose build

echo ""
echo "🚀 Lancement des services..."
docker-compose up -d

echo ""
echo "⏳ Attente du démarrage des services..."
sleep 10

echo ""
echo "✅ Plateforme démarrée avec succès !"
echo ""
echo "📍 Accès aux services :"
echo "   Frontend React: http://localhost:3000"
echo "   API Gateway: http://localhost:8000"
echo "   Auth Service: http://localhost:8001"
echo "   User Service: http://localhost:8002"
echo "   Category Service: http://localhost:8003"
echo "   Content Service: http://localhost:8004"
echo "   Messaging Service: http://localhost:8005"
echo "   Review Service: http://localhost:8006"
echo "   Payment Service: http://localhost:8007"
echo "   Verification AI: http://localhost:8008"
echo "   Chatbot AI: http://localhost:8009"
echo "   Notification Service: http://localhost:8010"
echo ""
echo "📝 Pour voir les logs : docker-compose logs -f"
echo "🛑 Pour arrêter : docker-compose down"
echo ""
