# 🚀 Instructions - Comment Exécuter le Rebuild Docker

## ⚡ Méthode 1 : Script Batch Windows (PLUS SIMPLE)

### Étape 1 : Double-cliquer sur le fichier
```
rebuild-docker.bat
```

### Étape 2 : Choisir le mode
```
Mode selectionne: quick

Modes disponibles:
1. quick  → Frontend seulement (10-15 min)
2. full   → Complet (30-45 min) - RECOMMANDÉ
3. clean  → Nettoyage total + rebuild (45-60 min)
```

### Étape 3 : Attendre la fin
Le script gère tout automatiquement et affiche les résultats.

---

## 🎯 Méthode 2 : PowerShell (Avancé)

### Étape 1 : Ouvrir PowerShell
```
Windows + R → powershell → Enter
```

### Étape 2 : Naviguer au dossier du projet
```powershell
cd "E:\Projet New version"
```

### Étape 3 : Exécuter le script
```powershell
# Mode QUICK (plus rapide)
.\rebuild-docker.ps1 -Mode quick

# Mode FULL (recommandé)
.\rebuild-docker.ps1 -Mode full

# Mode CLEAN (nettoyage complet)
.\rebuild-docker.ps1 -Mode clean

# Avec verbose (plus de détails)
.\rebuild-docker.ps1 -Mode full -Verbose
```

**Note** : Si vous avez une erreur "not recognized", exécutez d'abord :
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## 🖥️ Méthode 3 : Commandes Manuelles

Si vous préférez exécuter les commandes manuellement :

### Mode QUICK
```bash
docker-compose build --no-cache frontend
docker-compose restart frontend
docker-compose ps
```

### Mode FULL (RECOMMANDÉ)
```bash
# Arrêter
docker-compose down

# Rebuilder
docker-compose build --no-cache

# Lancer les BDs
docker-compose up -d postgres mongodb redis
timeout /t 15

# Lancer tous les services
docker-compose up -d
timeout /t 45

# Vérifier
docker-compose ps
curl http://localhost:8000/health
```

### Mode CLEAN
```bash
docker-compose down --rmi all
docker system prune -f
docker-compose build --no-cache
docker-compose up -d postgres mongodb redis
timeout /t 15
docker-compose up -d
timeout /t 45
docker-compose ps
```

---

## ✅ Après le Rebuild

### Vérifier que Tout Fonctionne
1. **Frontend** : http://localhost:3000
2. **API Gateway** : http://localhost:8000/health
3. **Logs** : `docker-compose logs --tail=20`
4. **Status** : `docker-compose ps`

### Ce Que Vous Devriez Voir
```
✅ Frontend - Page d'accueil magnifique avec animations
✅ API Gateway - Health endpoint répond "healthy"
✅ Tous les services - Status "Up"
✅ BDs - Status "(healthy)"
```

---

## 📊 Temps Estimé

| Mode | Temps | Cas d'usage |
|------|-------|-----------|
| **quick** | 10-15 min | Petites modifications frontend |
| **full** | 30-45 min | Changements importants (RECOMMANDÉ) |
| **clean** | 45-60 min | Nettoyage complet / problèmes |

---

## 🆘 Dépannage Rapide

### Problème : "Port already in use"
```bash
docker-compose down
docker system prune -f
```

### Problème : Build ne termine pas
C'est normal, attendez. La première fois prend 30-45 minutes.

### Problème : Frontend n'apparait pas
```bash
# Forcer le rebuild du frontend
docker-compose build --no-cache frontend
docker-compose restart frontend

# Attendre 30 secondes et vider le cache du navigateur (Ctrl+Shift+Suppr)
```

### Problème : BDs ne se connectent pas
```bash
# Vérifier que les BDs sont prêtes
docker-compose ps

# Si pas prêtes, attendre plus
timeout /t 30
docker-compose ps
```

---

## 💡 Conseils

✅ **Première fois** : Utilisez le **mode FULL** pour une build complète
✅ **Modifications minimes** : Utilisez le **mode QUICK** (plus rapide)
✅ **Problèmes** : Utilisez le **mode CLEAN** (nettoyage complet)
✅ **Double-cliquer** le .bat c'est **le plus facile** pour Windows

---

## 📝 Résumé

### Le Plus Facile (Windows)
1. Double-cliquer `rebuild-docker.bat`
2. Choisir le mode (recommandé : full)
3. Attendre la fin
4. Ouvrir http://localhost:3000

### Le Plus Rapide (Quick)
```bash
docker-compose build --no-cache frontend
docker-compose restart frontend
```

### Le Plus Sûr (Full)
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d postgres mongodb redis
timeout /t 15
docker-compose up -d
```

---

## 🎊 Vous Êtes Prêt!

Choisissez votre méthode et lancez le rebuild. Votre application redesignée sera bientôt en ligne! 🚀

---

**Date**: 2026-04-17  
**Version**: 1.0.0 Professional  
**Statut**: ✅ Ready to Deploy

