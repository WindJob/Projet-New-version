# ProLink Enterprise — Démarrage Local

## Option 1 : Frontend seul (développement rapide)

```powershell
cd frontend-react
npm install --legacy-peer-deps
npm start
```
→ **http://localhost:3000**

## Option 2 : Stack complète via Docker

### Prérequis
- Docker Desktop installé et démarré
- Ports libres : 3000, 8000–8010, 5432, 27017, 6379

### Lancement

```powershell
# Depuis la racine du projet
docker-compose up -d --build
```

### URLs
| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:3000 |
| **API Gateway** | http://localhost:8000 |
| **API Docs** | http://localhost:8000/docs |
| **Auth Service** | http://localhost:8001/docs |

### Arrêt
```powershell
docker-compose down
```

### Logs
```powershell
docker-compose logs -f frontend
docker-compose logs -f api-gateway
```

## Variables d'environnement

Copiez `.env.example` en `.env` et adaptez les valeurs :
```
JWT_SECRET_KEY=votre-cle-secrete-a-changer
ANTHROPIC_API_KEY=votre-cle-api  # pour le chatbot IA
```

## Architecture des pages

| Page | URL | Accès |
|------|-----|-------|
| Landing | `/` | Public |
| Recherche | `/search` | Public |
| Profil prestataire | `/provider/:id` | Public |
| Connexion | `/login` | Public |
| Inscription | `/register` | Public |
| Dashboard client | `/client/dashboard` | Auth required |
| Dashboard prestataire | `/provider/dashboard` | Auth required |
| Dashboard admin | `/admin/dashboard` | Admin only |
| Messagerie | `/messages` | Auth required |
