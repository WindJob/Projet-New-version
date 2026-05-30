# 🚀 GUIDE D'EXÉCUTION - LANCER L'APPLICATION AVEC DOCKER

## ✅ Prérequis Vérifiés

- ✅ Clé JWT générée et configurée dans `.env`
- ✅ Fichier `.env` mis à jour avec les bonnes URLs Docker
- ✅ Tous les fichiers corrigés validés
- ✅ Docker et Docker Compose installés

---

## 📋 Plan d'Exécution (Étapes à Suivre)

### **ÉTAPE 1 : Arrêter les Anciens Conteneurs** (5 min)

Si vous avez déjà lancé l'application avant, nettoyer d'abord :

```powershell
# Arrêter et supprimer tous les conteneurs existants
docker-compose down

# Optionnel : Supprimer aussi les images anciennes
# docker-compose down --rmi all

# Vérifier qu'il n'y a plus de conteneurs
docker-compose ps
```

**Résultat attendu** : Aucun conteneur listés

---

### **ÉTAPE 2 : Valider la Configuration** (1 min)

```powershell
# Vérifier que docker-compose.yml est valide
docker-compose config

# Vérifier que .env existe et est valide
Get-Content .env | Select-String "JWT_SECRET_KEY"
```

**Résultat attendu** : Pas d'erreurs, configuration affichée

---

### **ÉTAPE 3 : Builder les Images** (10-15 min) ⏳

C'est l'étape la plus longue, elle va télécharger et construire toutes les images :

```powershell
# Builder TOUTES les images avec rebuild complet
docker-compose build --no-cache

# Cela va construire :
# - api-gateway
# - auth-service
# - user-service
# - category-service
# - content-service
# - messaging-service
# - review-service
# - payment-service
# - verification-ai-service
# - chatbot-service
# - notification-service
# - frontend-react
```

**⏳ ATTENDEZ** : Cela peut prendre 10-15 minutes selon votre connexion Internet

**Résultat attendu** :
```
Successfully tagged platform_api-gateway:latest
Successfully tagged platform_auth-service:latest
...
Successfully built / Successfully tagged [plusieurs images]
```

---

### **ÉTAPE 4 : Démarrer les Bases de Données** (2 min)

Les BD doivent démarrer AVANT les services :

```powershell
# Démarrer SEULEMENT PostgreSQL, MongoDB et Redis
docker-compose up -d postgres mongodb redis

# Vérifier qu'elles démarrent
docker-compose ps postgres mongodb redis

# ATTENDRE 15 secondes qu'elles soient prêtes
Start-Sleep -Seconds 15

# Vérifier que c'est bon (status doit être "healthy")
docker-compose ps postgres mongodb redis
```

**Résultat attendu** :
```
NAME                 STATUS
platform-postgres    Up 15 seconds (healthy)
platform-mongodb     Up 14 seconds (healthy)
platform-redis       Up 15 seconds
```

---

### **ÉTAPE 5 : Démarrer Tous les Services** (3 min)

Maintenant que les BD sont prêtes, lancer tous les microservices :

```powershell
# Lancer TOUS les conteneurs (BD + services + frontend)
docker-compose up -d

# Attendre 30-45 secondes que tout démarre
Write-Host "En attente du démarrage de tous les services..."
Start-Sleep -Seconds 30

# Vérifier le statut de tous les conteneurs
docker-compose ps
```

**Résultat attendu** : Tous les conteneurs avec status "Up"

```
NAME                        STATUS              PORTS
platform-postgres           Up 1 minute         0.0.0.0:5432->5432/tcp
platform-mongodb            Up 1 minute         0.0.0.0:27017->27017/tcp
platform-redis              Up 1 minute         0.0.0.0:6379->6379/tcp
platform-api-gateway        Up 45 seconds       0.0.0.0:8000->8000/tcp
platform-auth-service       Up 44 seconds       0.0.0.0:8001->8001/tcp
platform-user-service       Up 43 seconds       0.0.0.0:8002->8002/tcp
platform-category-service   Up 42 seconds       0.0.0.0:8003->8003/tcp
platform-content-service    Up 41 seconds       0.0.0.0:8004->8004/tcp
platform-messaging-service  Up 40 seconds       0.0.0.0:8005->8005/tcp
platform-review-service     Up 39 seconds       0.0.0.0:8006->8006/tcp
platform-payment-service    Up 38 seconds       0.0.0.0:8007->8007/tcp
platform-verification-ai    Up 37 seconds       0.0.0.0:8008->8008/tcp
platform-chatbot-service    Up 36 seconds       0.0.0.0:8009->8009/tcp
platform-notification-svc   Up 35 seconds       0.0.0.0:8010->8010/tcp
platform-frontend           Up 34 seconds       0.0.0.0:3000->3000/tcp
```

---

### **ÉTAPE 6 : Vérifier que Tout Fonctionne** (2 min) ✅

#### 6a. Tester l'API Gateway

```powershell
# Health check
curl http://localhost:8000/health

# Ou avec PowerShell
Invoke-WebRequest -Uri "http://localhost:8000/" | ConvertTo-Json
```

**Résultat attendu** :
```json
{
  "message": "Platform API Gateway",
  "version": "1.0.0",
  "services": [
    "auth", "user", "category", "content", "messaging", 
    "review", "payment", "verification", "chatbot", "notification"
  ]
}
```

#### 6b. Tester l'Authentification

```powershell
# Créer un utilisateur
$json = @{
    email = "test@example.com"
    password = "SecurePassword123!"
    full_name = "Test User"
    role = "client"
} | ConvertTo-Json

Invoke-WebRequest -Method POST `
  -Uri "http://localhost:8000/api/auth/register" `
  -Headers @{"Content-Type"="application/json"} `
  -Body $json
```

**Résultat attendu** : Code 200, réponse JSON avec l'utilisateur créé

#### 6c. Consulter les Logs

```powershell
# Voir tous les logs
docker-compose logs

# Voir les logs de l'API Gateway
docker-compose logs api-gateway

# Voir les logs en temps réel
docker-compose logs -f

# Voir les 100 dernières lignes
docker-compose logs --tail=100
```

---

### **ÉTAPE 7 : Accéder à l'Application** 🎉

Ouvrez votre navigateur et accédez à :

#### Frontend React
```
http://localhost:3000
```

#### API Gateway
```
http://localhost:8000
```

#### Chaque Service (ports directs)
```
Auth:          http://localhost:8001
User:          http://localhost:8002
Category:      http://localhost:8003
Content:       http://localhost:8004
Messaging:     http://localhost:8005
Review:        http://localhost:8006
Payment:       http://localhost:8007
Verification:  http://localhost:8008
Chatbot:       http://localhost:8009
Notification:  http://localhost:8010
```

---

## 🧪 Tests Recommandés

### Test 1 : Health Check de l'API Gateway
```powershell
curl http://localhost:8000/health
```

### Test 2 : Enregistrement Utilisateur
```powershell
$body = @{
    email = "newuser@test.com"
    password = "MyPassword123!"
    full_name = "New User"
    role = "provider"
} | ConvertTo-Json

Invoke-WebRequest -Method POST `
  -Uri "http://localhost:8000/api/auth/register" `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body
```

### Test 3 : Login
```powershell
$body = @{
    email = "newuser@test.com"
    password = "MyPassword123!"
} | ConvertTo-Json

Invoke-WebRequest -Method POST `
  -Uri "http://localhost:8000/api/auth/login" `
  -Headers @{"Content-Type"="application/json"} `
  -Body $body
```

### Test 4 : Lister les Plans de Paiement
```powershell
curl http://localhost:8000/api/payments/plans
```

---

## 🐳 Commandes Docker Utiles

### Voir les logs
```powershell
docker-compose logs -f                    # Tous les services
docker-compose logs -f api-gateway        # Service spécifique
docker-compose logs --tail=50 auth-service # 50 dernières lignes
```

### Arrêter l'application
```powershell
docker-compose stop                       # Arrêter (containers gardés)
docker-compose down                       # Arrêter et supprimer
docker-compose down -v                    # Arrêter, supprimer et nettoyer
```

### Redémarrer
```powershell
docker-compose restart                    # Redémarrer tous
docker-compose restart api-gateway        # Redémarrer un service
```

### Exécuter une commande dans un conteneur
```powershell
docker-compose exec api-gateway bash      # Shell bash
docker-compose exec auth-service python   # Python shell
```

### Voir les ressources utilisées
```powershell
docker stats                              # CPU, mémoire, réseau
```

---

## ⚠️ Dépannage

### ❌ "Port X already in use"
```powershell
# Trouver le processus
netstat -ano | findstr :8000

# Tuer le processus
taskkill /PID <PID> /F

# Ou tout arrêter
docker-compose down
```

### ❌ "Cannot connect to PostgreSQL"
```powershell
# Vérifier que postgres est sain
docker-compose ps postgres

# Si pas "healthy", attendre plus
Start-Sleep -Seconds 20

# Redémarrer les services
docker-compose restart
```

### ❌ API Gateway en erreur
```powershell
# Voir les logs d'erreur
docker-compose logs api-gateway

# Vérifier la configuration .env
Get-Content .env | Select-String "SERVICE_URL"
```

### ❌ "docker-compose: command not found"
```powershell
# Vérifier l'installation
docker-compose --version

# Ou utiliser le nouveau format
docker compose version

# Mettre à jour Docker Desktop
# Puis relancer
```

---

## 📊 Résumé des Temps

| Étape | Temps | Détails |
|-------|-------|---------|
| 1. Nettoyage | 1 min | Arrêter anciens conteneurs |
| 2. Validation | 1 min | Vérifier config |
| 3. Build | 10-15 min | **La plus longue** |
| 4. BD | 2 min | Démarrer PostgreSQL, MongoDB, Redis |
| 5. Services | 3 min | Démarrer tous les microservices |
| 6. Vérification | 2 min | Tester les endpoints |
| **TOTAL** | **~20-25 min** | Selon votre Internet |

---

## ✨ Une Fois Tout Lancé

- ✅ Frontend accessible à http://localhost:3000
- ✅ API Gateway accessible à http://localhost:8000
- ✅ Tous les microservices en communication
- ✅ Bases de données synchronisées
- ✅ Application prête pour les tests

---

## 📚 Documentation Supplémentaire

- `GUIDE_DOCKER_COMPLET.md` - Guide détaillé Docker
- `CORRECTIONS_APPLIQUEES.md` - Corrections effectuées
- `ERREURS_COURANTES.md` - Erreurs à éviter
- `launch-docker.ps1` - Script automatisé (Windows)
- `launch-docker.sh` - Script automatisé (Linux/Mac)

---

**Date** : 2026-04-07  
**Version** : 1.0.0  
**Status** : ✅ READY TO LAUNCH

