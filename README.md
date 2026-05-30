# 🏆 Platform - Marketplace de Services Professionnels

Plateforme complète de mise en relation entre prestataires et clients, adaptée à plusieurs métiers (plombier, développeur, électricien, designer, etc.).

## 📋 Table des Matières

- [Architecture](#architecture)
- [Microservices](#microservices)
- [Technologies](#technologies)
- [Installation](#installation)
- [Déploiement](#déploiement)
- [Fonctionnalités](#fonctionnalités)

## 🏗️ Architecture

Architecture microservices avec **11 services backend** + **1 frontend React** :

```
┌─────────────────┐
│   React Frontend│
└────────┬────────┘
         │
┌────────▼────────┐
│  API Gateway    │
└────────┬────────┘
         │
    ┌────┴────┬────────────┬──────────┬──────────┬──────────┐
    │         │            │          │          │          │
┌───▼──┐ ┌───▼──┐  ┌──────▼──┐ ┌────▼────┐ ┌──▼──────┐ ┌─▼────────┐
│ Auth │ │ User │  │Category │ │ Content │ │Messaging│ │ Review   │
└──────┘ └──────┘  └─────────┘ └─────────┘ └─────────┘ └──────────┘
    │         │            │          │          │          │
┌───▼──┐ ┌───▼──┐  ┌──────▼──┐ ┌────▼────┐ ┌──▼──────┐
│Payment│ │Verify│  │ Chatbot │ │Notif    │
└───────┘ └──────┘  └─────────┘ └─────────┘
```

## 🔧 Microservices

### Backend (FastAPI)

| Service | Port | Description |
|---------|------|-------------|
| **API Gateway** | 8000 | Point d'entrée unique |
| **Auth Service** | 8001 | Authentification JWT, rôles |
| **User Service** | 8002 | Profils utilisateurs |
| **Category Service** | 8003 | Métiers et compétences |
| **Content Service** | 8004 | Publications, likes, commentaires |
| **Messaging Service** | 8005 | Chat temps réel (WebSocket) |
| **Review Service** | 8006 | Notations et avis |
| **Payment Service** | 8007 | Forfaits et paiements |
| **Verification AI** | 8008 | IA validation documents |
| **Chatbot AI** | 8009 | Assistant virtuel |
| **Notification** | 8010 | Notifications temps réel |

### Frontend (React)

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Page d'accueil |
| Login | `/login` | Connexion |
| Register | `/register` | Inscription |
| Search | `/search` | Recherche prestataires |
| Provider Profile | `/providers/:id` | Profil prestataire |
| Client Dashboard | `/client/dashboard` | Tableau de bord client |
| Provider Dashboard | `/provider/dashboard` | Tableau de bord prestataire |
| Messages | `/messages` | Messagerie |
| Publications | `/publications` | Gestion publications |
| Settings | `/settings` | Paramètres |

## 💻 Technologies

### Backend
- **FastAPI** - Framework Python moderne
- **Uvicorn** - Serveur ASGI
- **PyJWT** - Authentification JWT
- **WebSockets** - Communication temps réel
- **SQLAlchemy** - ORM pour PostgreSQL
- **PyMongo/Motor** - Driver MongoDB
- **Redis** - Cache et notifications
- **Docker** - Conteneurisation

### Frontend
- **React 18** - Bibliothèque UI
- **React Router v6** - Navigation
- **Material-UI** - Composants UI
- **Axios** - Requêtes HTTP

### Bases de Données
- **PostgreSQL 15** - Données structurées (Auth, Users, Categories, Reviews, Payments)
- **MongoDB 7** - Documents flexibles (Content, Messaging, Verification)
- **Redis 7** - Cache et temps réel (Chatbot, Notifications)

### Infrastructure
- **Docker Compose** - Orchestration
- **GitLab CI/CD** - Intégration continue

## 🚀 Installation

### Prérequis

- Python 3.11+
- Node.js 18+
- Docker & Docker Compose
- pip (inclus avec Python)
- npm (inclus avec Node.js)

### Étape 1 : Créer l'environnement virtuel (Recommandé)

**Windows (PowerShell) :**
```powershell
cd "D:\Projet New version"
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Linux/Mac :**
```bash
cd "D:\Projet New version"
python3 -m venv venv
source venv/bin/activate
```

📖 **Guide complet :** [VENV_GUIDE.md](VENV_GUIDE.md)

### Étape 2 : Installer les dépendances

**Méthode Rapide (Recommandée) :**

**Windows (PowerShell) :**
```powershell
.\install.ps1
```

**Linux/Mac :**
```bash
chmod +x install.sh
./install.sh
```

**Méthode Manuelle :**
```bash
# Installer toutes les dépendances
pip install -r requirements.txt
cd frontend-react && npm install && cd ..
```

📖 **Guide complet :** [INSTALL.md](INSTALL.md)

### Étape 3 : Lancer la plateforme

```bash
# Lancer les bases de données
docker-compose up -d postgres mongodb redis

# Lancer tous les services
docker-compose up -d

# Accéder à la plateforme
# Frontend: http://localhost:3000
# API Gateway: http://localhost:8000
```

### Développement local

#### Backend

```bash
# Lancer un service individuellement
cd auth-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

#### Frontend

```bash
cd frontend-react
npm install
npm start
```

## 📦 Déploiement

### Docker Compose (Production)

```bash
# Build et lancement
docker-compose -f docker-compose.yml up -d --build

# Vérifier les logs
docker-compose logs -f

# Arrêter
docker-compose down
```

### Variables d'environnement

Modifiez `docker-compose.yml` pour configurer :

- `JWT_SECRET_KEY` - Clé secrète JWT
- `DATABASE_URL` - URLs des bases de données
- `API_URLs` - URLs des services

## ✨ Fonctionnalités

### Pour les Clients

- ✅ Recherche avancée de prestataires
- ✅ Filtres par métier, ville, note, prix
- ✅ Consultation des profils et portfolios
- ✅ Messagerie instantanée
- ✅ Système de notation et avis
- ✅ Gestion des favoris

### Pour les Prestataires

- ✅ Création de profil professionnel
- ✅ Publication de réalisations (photos, vidéos)
- ✅ Tableau de bord statistique
- ✅ Gestion des demandes clients
- ✅ Forfaits de visibilité (Standard, Basic, Medium, Premium)
- ✅ Documents vérifiés par IA

### Pour les Administrateurs

- ✅ Gestion des utilisateurs
- ✅ Validation des comptes
- ✅ Gestion des catégories métiers
- ✅ Statistiques de la plateforme
- ✅ Gestion des paiements

### IA & Automation

- ✅ **Vérification IA des documents** (OCR + TensorFlow)
  - Diplômes
  - Certificats
  - Cartes d'identité
  - Cartes professionnelles

- ✅ **Chatbot intelligent**
  - Guide les utilisateurs
  - Répond aux questions fréquentes
  - Suggestions contextuelles

## 🔐 Sécurité

- Authentification JWT
- Hachage des mots de passe (SHA-256)
- CORS configuré
- Rate limiting via API Gateway
- Validation des documents par IA

## 📊 Base de Données

Chaque microservice a sa propre base de données :

- **PostgreSQL** - Auth, Users, Categories, Reviews, Payments
  - Tables : users, sessions, provider_profiles, client_profiles, documents, categories, subcategories, skills, reviews, provider_ratings, plans, subscriptions, payments, transactions
  
- **MongoDB** - Content, Messages, Verification
  - Collections : posts, post_images, post_videos, likes, comments, conversations, messages, attachments, documents, verifications
  
- **Redis** - Notifications, Chatbot
  - Structures : files d'attente, cache conversation, compteurs

📖 **Documentation complète :** [DATABASE.md](DATABASE.md)

## 🎯 Roadmap

- [ ] Intégration bases de données réelles
- [ ] Tests unitaires et d'intégration
- [ ] CI/CD GitLab
- [ ] Monitoring (Prometheus, Grafana)
- [ ] Kubernetes pour l'orchestration
- [ ] Payment gateway (Stripe, PayPal)
- [ ] Géolocalisation (Google Maps API)
- [ ] Emails transactionnels (SendGrid)

## 📝 Licence

MIT License

## 👥 Équipe

Développé avec ❤️ pour une plateforme professionnelle de mise en relation.

---

**Support:** support@platform.com  
**Version:** 1.0.0
