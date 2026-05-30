# 🚀 GUIDE COMPLET DE DÉPLOIEMENT - PLATEFORME DE SERVICES

## 📋 Table des Matières

1. [Prérequis](#prérequis)
2. [Architecture de l'Application](#architecture)
3. [Installation et Configuration](#installation)
4. [Déploiement avec Docker](#déploiement-docker)
5. [Vérification et Tests](#vérification-et-tests)
6. [Accès à l'Application](#accès)
7. [Dépannage](#dépannage)
8. [Production](#production)

---

## 🎯 PRÉREQUIS

### Logiciels Requis

- **Docker Desktop** (Windows/Mac/Linux)
  - Version minimale : 20.10.0
  - Téléchargement : https://www.docker.com/products/docker-desktop
  
- **PowerShell** (Windows) ou **Terminal** (Linux/Mac)
  
- **Git** (optionnel, pour cloner le projet)
  - https://git-scm.com/

### Ressources Système Requises

- **RAM :** 4 GB minimum (8 GB recommandé)
- **CPU :** 2 coeurs minimum (4 coeurs recommandé)
- **Disque :** 5 GB d'espace libre minimum
- **Ports disponibles :** 3000, 5432, 27017, 6379, 8000-8010

---

## 🏗️ ARCHITECTURE

### Services Déployés

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                         │
│                  React (Port 3000)                  │
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│                 API GATEWAY                         │
│               FastAPI (Port 8000)                   │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┴────────────┬────────────┬──────────┐
        │                         │            │          │
   ┌────▼────┐              ┌─────▼─────┐ ┌───▼───┐ ┌──▼──┐
   │  Auth   │              │   User    │ │Category│ │ ... │
   │ :8001   │              │  :8002    │ │ :8003  │ │     │
   └────┬────┘              └─────┬─────┘ └───┬───┘ └─────┘
        │                        │           │
   ┌────▼────────────────────────▼───────────▼────┐
   │                                              │
   │  PostgreSQL (Port 5432)                      │
   │  MongoDB (Port 27017)                        │
   │  Redis (Port 6379)                           │
   │                                              │
   └──────────────────────────────────────────────┘
```

### Liste Complète des Services

| Service | Port | Description |
|---------|------|-------------|
| Frontend React | 3000 | Interface utilisateur |
| API Gateway | 8000 | Point d'entrée unique |
| Auth Service | 8001 | Authentification |
| User Service | 8002 | Gestion utilisateurs |
| Category Service | 8003 | Catégories et métiers |
| Content Service | 8004 | Contenu |
| Messaging Service | 8005 | Messagerie |
| Review Service | 8006 | Avis et notations |
| Payment Service | 8007 | Paiements |
| Verification AI | 8008 | Vérification IA documents |
| Chatbot Service | 8009 | Chatbot IA |
| Notification Service | 8010 | Notifications |
| PostgreSQL | 5432 | Base de données SQL |
| MongoDB | 27017 | Base de données NoSQL |
| Redis | 6379 | Cache et messages |

---

## 📥 INSTALLATION ET CONFIGURATION

### Étape 1 : Préparation du Projet

#### 1.1 Créer le fichier `.env`

Copiez le fichier `.env.example` à la racine :

```powershell
Copy-Item .env.example .env
```

#### 1.2 Configurer les Variables d'Environnement

Ouvrez le fichier `.env` et configurez :

```env
# ============================================
# JWT & Sécurité - IMPORTANT: Changez ceci !
# ============================================
JWT_SECRET_KEY=votre-cle-secrete-tres-longue-et-complexe-ici
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# ============================================
# PostgreSQL
# ============================================
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres_secure_password_123
POSTGRES_DB=platform_db

# ============================================
# MongoDB
# ============================================
MONGO_INITDB_ROOT_USERNAME=mongo
MONGO_INITDB_ROOT_PASSWORD=mongo_secure_password_456

# ============================================
# Frontend
# ============================================
REACT_APP_API_URL=http://localhost:8000/api
```

⚠️ **IMPORTANT EN PRODUCTION :**
- Changez TOUS les mots de passe
- Générez une clé JWT secrète forte (minimum 32 caractères)
- N'utilisez jamais les valeurs par défaut en production

---

## 🐳 DÉPLOIEMENT AVEC DOCKER

### Méthode 1 : Démarrage Simple (Recommandé pour Test)

#### Étape 1 : Nettoyer l'Environnement

```powershell
# Arrêter et supprimer tous les conteneurs existants
docker-compose down -v

# Supprimer les images cachées (optionnel)
docker system prune -a
```

#### Étape 2 : Construction et Démarrage

```powershell
# Construction et lancement de tous les services
docker-compose up --build
```

**Options :**
- `--build` : Reconstruit les images même si elles existent déjà
- `-d` : Lancement en arrière-plan (detaché mode)
- `--force-recreate` : Recrée tous les conteneurs

**Exemple avec options recommandées :**
```powershell
docker-compose up --build -d
```

#### Étape 3 : Surveillance des Logs

```powershell
# Voir les logs de tous les services
docker-compose logs -f

# Voir les logs d'un service spécifique
docker-compose logs -f auth-service

# Voir les logs des bases de données
docker-compose logs -f postgres
docker-compose logs -f mongodb
```

### Méthode 2 : Démarrage Progressif (Pour Débogage)

#### Étape 1 : Démarrer les Bases de Données

```powershell
# Démarrer uniquement PostgreSQL, MongoDB et Redis
docker-compose up -d postgres mongodb redis

# Attendre qu'elles soient prêtes (30 secondes)
Start-Sleep -Seconds 30

# Vérifier la santé des bases de données
docker-compose ps
```

#### Étape 2 : Démarrer les Services Backend

```powershell
# Démarrer l'Auth Service en premier
docker-compose up -d auth-service

# Attendre son initialisation
Start-Sleep -Seconds 10

# Vérifier les logs
docker-compose logs auth-service

# Démarrer tous les autres services
docker-compose up -d user-service category-service content-service messaging-service review-service payment-service verification-ai-service chatbot-service notification-service api-gateway
```

#### Étape 3 : Démarrer le Frontend

```powershell
# Démarrer le frontend en dernier
docker-compose up -d frontend
```

### Méthode 3 : Reconstruction Complète (En cas de Problème)

```powershell
# 1. Tout arrêter et supprimer
docker-compose down -v --rmi all

# 2. Nettoyer Docker
docker system prune -a --volumes

# 3. Reconstruire sans cache
docker-compose build --no-cache

# 4. Redémarrer
docker-compose up -d
```

---

## ✅ VÉRIFICATION ET TESTS

### Étape 1 : Vérifier l'État des Conteneurs

```powershell
# Liste de tous les conteneurs
docker-compose ps

# Tous doivent être en état "Up" et "healthy"
```

**Sortie attendue :**
```
NAME                    STATUS         PORTS
platform-postgres       Up (healthy)   0.0.0.0:5432->5432/tcp
platform-mongodb        Up (healthy)   0.0.0.0:27017->27017/tcp
platform-redis          Up (healthy)   0.0.0.0:6379->6379/tcp
auth-service            Up (healthy)   0.0.0.0:8001->8001/tcp
user-service            Up             0.0.0.0:8002->8002/tcp
...
frontend                Up             0.0.0.0:3000->3000/tcp
```

### Étape 2 : Tester les Bases de Données

#### PostgreSQL

```powershell
# Vérifier la connexion
docker exec platform-postgres pg_isready -U postgres

# Se connecter à la base de données
docker exec -it platform-postgres psql -U postgres -d platform_db
```

Dans PostgreSQL :
```sql
-- Vérifier les tables créées
\dt

-- Quitter
\q
```

#### MongoDB

```powershell
# Vérifier la connexion
docker exec platform-mongodb mongosh --eval "db.runCommand('ping')"

# Se connecter à MongoDB
docker exec -it platform-mongodb mongosh -u mongo -p mongo
```

Dans MongoDB :
```javascript
// Afficher les bases de données
show dbs

// Utiliser la base platform_content
use platform_content

// Afficher les collections
show collections

// Quitter
exit
```

#### Redis

```powershell
# Vérifier la connexion
docker exec platform-redis redis-cli ping

# Doit répondre : PONG
```

### Étape 3 : Tester les Services Individuels

```powershell
# Test de chaque service via health check
curl http://localhost:8001/health  # Auth Service
curl http://localhost:8002/health  # User Service
curl http://localhost:8003/health  # Category Service
curl http://localhost:8004/health  # Content Service
curl http://localhost:8005/health  # Messaging Service
curl http://localhost:8006/health  # Review Service
curl http://localhost:8007/health  # Payment Service
curl http://localhost:8008/health  # Verification AI
curl http://localhost:8009/health  # Chatbot Service
curl http://localhost:8010/health  # Notification Service
```

### Étape 4 : Tester l'API Gateway

```powershell
# Health check global
curl http://localhost:8000/health

# Endpoint racine
curl http://localhost:8000/

# Tester les catégories (doit retourner des données)
curl http://localhost:8000/api/categories

# Tester les métiers
curl http://localhost:8000/api/subcategories
```

### Étape 5 : Exécuter le Script de Test Automatique

```powershell
# Exécuter le script PowerShell de test
.\test-platform.ps1
```

Ce script teste automatiquement :
- ✓ Tous les services individuels
- ✓ L'API Gateway
- ✓ Les bases de données
- ✓ Les fonctionnalités métier
- ✓ L'état des conteneurs

---

## 🌐 ACCÈS À L'APPLICATION

### URLs Principales

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Interface principale |
| **API Gateway** | http://localhost:8000 | API complète |
| **Health Check** | http://localhost:8000/health | État des services |
| **Admin Dashboard** | http://localhost:3000/admin/dashboard | Panel admin |

### Premiers Pas dans l'Application

#### 1. Créer un Compte Administrateur

**Option A : Via le Frontend**
1. Ouvrez http://localhost:3000/register
2. Remplissez le formulaire :
   - Nom complet : `Administrateur Test`
   - Email : `admin@platform.com`
   - Téléphone : `0612345678`
   - Rôle : **Admin**
   - Mot de passe : `Admin123!`
   - Confirmer le mot de passe : `Admin123!`
3. Cliquez sur "S'inscrire"

**Option B : Via cURL**
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@platform.com",
    "password": "Admin123!",
    "full_name": "Administrateur Test",
    "role": "admin",
    "phone": "0612345678"
  }'
```

#### 2. Se Connecter

**Option A : Via le Frontend**
1. Ouvrez http://localhost:3000/login
2. Entrez vos identifiants :
   - Email : `admin@platform.com`
   - Mot de passe : `Admin123!`
3. Cliquez sur "Se connecter"

**Option B : Via cURL**
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@platform.com",
    "password": "Admin123!"
  }'
```

**Réponse attendue :**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user_id": "1",
  "role": "admin"
}
```

#### 3. Accéder au Dashboard Admin

Après connexion :
1. Cliquez sur votre avatar en haut à droite
2. Sélectionnez "Tableau de bord"
3. Vous arrivez sur http://localhost:3000/admin/dashboard

#### 4. Configurer les Catégories et Métiers

Dans le dashboard admin :

**Onglet Catégories :**
- Cliquez sur "Nouvelle catégorie"
- Exemples :
  - Nom : `Bâtiment`
  - Description : `Travaux du bâtiment et construction`
  - Icône : `🏠`

**Onglet Métiers :**
- Cliquez sur "Nouveau métier"
- Sélectionnez une catégorie
- Configurez l'exigence de certificat :
  - ✅ **Avec attestation** : Plombier, Électricien, Maçon, Auxiliaire de vie
  - ❌ **Sans attestation** : Femme de ménage, Développeur Web, Coiffeur

#### 5. Tester la Création de Compte Prestataire

1. Déconnectez-vous
2. Créez un nouveau compte avec rôle "Prestataire"
3. Connectez-vous
4. Allez dans votre dashboard prestataire
5. Essayez de créer votre profil avec un métier

**Résultat attendu :**
- Si le métier **nécessite une attestation** : statut = "pending" (en attente de vérification)
- Si le métier **ne nécessite pas d'attestation** : statut = "verified" (validé automatiquement)

---

## 🔧 DÉPANNAGE

### Problème 1 : Auth-Service Ne Démarre Pas

**Symptômes :**
- Le conteneur redémarre en boucle
- Logs montrent des erreurs de connexion à PostgreSQL

**Solutions :**

```powershell
# 1. Vérifier que PostgreSQL est prêt
docker-compose logs postgres

# Attendre le message : "database system is ready to accept connections"

# 2. Redémarrer auth-service
docker-compose restart auth-service

# 3. Vérifier les logs détaillés
docker-compose logs -f auth-service

# 4. Si problème persiste, reconstruire
docker-compose down auth-service
docker-compose build --no-cache auth-service
docker-compose up -d auth-service
```

### Problème 2 : Frontend Ne Se Connecte Pas à l'API

**Symptômes :**
- Pages blanches
- Erreurs CORS dans la console
- Boutons non fonctionnels

**Solutions :**

```powershell
# 1. Vérifier que l'API Gateway est accessible
curl http://localhost:8000/health

# 2. Redémarrer le frontend
docker-compose restart frontend

# 3. Vérifier les logs du frontend
docker-compose logs -f frontend

# 4. Vider le cache du navigateur
# Chrome/Edge : Ctrl+Shift+Suppr
# Firefox : Ctrl+Shift+Suppr

# 5. En développement, activer le polling
docker-compose up -d frontend
```

### Problème 3 : Erreur de Connexion aux Bases de Données

**Symptômes :**
- Multiple services en erreur
- Logs montrent "Connection refused"

**Solutions :**

```powershell
# 1. Arrêter tous les services
docker-compose down

# 2. Supprimer les volumes de données (ATTENTION: efface les données !)
docker-compose down -v

# 3. Redémarrer les bases de données en premier
docker-compose up -d postgres mongodb redis

# 4. Attendre 30 secondes
Start-Sleep -Seconds 30

# 5. Vérifier la santé des bases de données
docker-compose ps

# 6. Démarrer les autres services
docker-compose up -d
```

### Problème 4 : Ports Déjà Utilisés

**Symptômes :**
- Erreur : "Bind for 0.0.0.0:XXXX failed: port is already allocated"

**Solutions :**

```powershell
# 1. Identifier le processus utilisant le port
netstat -ano | findstr :8000
netstat -ano | findstr :3000
netstat -ano | findstr :5432

# 2. Tuer le processus (remplacer PID par le vrai numéro)
taskkill /PID <PID> /F

# 3. Ou modifier les ports dans docker-compose.yml
# Exemple : changer "5432:5432" en "5433:5432"
```

### Problème 5 : Images Docker Corrompues

**Symptômes :**
- Erreurs lors du build
- Comportements étranges des services

**Solutions :**

```powershell
# Nettoyage complet
docker-compose down -v --rmi all
docker system prune -a --volumes

# Reconstruction from scratch
docker-compose build --no-cache
docker-compose up -d
```

---

## 🚀 PRODUCTION

### Recommandations de Sécurité

#### 1. Variables d'Environnement Sécurisées

```env
# Générer une clé JWT forte
python -c "import secrets; print(secrets.token_urlsafe(32))"

# Utiliser des mots de passe complexes
# Minimum 16 caractères avec majuscules, minuscules, chiffres, caractères spéciaux
```

#### 2. Configuration Docker Production

Modifier `docker-compose.yml` :

```yaml
version: '3.8'

services:
  frontend:
    build: ./frontend-react
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=https://api.yourdomain.com/api
      - NODE_ENV=production
    restart: always
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M

  api-gateway:
    build: ./api-gateway
    ports:
      - "8000:8000"
    environment:
      - ALLOWED_ORIGINS=https://yourdomain.com
    restart: always
```

#### 3. HTTPS/SSL

Utiliser Nginx comme reverse proxy :

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/ssl/certs/yourdomain.crt;
    ssl_certificate_key /etc/ssl/private/yourdomain.key;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 4. Monitoring

Ajouter des outils de surveillance :

```yaml
# Dans docker-compose.yml
services:
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    
  grafana:
    image: grafana/grafana
    ports:
      - "3001:3000"
```

### Backup des Données

#### PostgreSQL

```bash
# Backup
docker exec platform-postgres pg_dump -U postgres platform_db > backup_$(date +%Y%m%d).sql

# Restore
docker exec -i platform-postgres psql -U postgres platform_db < backup_20260323.sql
```

#### MongoDB

```bash
# Backup
docker exec platform-mongodb mongodump --out /backup/$(date +%Y%m%d)

# Restore
docker exec platform-mongodb mongorestore /backup/20260323
```

---

## 📊 COMMANDES UTILES QUOTIDIENNES

### Gestion Courante

```powershell
# Voir l'état de tous les services
docker-compose ps

# Redémarrer un service
docker-compose restart [nom-du-service]

# Voir les logs en temps réel
docker-compose logs -f [nom-du-service]

# Arrêter l'application
docker-compose down

# Redémarrer l'application
docker-compose up -d

# Mettre à jour un service
docker-compose pull [nom-du-service]
docker-compose up -d [nom-du-service]

# Nettoyer l'espace disque
docker system prune -a
```

### Accès aux Services

```powershell
# Shell dans un conteneur
docker exec -it [nom-du-conteneur] bash

# Base de données PostgreSQL
docker exec -it platform-postgres psql -U postgres -d platform_db

# Base de données MongoDB
docker exec -it platform-mongodb mongosh -u mongo -p mongo

# Redis CLI
docker exec -it platform-redis redis-cli
```

---

## ✅ CHECKLIST DE DÉPLOIEMENT RÉUSSI

### Avant Déploiement

- [ ] Docker Desktop installé et fonctionnel
- [ ] Fichier `.env` créé et configuré
- [ ] Clé JWT générée et sécurisée
- [ ] Mots de passe changés
- [ ] Ports disponibles (3000, 5432, 27017, 6379, 8000-8010)
- [ ] 4GB RAM minimum disponibles
- [ ] 5GB espace disque libre

### Pendant le Déploiement

- [ ] Commande `docker-compose up --build` exécutée
- [ ] Tous les conteneurs sont en état "Up"
- [ ] Bases de données en état "healthy"
- [ ] Aucun message d'erreur dans les logs
- [ ] Health checks passent avec succès

### Après Déploiement

- [ ] http://localhost:3000 accessible
- [ ] http://localhost:8000/health retourne "healthy"
- [ ] Inscription administrateur fonctionne
- [ ] Connexion fonctionne
- [ ] Dashboard admin accessible
- [ ] Catégories et métiers visibles
- [ ] Création de compte prestataire fonctionne
- [ ] Vérification IA des documents opérationnelle

---

## 🎉 CONGRATULATIONS !

Votre plateforme de services est maintenant complètement déployée et opérationnelle !

### Prochaines Étapes

1. **Personnalisation** : Adaptez les couleurs et le design selon vos maquettes Figma
2. **Contenu** : Ajoutez toutes les catégories et métiers dont vous avez besoin
3. **Tests Utilisateurs** : Créez des comptes tests (client, prestataire, admin)
4. **Documentation** : Formez vos administrateurs à l'utilisation du dashboard
5. **Monitoring** : Mettez en place des alertes de surveillance
6. **Backup** : Planifiez des sauvegardes automatiques régulières

### Support et Maintenance

- Consultez régulièrement les logs : `docker-compose logs -f`
- Gardez Docker Desktop à jour
- Sauvegardez vos données quotidiennement
- Surveillez l'utilisation des ressources

---

**Document créé le :** 23 Mars 2026  
**Version :** 1.0.0  
**Dernière mise à jour :** 23 Mars 2026
