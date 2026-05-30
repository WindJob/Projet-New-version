# 📦 Guide Complet d'Installation

## 🎯 Vue d'ensemble

Ce guide vous accompagne pas à pas pour installer **toutes les dépendances** nécessaires au fonctionnement de la plateforme.

## ⚡ Installation Rapide (Recommandée)

### Windows (PowerShell)

```powershell
# 1. Se rendre dans le dossier du projet
cd "D:\Projet New version"

# 2. Lancer le script d'installation
.\install.ps1

# 3. Attendre la fin de l'installation (5-10 minutes)
```

### Linux/Mac

```bash
# 1. Se rendre dans le dossier du projet
cd "D:\Projet New version"

# 2. Rendre le script exécutable
chmod +x install.sh

# 3. Lancer le script d'installation
./install.sh

# 4. Attendre la fin de l'installation (5-10 minutes)
```

## 📋 Prérequis

### 1. Python 3.11+

**Vérification :**
```bash
python --version
```

**Installation :**
- Windows : https://www.python.org/downloads/
- Linux : `sudo apt-get install python3.11` ou `sudo yum install python3.11`
- Mac : `brew install python@3.11`

### 2. Node.js 18+

**Vérification :**
```bash
node --version
```

**Installation :**
- Tous OS : https://nodejs.org/ (télécharger la version LTS)

### 3. pip (Gestionnaire de paquets Python)

**Vérification :**
```bash
pip --version
```

Normalement inclus avec Python 3.11+

### 4. npm (Gestionnaire de paquets Node.js)

**Vérification :**
```bash
npm --version
```

Normalement inclus avec Node.js 18+

### 5. Docker et Docker Compose (Optionnel mais recommandé)

**Vérification :**
```bash
docker --version
docker-compose --version
```

**Installation :**
- Télécharger Docker Desktop : https://www.docker.com/products/docker-desktop

## 🔧 Installation Manuelle (Alternative)

Si vous préférez installer manuellement chaque composant :

### Étape 1 : Créer un environnement virtuel

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### Étape 2 : Installer les dépendances globales

```bash
pip install -r requirements.txt
```

### Étape 3 : Installer les dépendances de chaque microservice

```bash
# API Gateway
cd api-gateway
pip install -r requirements.txt
cd ..

# Auth Service
cd auth-service
pip install -r requirements.txt
cd ..

# User Service
cd user-service
pip install -r requirements.txt
cd ..

# Category Service
cd category-service
pip install -r requirements.txt
cd ..

# Content Service
cd content-service
pip install -r requirements.txt
cd ..

# Messaging Service
cd messaging-service
pip install -r requirements.txt
cd ..

# Review Service
cd review-service
pip install -r requirements.txt
cd ..

# Payment Service
cd payment-service
pip install -r requirements.txt
cd ..

# Verification AI Service
cd verification-ai-service
pip install -r requirements.txt
cd ..

# Chatbot Service
cd chatbot-service
pip install -r requirements.txt
cd ..

# Notification Service
cd notification-service
pip install -r requirements.txt
cd ..
```

### Étape 4 : Installer les dépendances Frontend

```bash
cd frontend-react
npm install
cd ..
```

## ✅ Vérification de l'Installation

### Backend

Pour chaque microservice, vérifiez que vous pouvez l'importer sans erreur :

```bash
# Exemple pour Auth Service
cd auth-service
python -c "import main; print('✅ Auth Service OK')"
cd ..
```

### Frontend

```bash
cd frontend-react
npm run build
cd ..
```

Si la build réussit sans erreur, c'est parfait ! ✅

## 🐛 Problèmes Courants

### Erreur : "Python n'est pas reconnu"

**Solution :**
- Redémarrer le terminal après l'installation de Python
- Ajouter Python au PATH manuellement
- Utiliser `py` au lieu de `python` sur Windows

### Erreur : "Permission denied" lors de l'installation pip

**Solution :**
```bash
# Linux/Mac
pip install --user -r requirements.txt

# Ou utiliser sudo (déconseillé)
sudo pip install -r requirements.txt
```

### Erreur : "npm ERR! code EACCES"

**Solution :**
```bash
# Linux/Mac
sudo chown -R $(whoami) ~/.npm

# Ou installer npm config
npm config set prefix ~/.npm-global
```

### Erreur : "No module named 'sqlalchemy'"

**Solution :**
```bash
# Réinstaller SQLAlchemy
pip install --force-reinstall sqlalchemy==2.0.25
```

### Erreur : "ModuleNotFoundError: No module named 'shared'"

**Solution :**
```bash
# Ajouter le dossier shared au PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:/chemin/vers/D:/Projet New version/shared"

# Ou copier le dossier shared dans chaque service
cp -r shared api-gateway/
cp -r shared auth-service/
# etc...
```

## 📊 Liste Complète des Dépendances

### Backend (Python)

| Package | Version | Utilité |
|---------|---------|---------|
| FastAPI | 0.109.0 | Framework web |
| Uvicorn | 0.27.0 | Serveur ASGI |
| Pydantic | 2.5.3 | Validation de données |
| SQLAlchemy | 2.0.25 | ORM PostgreSQL |
| Psycopg2-binary | 2.9.9 | Driver PostgreSQL |
| PyMongo | 4.6.1 | Driver MongoDB |
| Motor | 3.4.0 | MongoDB async |
| Redis | 5.0.1 | Client Redis |
| PyJWT | 2.8.0 | Authentification JWT |
| WebSockets | 12.0 | Communication temps réel |
| Pillow | 10.2.0 | Traitement d'images |
| HTTPX | 0.26.0 | Client HTTP async |

### Frontend (Node.js)

| Package | Version | Utilité |
|---------|---------|---------|
| React | 18.2.0 | Bibliothèque UI |
| React Router | 6.21.0 | Navigation |
| Material-UI | 5.15.3 | Composants UI |
| Redux Toolkit | 2.0.1 | Gestion d'état |
| Axios | 1.6.5 | Requêtes HTTP |

## 🚀 Après l'Installation

### 1. Lancer les bases de données

```bash
docker-compose up -d postgres mongodb redis
```

### 2. Lancer tous les services

```bash
docker-compose up -d
```

### 3. Vérifier que tout fonctionne

```bash
docker-compose ps
```

Tous les services doivent être en état `healthy`.

### 4. Accéder à la plateforme

- **Frontend :** http://localhost:3000
- **API Gateway :** http://localhost:8000
- **Swagger UI (chaque service) :** http://localhost:800X/docs

## 🧹 Nettoyage (si nécessaire)

### Supprimer l'environnement virtuel

```bash
# Windows
rmdir /s venv

# Linux/Mac
rm -rf venv
```

### Supprimer node_modules

```bash
# Windows
rmdir /s frontend-react\node_modules

# Linux/Mac
rm -rf frontend-react/node_modules
```

### Réinstaller proprement

```bash
# Tout supprimer et réinstaller
rm -rf venv frontend-react/node_modules
./install.sh  # ou .\install.ps1
```

## 📞 Support

En cas de problème :

1. Vérifiez les logs d'erreur
2. Consultez la documentation :
   - README.md
   - DATABASE.md
   - DEPLOYMENT.md
3. Vérifiez que tous les prérequis sont installés
4. Essayez de réinstaller dans un nouvel environnement virtuel

## ✨ Résumé

Après avoir suivi ce guide, vous aurez :

✅ Toutes les dépendances Python installées  
✅ Toutes les dépendances Node.js installées  
✅ Un environnement virtuel configuré  
✅ Les bases de données prêtes (via Docker)  
✅ La plateforme prête à être lancée  

**Temps moyen d'installation : 5-10 minutes** ⏱️

Bon développement ! 🚀
