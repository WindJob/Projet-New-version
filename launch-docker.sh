#!/bin/bash
# Script Bash - Lancer l'application avec Docker
# Usage: chmod +x launch-docker.sh && ./launch-docker.sh

# Couleurs
INFO='\033[0;36m'      # Cyan
SUCCESS='\033[0;32m'   # Green
ERROR='\033[0;31m'     # Red
WARNING='\033[1;33m'   # Yellow
NC='\033[0m'           # No Color

# Flags
CLEAN=false
BUILD=false
LOGS=false
HELP=false

# Parser les arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -c|--clean)
            CLEAN=true
            shift
            ;;
        -b|--build)
            BUILD=true
            shift
            ;;
        -l|--logs)
            LOGS=true
            shift
            ;;
        -h|--help)
            HELP=true
            shift
            ;;
        *)
            echo "Option inconnue: $1"
            HELP=true
            shift
            ;;
    esac
done

# Afficher l'aide
if [ "$HELP" = true ]; then
    cat << EOF
${INFO}
🐳 Script de Lancement Docker

Usage: ./launch-docker.sh [Options]

Options:
  -c, --clean     Nettoyer (docker-compose down) avant le lancement
  -b, --build     Rebuilder les images (--no-cache)
  -l, --logs      Afficher les logs en temps réel après le lancement
  -h, --help      Afficher cette aide

Exemples:
  ./launch-docker.sh                     # Lancer normalement
  ./launch-docker.sh -c -b               # Nettoyer et rebuilder
  ./launch-docker.sh -l                  # Lancer et voir les logs
${NC}
EOF
    exit 0
fi

# En-tête
echo -e "${INFO}"
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  🐳 Lancer l'Application avec Docker                          ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Étape 1 : Vérifier que .env existe
echo -e "${INFO}Étape 1 : Vérifier la configuration${NC}"
if [ ! -f ".env" ]; then
    echo -e "${WARNING}Fichier .env non trouvé !${NC}"
    echo -e "${INFO}Veuillez créer le fichier .env avant de continuer.${NC}"
    echo -e "${INFO}Consultez GUIDE_DOCKER_COMPLET.md pour les instructions.${NC}"
    exit 1
else
    echo -e "${SUCCESS}.env trouvé${NC}"
fi

# Étape 2 : Vérifier Docker
echo -e "${INFO}Étape 2 : Vérifier Docker${NC}"
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version)
    echo -e "${SUCCESS}Docker détecté: $DOCKER_VERSION${NC}"
else
    echo -e "${ERROR}Docker n'est pas installé${NC}"
    exit 1
fi

# Étape 3 : Vérifier Docker Compose
echo -e "${INFO}Étape 3 : Vérifier Docker Compose${NC}"
if command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE_VERSION=$(docker-compose --version)
    echo -e "${SUCCESS}Docker Compose détecté: $DOCKER_COMPOSE_VERSION${NC}"
else
    echo -e "${ERROR}Docker Compose n'est pas installé${NC}"
    exit 1
fi

# Étape 4 : Nettoyer si demandé
if [ "$CLEAN" = true ]; then
    echo -e "${WARNING}Étape 4 : Nettoyer les anciens conteneurs${NC}"
    echo -e "${INFO}Exécution: docker-compose down${NC}"
    docker-compose down
    echo -e "${SUCCESS}Anciens conteneurs supprimés${NC}"
else
    echo -e "${INFO}Étape 4 : (Sauté) Nettoyage${NC}"
fi

# Étape 5 : Valider la configuration
echo -e "${INFO}Étape 5 : Valider docker-compose.yml${NC}"
if docker-compose config > /dev/null; then
    echo -e "${SUCCESS}Configuration Docker Compose valide${NC}"
else
    echo -e "${ERROR}Configuration Docker Compose invalide${NC}"
    exit 1
fi

# Étape 6 : Builder si demandé
if [ "$BUILD" = true ]; then
    echo -e "${WARNING}Étape 6 : Rebuilder les images (--no-cache)${NC}"
    echo -e "${INFO}Cela peut prendre 5-15 minutes...${NC}"
    docker-compose build --no-cache
    if [ $? -ne 0 ]; then
        echo -e "${ERROR}Erreur lors du build${NC}"
        exit 1
    fi
    echo -e "${SUCCESS}Images rebuilders${NC}"
else
    echo -e "${INFO}Étape 6 : (Sauté) Build${NC}"
fi

# Étape 7 : Démarrer les BD
echo -e "${WARNING}Étape 7 : Lancer les bases de données${NC}"
echo -e "${INFO}Exécution: docker-compose up -d postgres mongodb redis${NC}"
docker-compose up -d postgres mongodb redis
echo -e "${INFO}Attendre 15 secondes que les BD démarrent...${NC}"
sleep 15
echo -e "${SUCCESS}Bases de données lancées${NC}"

# Étape 8 : Démarrer tous les services
echo -e "${WARNING}Étape 8 : Lancer tous les services${NC}"
echo -e "${INFO}Exécution: docker-compose up -d${NC}"
docker-compose up -d
echo -e "${INFO}Attendre 30 secondes que les services démarrent...${NC}"
sleep 30

# Étape 9 : Vérifier le statut
echo -e "${INFO}Étape 9 : Vérifier le statut des conteneurs${NC}"
docker-compose ps

# Étape 10 : Tester l'application
echo -e "${INFO}Étape 10 : Tester l'API Gateway${NC}"
if curl -s http://localhost:8000/health > /dev/null; then
    echo -e "${SUCCESS}API Gateway fonctionne${NC}"
else
    echo -e "${WARNING}API Gateway ne répond pas encore, attendez un peu plus...${NC}"
fi

# Résumé
echo -e "${SUCCESS}"
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  ✅ Application Lancée !                                      ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "📌 URLs d'Accès:"
echo "   Frontend React: http://localhost:3000"
echo "   API Gateway:    http://localhost:8000"
echo "   Health Check:   http://localhost:8000/health"
echo ""
echo "🐳 Commandes Utiles:"
echo "   Voir les logs:         docker-compose logs -f"
echo "   Arrêter:              docker-compose down"
echo "   Redémarrer:           docker-compose restart"
echo "   Redémarrer un service: docker-compose restart api-gateway"
echo ""
echo "📚 Documentation:"
echo "   Consultez GUIDE_DOCKER_COMPLET.md pour plus d'infos"
echo ""
echo "⚠️  Important:"
echo "   Ne pas committer le fichier .env sur Git"
echo -e "${NC}"

# Afficher les logs si demandé
if [ "$LOGS" = true ]; then
    echo -e "${INFO}Affichage des logs en temps réel (Ctrl+C pour arrêter)...${NC}"
    sleep 2
    docker-compose logs -f
fi

exit 0

