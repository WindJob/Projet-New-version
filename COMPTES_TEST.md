# Comptes de test — ProLink Enterprise

> URL de connexion : **http://localhost:3000/login**
> API Gateway : **http://localhost:8000**

---

## Administrateur

| Champ    | Valeur                  |
|----------|-------------------------|
| Email    | admin@prolink.ci        |
| Mot de passe | Admin2026!          |
| Rôle     | admin                   |
| Nom      | Admin ProLink           |
| Accès    | http://localhost:3000/admin/dashboard |

---

## Clients

### Client 1
| Champ    | Valeur                  |
|----------|-------------------------|
| Email    | client1@prolink.ci      |
| Mot de passe | Client2026!         |
| Rôle     | client                  |
| Nom      | Kofi Asante             |
| Accès    | http://localhost:3000/client/dashboard |

### Client 2
| Champ    | Valeur                  |
|----------|-------------------------|
| Email    | client2@prolink.ci      |
| Mot de passe | Client2026!         |
| Rôle     | client                  |
| Nom      | Awa Diallo              |
| Accès    | http://localhost:3000/client/dashboard |

---

## Prestataires (Providers)

### Prestataire 1
| Champ    | Valeur                                        |
|----------|-----------------------------------------------|
| Email    | provider1@prolink.ci                          |
| Mot de passe | Provider2026!                             |
| Rôle     | provider                                      |
| Nom      | Ibrahim Coulibaly                             |
| Spécialité | Développeur Full-Stack Senior               |
| Tarif    | 25 000 FCFA / heure                           |
| Ville    | Abidjan, Côte d'Ivoire                        |
| Accès    | http://localhost:3000/provider/dashboard      |

### Prestataire 2
| Champ    | Valeur                                        |
|----------|-----------------------------------------------|
| Email    | provider2@prolink.ci                          |
| Mot de passe | Provider2026!                             |
| Rôle     | provider                                      |
| Nom      | Fatima Ouedraogo                              |
| Spécialité | Designer UX/UI & Consultante Digitale       |
| Tarif    | 18 000 FCFA / heure                           |
| Ville    | Ouagadougou, Burkina Faso                     |
| Accès    | http://localhost:3000/provider/dashboard      |

---

## Pages disponibles par rôle

### Admin (`/admin/*`)
| Page | URL |
|------|-----|
| Tableau de bord | http://localhost:3000/admin/dashboard |
| Utilisateurs | http://localhost:3000/admin/users |
| Validation IA | http://localhost:3000/admin/validation |
| Catégories | http://localhost:3000/admin/categories |
| Forfaits & Promos | http://localhost:3000/admin/plans |
| Campagnes | http://localhost:3000/admin/campaigns |
| Signalements | http://localhost:3000/admin/reports |
| Logs Sécurité | http://localhost:3000/admin/logs |

### Client (`/client/*`)
| Page | URL |
|------|-----|
| Tableau de bord | http://localhost:3000/client/dashboard |
| Mes Missions | http://localhost:3000/client/missions |
| Publier un projet | http://localhost:3000/client/publish |
| Paiements | http://localhost:3000/client/payments |
| Paramètres | http://localhost:3000/client/settings |

### Prestataire (`/provider/*`)
| Page | URL |
|------|-----|
| Tableau de bord | http://localhost:3000/provider/dashboard |
| Marché des missions | http://localhost:3000/provider/marketplace |
| Mes Propositions | http://localhost:3000/provider/proposals |
| Portfolio | http://localhost:3000/provider/portfolio |
| Visibilité | http://localhost:3000/provider/visibility |
| Vérification IA | http://localhost:3000/provider/verification |
| Forfaits | http://localhost:3000/provider/plans |
| Paramètres | http://localhost:3000/provider/settings |

### Pages publiques
| Page | URL |
|------|-----|
| Accueil | http://localhost:3000/ |
| Recherche prestataires | http://localhost:3000/search |
| Connexion | http://localhost:3000/login |
| Inscription | http://localhost:3000/register |
| Messages | http://localhost:3000/messages |
| Assistant IA | http://localhost:3000/chatbot |
| Mode Urgence | http://localhost:3000/emergency |

---

## API Docs (Swagger)

| Service | URL |
|---------|-----|
| API Gateway | http://localhost:8000/docs |
| Auth | http://localhost:8001/docs |
| Users | http://localhost:8002/docs |
| Categories | http://localhost:8003/docs |
| Content | http://localhost:8004/docs |
| Messaging | http://localhost:8005/docs |
| Reviews | http://localhost:8006/docs |
| Payments | http://localhost:8007/docs |
| Verification AI | http://localhost:8008/docs |
| Chatbot | http://localhost:8009/docs |
| Notifications | http://localhost:8010/docs |
| Missions | http://localhost:8011/docs |
