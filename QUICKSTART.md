# ⚡ Démarrage Rapide

## 📦 Installation (Première fois seulement)

### Windows (PowerShell)

```powershell
cd "D:\Projet New version"
.\install.ps1
```

### Linux/Mac

```bash
cd "D:\Projet New version"
chmod +x install.sh
./install.sh
```

📖 **Guide détaillé :** [INSTALL.md](INSTALL.md)

## 🚀 Lancer la plateforme en 3 commandes

### Windows (PowerShell)

```powershell
cd "D:\Projet New version"
docker-compose up --build
```

### Linux/Mac

```bash
cd "D:\Projet New version"
docker-compose up --build
```

## 📍 Accéder aux services

Une fois démarrée, la plateforme est accessible à:

| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:3000 |
| **API Gateway** | http://localhost:8000 |
| **Auth Service** | http://localhost:8001/docs |
| **User Service** | http://localhost:8002/docs |
| **Category Service** | http://localhost:8003/docs |
| **Content Service** | http://localhost:8004/docs |
| **Messaging Service** | http://localhost:8005/docs |
| **Review Service** | http://localhost:8006/docs |
| **Payment Service** | http://localhost:8007/docs |
| **Verification AI** | http://localhost:8008/docs |
| **Chatbot AI** | http://localhost:8009/docs |
| **Notification** | http://localhost:8010/docs |

## 🔍 Vérifier que tout fonctionne

```bash
# Health check global
curl http://localhost:8000/health

# Ou via le navigateur
http://localhost:8000/health
```

Vous devriez voir:
```json
{
  "status": "healthy",
  "services": {
    "auth": true,
    "user": true,
    ...
  }
}
```

## 🛑 Arrêter la plateforme

```bash
# Dans un autre terminal
docker-compose down
```

## 📚 Documentation complète

- **README.md** - Vue d'ensemble
- **DEPLOYMENT.md** - Guide de déploiement détaillé
- **API_TESTING.md** - Tester les APIs
- **PROJECT_STRUCTURE.md** - Structure du projet

## 🆘 Problèmes ?

### Port déjà utilisé
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

### Voir les logs
```bash
docker-compose logs -f
```

### Reconstruire sans cache
```bash
docker-compose build --no-cache
docker-compose up -d
```

---

**Prêt en 2 minutes chrono !** ⏱️🚀
