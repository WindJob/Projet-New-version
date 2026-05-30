#!/bin/bash

# Script de création et activation de l'environnement virtuel
# Pour Linux/Mac

echo "========================================="
echo "🐍 Création de l'environnement virtuel"
echo "========================================="
echo ""

# Vérifier que Python est installé
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 n'est pas installé !"
    echo "Installez Python 3.11+ :"
    echo "  Ubuntu/Debian: sudo apt-get install python3.11"
    echo "  Mac: brew install python@3.11"
    exit 1
fi

python_version=$(python3 --version)
echo "✅ $python_version détecté"
echo ""

# Supprimer l'ancien environnement s'il existe
if [ -d "venv" ]; then
    echo "⚠️  Un environnement virtuel existe déjà"
    read -p "Voulez-vous le recréer ? (o/n) " response
    
    if [ "$response" = "o" ] || [ "$response" = "O" ]; then
        echo "🗑️  Suppression de l'ancien environnement..."
        rm -rf venv
        echo "✅ Ancien environnement supprimé"
    else
        echo "ℹ️  Conservation de l'environnement existant"
    fi
fi

# Créer le nouvel environnement
if [ ! -d "venv" ]; then
    echo "📦 Création du nouvel environnement virtuel..."
    python3 -m venv venv
    
    if [ -d "venv" ]; then
        echo "✅ Environnement virtuel créé avec succès !"
    else
        echo "❌ Échec de la création de l'environnement"
        exit 1
    fi
fi

echo ""
echo "========================================="
echo "📝 Activation de l'environnement"
echo "========================================="
echo ""

echo "Pour activer l'environnement, exécutez :"
echo ""
echo "  source venv/bin/activate"
echo ""
echo "Ou utilisez le script d'installation :"
echo "  ./install.sh"
echo ""

# Afficher les prochaines étapes
echo "========================================="
echo "📚 Prochaines étapes"
echo "========================================="
echo ""
echo "1️⃣  Activer l'environnement virtuel :"
echo "   source venv/bin/activate"
echo ""
echo "2️⃣  Installer les dépendances :"
echo "   pip install -r requirements.txt"
echo ""
echo "3️⃣  Ou lancer le script automatique :"
echo "   ./install.sh"
echo ""
echo "4️⃣  Vérifier que l'environnement est actif :"
echo "   Vous verrez '(venv)' au début de votre ligne de commande"
echo ""
