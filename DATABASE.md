# 🗄️ Configuration des Bases de Données

## 📋 Vue d'ensemble

La plateforme utilise **3 types de bases de données** pour répondre aux différents besoins :

### 1. PostgreSQL - Données structurées
**Services concernés :**
- Auth Service (utilisateurs, sessions, rôles)
- User Service (profils prestataires/clients, documents)
- Category Service (catégories, sous-catégories, compétences)
- Review Service (avis, notations)
- Payment Service (forfaits, subscriptions, paiements)

**Connexion :**
```
Host: localhost
Port: 5432
User: postgres
Password: postgres
Database: platform_db
```

### 2. MongoDB - Documents flexibles
**Services concernés :**
- Content Service (publications, images, vidéos, likes, commentaires)
- Messaging Service (conversations, messages)
- Verification AI Service (documents uploadés, résultats OCR)

**Connexion :**
```
Host: localhost
Port: 27017
User: mongo
Password: mongo
```

### 3. Redis - Cache et temps réel
**Services concernés :**
- Chatbot AI Service (cache des conversations)
- Notification Service (files d'attente de notifications)

**Connexion :**
```
Host: localhost
Port: 6379
```

## 🚀 Démarrage avec Docker

Toutes les bases de données sont configurées dans `docker-compose.yml`.

### Lancer les bases de données

```bash
docker-compose up -d postgres mongodb redis
```

### Vérifier l'état

```bash
docker-compose ps
```

Vous devriez voir :
- `platform-postgres` - healthy
- `platform-mongodb` - healthy
- `platform-redis` - healthy

## 🔍 Accéder aux bases de données

### PostgreSQL

```bash
# Se connecter à la base
docker exec -it platform-postgres psql -U postgres -d platform_db

# Voir les tables
\dt

# Quitter
\q
```

**Outils GUI recommandés :**
- pgAdmin
- DBeaver
- DataGrip

### MongoDB

```bash
# Se connecter au shell MongoDB
docker exec -it platform-mongodb mongosh -u mongo -p mongo

# Voir les bases de données
show dbs

# Utiliser une base
use platform_content

# Voir les collections
show collections

# Quitter
exit
```

**Outils GUI recommandés :**
- MongoDB Compass
- Studio 3T
- Robo 3T

### Redis

```bash
# Se connecter au CLI Redis
docker exec -it platform-redis redis-cli

# Tester la connexion
PING

# Voir toutes les clés
KEYS *

# Quitter
exit
```

**Outils GUI recommandés :**
- Redis Desktop Manager
- Another Redis Desktop Manager

## 📊 Schéma de la Base de Données

### PostgreSQL - Tables principales

#### Auth Service
- `users` - Utilisateurs (email, password_hash, role, etc.)
- `sessions` - Sessions JWT (token_hash, expires_at, is_revoked)
- `roles` - Rôles et permissions

#### User Service
- `provider_profiles` - Profils prestataires
- `client_profiles` - Profils clients
- `documents` - Documents uploadés pour vérification

#### Category Service
- `categories` - Catégories principales (Bâtiment, Informatique, Design)
- `subcategories` - Sous-catégories/métiers (Plombier, Électricien, etc.)
- `skills` - Compétences spécifiques

#### Review Service
- `reviews` - Avis clients (rating, comment, service_type)
- `provider_ratings` - Notes moyennes des prestataires (cache)

#### Payment Service
- `plans` - Forfaits (Standard, Basic, Medium, Premium)
- `subscriptions` - Abonnements utilisateurs
- `payments` - Paiements
- `transactions` - Transactions (log d'audit)

### MongoDB - Collections

#### Content Service
- `posts` - Publications des prestataires
- `post_images` - Images associées aux posts
- `post_videos` - Vidéos associées aux posts
- `likes` - Likes sur les publications
- `comments` - Commentaires

#### Messaging Service
- `conversations` - Conversations entre utilisateurs
- `messages` - Messages échangés
- `attachments` - Pièces jointes

#### Verification AI Service
- `documents` - Documents uploadés
- `verifications` - Résultats des vérifications IA

### Redis - Structures de données

#### Chatbot AI Service
- `chatbot:conversation:{user_id}` - Historique des conversations
- `chatbot:cache:{intent}` - Cache des réponses

#### Notification Service
- `notifications:{user_id}` - File d'attente des notifications
- `notifications:unread:{user_id}` - Compteur de notifications non lues

## 🔧 Scripts SQL d'initialisation

Pour créer manuellement les tables PostgreSQL :

```sql
-- Créer les tables (exécuté automatiquement par SQLAlchemy)
-- Les modèles sont dans chaque dossier service (models.py)
```

## 📈 Index et Optimisations

### PostgreSQL
Les index sont créés automatiquement par SQLAlchemy sur :
- Clés primaires (`id`)
- Champs de recherche (`email`, `user_id`, `provider_id`, `city`)
- Champs de tri (`created_at`)

### MongoDB
Les index sont créés dans `database.py` :
- Index simples sur les champs de filtrage
- Index composés pour les requêtes multi-critères
- Index uniques pour éviter les doublons

### Redis
- Pas d'index nécessaire (structure clé-valeur)
- TTL automatique pour les données temporaires

## 💾 Sauvegarde et Restauration

### PostgreSQL

```bash
# Sauvegarder
docker exec platform-postgres pg_dump -U postgres platform_db > backup.sql

# Restaurer
docker exec -i platform-postgres psql -U postgres -d platform_db < backup.sql
```

### MongoDB

```bash
# Sauvegarder
docker exec platform-mongodb mongodump --authenticationDatabase admin -u mongo -p mongo --out /backup

# Restaurer
docker exec platform-mongodb mongorestore --authenticationDatabase admin -u mongo -p mongo /backup
```

### Redis

```bash
# Sauvegarder (RDB snapshot)
docker exec platform-redis redis-cli SAVE

# Copier le fichier
docker cp platform-redis:/data/dump.rdb ./dump.rdb
```

## 🔐 Sécurité (Production)

### Avant de mettre en production :

1. **Changer les mots de passe par défaut**
   ```yaml
   environment:
     POSTGRES_PASSWORD: <mot-de-passe-fort>
     MONGO_INITDB_ROOT_PASSWORD: <mot-de-passe-fort>
   ```

2. **Restreindre l'accès réseau**
   - Ne pas exposer les ports des bases de données publiquement
   - Utiliser des réseaux Docker internes

3. **Activer SSL/TLS**
   - PostgreSQL : configurer `sslmode=require`
   - MongoDB : actifier TLS dans la configuration
   - Redis : utiliser `redis-server --tls-port 6380`

4. **Backup automatique**
   - Configurer des jobs cron pour les sauvegardes
   - Stocker les backups hors site

## 🐛 Dépannage

### PostgreSQL ne démarre pas
```bash
# Voir les logs
docker-compose logs postgres

# Redémarrer
docker-compose restart postgres
```

### MongoDB plante
```bash
# Réparer la base
docker exec platform-mongodb mongod --repair

# Vérifier l'espace disque
docker exec platform-mongodb df -h
```

### Redis perd des données
```bash
# Vérifier la persistance
docker exec platform-redis redis-cli CONFIG GET save

# Augmenter la mémoire si nécessaire
```

---

**Bases de données prêtes pour la production !** 🎉
