# MENWORK — Frontend Next.js

Frontend Next.js 14 (App Router) de la plateforme MENWORK. Reproduction fidèle du frontend React original, migré vers Next.js avec les mêmes fonctionnalités, le même design system et la même connexion au backend.

## Prérequis

- Node.js 18+
- Le backend MENWORK doit être en cours d'exécution (ports 8000–8019)

## Installation

```bash
cd frontend-nextjs
npm install
```

## Configuration

Copier le fichier d'environnement :

```bash
copy .env.example .env.local
```

Éditer `.env.local` si nécessaire :

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=   # Optionnel - pour la connexion Google
```

## Démarrage

```bash
npm run dev
```

L'application sera accessible sur **http://localhost:3000**

## Build production

```bash
npm run build
npm start
```

## Structure du projet

```
frontend-nextjs/
├── app/                    # App Router Next.js 14
│   ├── layout.jsx          # Layout racine (Redux + fonts)
│   ├── page.jsx            # Page d'accueil (/)
│   ├── login/              # Connexion
│   ├── register/           # Inscription (multi-étapes)
│   ├── forgot-password/    # Mot de passe oublié
│   ├── search/             # Recherche de prestataires
│   ├── provider/[id]/      # Profil public prestataire
│   ├── messages/           # Messagerie
│   ├── chatbot/            # Assistant IA
│   ├── emergency/          # Mode urgence SOS
│   ├── (client)/           # Pages tableau de bord client (protégées)
│   │   └── client/
│   │       ├── dashboard/
│   │       ├── missions/
│   │       ├── publish/
│   │       ├── payments/
│   │       ├── notifications/
│   │       └── settings/
│   ├── (provider-dash)/    # Pages tableau de bord prestataire (protégées)
│   │   └── provider/
│   │       ├── dashboard/
│   │       ├── marketplace/
│   │       ├── proposals/
│   │       ├── portfolio/
│   │       ├── visibility/
│   │       ├── verification/
│   │       ├── plans/
│   │       ├── notifications/
│   │       └── settings/
│   └── (admin)/            # Pages admin (protégées)
│       └── admin/
│           ├── dashboard/
│           ├── users/
│           ├── validation/
│           ├── categories/
│           ├── plans/
│           ├── campaigns/
│           ├── payments/
│           ├── payment-config/
│           ├── reports/
│           └── logs/
├── components/             # Composants partagés
│   ├── Navbar.jsx
│   ├── Sidebar.jsx
│   ├── Footer.jsx
│   ├── MENWorkLogo.jsx
│   ├── AuthSync.jsx
│   └── ErrorBoundary.jsx
├── store/                  # Redux Toolkit
│   ├── store.js
│   └── slices/
│       ├── authSlice.js
│       ├── userSlice.js
│       └── providerSlice.js
├── services/
│   └── api.js              # Axios + intercepteurs JWT
├── hooks/
│   └── index.js            # Hooks personnalisés
└── tailwind.config.js      # Design system identique au projet React
```

## Routes

| URL | Description | Protection |
|-----|-------------|------------|
| `/` | Page d'accueil | Public |
| `/login` | Connexion | Public |
| `/register` | Inscription | Public |
| `/search` | Recherche prestataires | Public |
| `/provider/:id` | Profil prestataire | Public |
| `/messages` | Messagerie | Authentifié |
| `/chatbot` | Assistant IA | Public |
| `/emergency` | SOS Urgence | Public |
| `/client/*` | Espace client | Client uniquement |
| `/provider/*` | Espace prestataire | Prestataire uniquement |
| `/admin/*` | Administration | Admin uniquement |

## Différences avec le frontend React

| React (CRA) | Next.js |
|-------------|---------|
| `react-router-dom` | Next.js App Router |
| `useNavigate` | `useRouter` de `next/navigation` |
| `useLocation` | `usePathname` de `next/navigation` |
| `<Link to="...">` | `<Link href="...">` de `next/link` |
| `process.env.REACT_APP_*` | `process.env.NEXT_PUBLIC_*` |
| `React.lazy` + `Suspense` | Natif dans App Router |

## Comptes de test

Voir `COMPTES_TEST.md` à la racine du projet.
