# 🚀 Guide Complet de Déploiement

## 📋 Prérequis

### Logiciels nécessaires

1. **Docker Desktop** (Windows/Mac/Linux)
   - Télécharger: https://www.docker.com/products/docker-desktop
   - Version recommandée: 4.x ou supérieure

2. **Git** (optionnel mais recommandé)
   - Pour cloner et versionner le projet

3. **Node.js 18+** (pour développement frontend)
   - Télécharger: https://nodejs.org/

4. **Python 3.11+** (pour développement backend)
   - Télécharger: https://www.python.org/

## 🔧 Installation

### Option 1: Déploiement avec Docker (Recommandé)

#### Étape 1: Cloner ou copier le projet

```bash
cd "D:\Projet New version"
```

#### Étape 2: Lancer la plateforme

**Sur Windows (PowerShell):**
```powershell
.\start.ps1
```

**Sur Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

**Ou manuellement:**
```bash
docker-compose up --build
```

#### Étape 3: Accéder à la plateforme

- **Frontend:** http://localhost:3000
- **API Gateway:** http://localhost:8000
- **Auth Service:** http://localhost:8001/docs (Swagger UI)
- **User Service:** http://localhost:8002/docs
- **Category Service:** http://localhost:8003/docs
- **Content Service:** http://localhost:8004/docs
- **Messaging Service:** http://localhost:8005/docs
- **Review Service:** http://localhost:8006/docs
- **Payment Service:** http://localhost:8007/docs
- **Verification AI:** http://localhost:8008/docs
- **Chatbot AI:** http://localhost:8009/docs
- **Notification Service:** http://localhost:8010/docs

Chaque service a sa documentation Swagger automatique !

### Option 2: Développement Local (Sans Docker)

#### Backend

Pour chaque microservice:

```bash
# Auth Service
cd auth-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8001

# Dans un autre terminal
# User Service
cd user-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8002

# etc...
```

#### Frontend

```bash
cd frontend-react
npm install
npm start
```

## 🎯 Configuration

### Variables d'environnement

Le fichier `docker-compose.yml` contient les configurations par défaut.

Pour personnaliser:

1. **JWT Secret Key** (Sécurité)
   ```yaml
   environment:
     - JWT_SECRET_KEY=votre-clé-secrète-très-longue
   ```

2. **URLs des services**
   ```yaml
   environment:
     - AUTH_SERVICE_URL=http://auth-service:8001
     - USER_SERVICE_URL=http://user-service:8002
     # etc...
   ```

## 📊 Architecture des Ports

| Service | Port Externe | Port Interne |
|---------|-------------|--------------|
| API Gateway | 8000 | 8000 |
| Auth Service | 8001 | 8001 |
| User Service | 8002 | 8002 |
| Category Service | 8003 | 8003 |
| Content Service | 8004 | 8004 |
| Messaging Service | 8005 | 8005 |
| Review Service | 8006 | 8006 |
| Payment Service | 8007 | 8007 |
| Verification AI | 8008 | 8008 |
| Chatbot AI | 8009 | 8009 |
| Notification Service | 8010 | 8010 |
| Frontend React | 3000 | 3000 |

## 🔍 Commandes Utiles

### Gestion des conteneurs

```bash
# Voir tous les conteneurs en cours d'exécution
docker ps

# Voir tous les conteneurs (y compris arrêtés)
docker ps -a

# Arrêter tous les conteneurs
docker-compose down

# Redémarrer un service spécifique
docker-compose restart auth-service

# Reconstruire un service
docker-compose build --no-cache auth-service
docker-compose up -d auth-service
```

### Logs

```bash
# Voir les logs de tous les services
docker-compose logs -f

# Voir les logs d'un service spécifique
docker-compose logs -f auth-service

# Voir les 100 dernières lignes
docker-compose logs --tail=100 auth-service
```

### Nettoyage

```bash
# Arrêter et supprimer tous les conteneurs, réseaux
docker-compose down -v

# Supprimer toutes les images Docker
docker rmi $(docker images -q)

# Nettoyer le système Docker
docker system prune -a
```

## 🐛 Dépannage

### Problème: Port déjà utilisé

```bash
# Windows: Trouver le processus utilisant un port
netstat -ano | findstr :8000

# Tuer le processus
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

### Problème: Docker ne démarre pas

1. Redémarrer Docker Desktop
2. Vérifier les ressources système (RAM, CPU)
3. Augmenter les ressources allouées à Docker

### Problème: Build échoue

```bash
# Nettoyer le cache Docker
docker builder prune -a

# Reconstruire sans cache
docker-compose build --no-cache
```

## 🔐 Sécurité (Production)

### À faire avant la mise en production:

1. **Changer les clés secrètes**
   ```yaml
   JWT_SECRET_KEY=<clé-générée-aléatoirement>
   ```

2. **Restreindre CORS**
   - Modifier `allow_origins` dans l'API Gateway

3. **Utiliser HTTPS**
   - Configurer un reverse proxy (Nginx, Traefik)
   - Ajouter des certificats SSL/TLS

4. **Bases de données réelles**
   - Remplacer les bases simulées par PostgreSQL, MongoDB

5. **Rate Limiting**
   - Activer dans l'API Gateway

6. **Monitoring**
   - Ajouter Prometheus + Grafana
   - Centraliser les logs (ELK Stack)

## 📈 Scaling

### Kubernetes (Orchestration avancée)

Pour déployer avec Kubernetes:

1. Créer des manifests YAML pour chaque service
2. Configurer Deployments, Services, Ingress
3. Utiliser Helm Charts pour la gestion

### Load Balancing

- Utiliser Nginx ou HAProxy
- Répartir la charge entre plusieurs instances

## 🔄 CI/CD avec GitLab

### Fichier `.gitlab-ci.yml` exemple:

```yaml
stages:
  - test
  - build
  - deploy

test:
  stage: test
  script:
    - pytest

build:
  stage: build
  script:
    - docker-compose build
  only:
    - main

deploy:
  stage: deploy
  script:
    - docker-compose up -d
  only:
    - main
```

## 📝 Checklist de Déploiement

### Développement
- [ ] Docker installé
- [ ] Docker Compose installé
- [ ] Services démarrés
- [ ] Documentation Swagger accessible

### Production
- [ ] Clés secrètes changées
- [ ] HTTPS configuré
- [ ] Bases de données persistantes
- [ ] Monitoring activé
- [ ] Backups configurés
- [ ] Rate limiting activé
- [ ] Logs centralisés

## 🆘 Support

En cas de problème:

1. Consulter les logs: `docker-compose logs -f`
2. Vérifier que Docker tourne: `docker ps`
3. Redémarrer les services: `docker-compose restart`
4. Consulter la documentation Swagger de chaque service

## 📞 Contact

- Email: support@platform.com
- Documentation complète: README.md

---

**Plateforme prête pour la production !** 🎉
