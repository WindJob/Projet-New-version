# 🚀 Guide de Démarrage Rapide - Plateforme de Services

## ✅ Prérequis

- Docker Desktop installé et fonctionnel
- PowerShell (Windows) ou Terminal (Linux/Mac)
- Au moins 4GB de RAM disponible

## 🎯 Démarrage en 5 étapes

### Étape 1 : Nettoyer l'environnement (si nécessaire)
```powershell
# Arrêter et supprimer tous les conteneurs existants
docker-compose down -v
```

### Étape 2 : Vérifier la configuration
Assurez-vous que le fichier `.env` existe à la racine :
```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=platform_db
MONGO_INITDB_ROOT_USERNAME=mongo
MONGO_INITDB_ROOT_PASSWORD=mongo
JWT_SECRET_KEY=your-super-secret-key-change-in-production
```

### Étape 3 : Lancer l'application
```powershell
# Construction et démarrage de tous les services
docker-compose up --build
```

**Note :** La première construction peut prendre 5-10 minutes.

### Étape 4 : Vérifier que tout fonctionne
Ouvrez un nouveau terminal et vérifiez la santé des services :
```powershell
# Vérifier les logs
docker-compose logs -f auth-service
docker-compose logs -f api-gateway
```

### Étape 5 : Accéder à l'application
- **Frontend :** http://localhost:3000
- **API Gateway :** http://localhost:8000
- **Health Check :** http://localhost:8000/health

## 🧪 Tester l'application

### 1. Créer un compte Admin
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@platform.com",
    "password": "admin123",
    "full_name": "Administrateur",
    "role": "admin"
  }'
```

### 2. Se connecter
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@platform.com",
    "password": "admin123"
  }'
```

### 3. Accéder au Dashboard Admin
- Ouvrez http://localhost:3000/admin/dashboard
- Connectez-vous avec les identifiants admin
- Gérez les catégories et métiers

## 🔧 Résolution de problèmes

### Problème : Le conteneur auth-service s'arrête
**Solution :**
```powershell
# Vérifier les logs
docker-compose logs auth-service

# Redémarrer le service
docker-compose restart auth-service

# Reconstruire sans cache
docker-compose build --no-cache auth-service
```

### Problème : Le frontend ne se connecte pas à l'API
**Solution :**
1. Vérifiez que l'API Gateway est accessible : http://localhost:8000/health
2. Redémarrez le frontend : `docker-compose restart frontend`
3. Videz le cache du navigateur

### Problème : Erreur de connexion à la base de données
**Solution :**
```powershell
# Attendre que PostgreSQL soit prêt
docker-compose logs postgres

# Redémarrer tous les services dépendants
docker-compose restart auth-service user-service category-service
```

## 📊 Architecture des services

```
┌─────────────┐
│   Frontend  │ Port 3000
│   (React)   │
└──────┬──────┘
       │
┌──────▼──────┐
│ API Gateway │ Port 8000
└──────┬──────┘
       │
┌──────┴──────────────────────────────┐
│                                     │
┌─▼─────┐  ┌─▼─────┐  ┌─▼─────┐
│ Auth  │  │ User  │  │Category│
│ :8001 │  │ :8002 │  │ :8003  │
└───────┘  └───────┘  └───────┘
```

## 🎨 Nouvelles fonctionnalités

### ✅ Gestion intelligente des métiers
- **Métiers avec attestation requise** : Plombier, Électricien, Maçon, Auxiliaire de vie
- **Métiers sans attestation** : Femme de ménage, Développeur Web, Coiffeur

### ✅ Vérification IA des documents
- CNI (Carte Nationale d'Identité) : **Toujours requise**
- Attestation de compétence : **Requise selon le métier**
- Vérification automatique par IA

### ✅ Dashboard Admin professionnel
- Gestion des catégories
- Gestion des métiers
- Configuration des exigences de documents
- Statistiques en temps réel

## 📝 Commandes utiles

```powershell
# Voir tous les conteneurs
docker-compose ps

# Arrêter l'application
docker-compose down

# Redémarrer l'application
docker-compose up -d

# Voir les logs en temps réel
docker-compose logs -f

# Reconstruire un service spécifique
docker-compose build auth-service
docker-compose up -d auth-service

# Nettoyer complètement
docker-compose down -v --rmi all
```

## 🎯 Prochaines étapes

1. Personnaliser les couleurs et le design via Figma
2. Ajouter plus de métiers selon vos besoins
3. Configurer les vrais services d'IA pour la vérification
4. Déployer en production avec des variables d'environnement sécurisées

## 📞 Support

En cas de problème, consultez les logs :
```powershell
docker-compose logs [nom-du-service]
```

---

**Profitez de votre plateforme de services ! 🎉**
