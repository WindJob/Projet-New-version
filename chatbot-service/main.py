"""
Chatbot AI Service - Assistant IA ProLink Enterprise
Utilise Claude (Anthropic) avec historique de conversation persisté dans Redis.
Fallback intelligent avec scoring multi-mots si la clé API est absente.
Fallback en mémoire si Redis est indisponible.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
import os, re, unicodedata, random, pathlib, json, asyncio
from contextlib import asynccontextmanager
from datetime import datetime
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

import sys
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("chatbot-service")

# ── Redis (historique conversations) ─────────────────────────────────────────
import redis.asyncio as aioredis

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
_redis: Optional[aioredis.Redis] = None
_mem_history: Dict[str, List[dict]] = {}  # fallback mémoire quand Redis est absent

CONV_TTL = 7 * 24 * 3600  # 7 jours


async def _get_redis() -> Optional[aioredis.Redis]:
    global _redis
    if _redis is not None:
        return _redis
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=5, socket_timeout=5)
        await r.ping()
        _redis = r
        return _redis
    except Exception:
        return None


async def _load_history(conv_id: str) -> List[dict]:
    r = await _get_redis()
    if r:
        try:
            raw = await r.get(f"chatbot:conversation:{conv_id}")
            return json.loads(raw) if raw else []
        except Exception:
            pass
    return list(_mem_history.get(conv_id, []))


async def _save_messages(conv_id: str, new_msgs: List[dict]):
    history = await _load_history(conv_id)
    history.extend(new_msgs)
    history = history[-MAX_HISTORY:]
    r = await _get_redis()
    if r:
        try:
            await r.set(f"chatbot:conversation:{conv_id}", json.dumps(history), ex=CONV_TTL)
            return
        except Exception:
            pass
    _mem_history[conv_id] = history


async def _clear_history(conv_id: str):
    r = await _get_redis()
    if r:
        try:
            await r.delete(f"chatbot:conversation:{conv_id}")
        except Exception:
            pass
    _mem_history.pop(conv_id, None)


# ── Anthropic client ──────────────────────────────────────────────────────────
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()

_anthropic_client = None
if ANTHROPIC_API_KEY:
    try:
        import anthropic as _sdk
        _anthropic_client = _sdk.Anthropic(api_key=ANTHROPIC_API_KEY)
    except ImportError:
        pass

MAX_HISTORY = 30

# ── Prompt système complet ────────────────────────────────────────────────────
SYSTEM_PROMPT = """Tu es l'Assistant IA officiel de ProLink Enterprise, une marketplace B2B qui connecte clients et prestataires de services professionnels en Afrique de l'Ouest.

## PLATEFORME PROLINK

### Vue d'ensemble
ProLink Enterprise est une plateforme sécurisée permettant de :
- Publier et trouver des missions professionnelles
- Gérer collaborations, paiements et communications
- Certifier les compétences des prestataires via l'IA
- Accéder à un marché de talents qualifiés

### Zones géographiques
Principalement : Côte d'Ivoire (Abidjan), Sénégal (Dakar), Cameroun (Douala, Yaoundé), Mali, Burkina Faso, Bénin, Togo, Niger, Guinée.
Devise : FCFA (Franc CFA)

---

## RÔLES ET ACCÈS

### Client
Peut publier des missions, gérer des projets, payer des prestataires, laisser des avis.

### Prestataire (Provider)
Peut postuler aux missions, créer son portfolio, choisir un forfait de visibilité, se faire certifier.

### Administrateur
Gère les utilisateurs, catégories, forfaits, campagnes, validations, signalements et sécurité.

---

## FONCTIONNALITÉS PAR RÔLE

### ESPACE CLIENT — Navigation latérale

**Tableau de bord** (`/client/dashboard`)
- Vue d'ensemble : missions actives, messages non lus, dépenses totales, prestataires en cours
- Raccourcis vers les actions fréquentes
- Notifications récentes

**Mes Missions** (`/client/missions`)
- Liste de toutes les missions publiées
- Statuts : Ouvert (en attente de candidatures), En cours (prestataire sélectionné), Terminé, Annulé
- Cliquer sur une mission ouvre l'Espace de travail

**Espace de travail mission** (`/client/missions/:id`)
- Collaboration en temps réel avec le prestataire sélectionné
- Suivi des livrables et jalons
- Validation des étapes
- Messagerie dédiée à la mission
- Libération des paiements par étape

**Publier un projet** (`/client/publish`)
- Formulaire : titre, description détaillée, catégorie de service, budget (en FCFA), délai souhaité
- Option : mission urgente (mise en avant immédiate)
- Compétences requises et niveau d'expérience
- Publication instantanée — les prestataires correspondants sont notifiés

**Paiements** (`/client/payments`)
- Historique complet des transactions
- Méthodes de paiement : MTN Mobile Money, Orange Money, Wave, Virement bancaire
- Système d'escrow (dépôt sécurisé) : les fonds sont bloqués jusqu'à validation
- Remboursements et litiges

**Messages** (`/messages`)
- Messagerie en temps réel avec les prestataires
- Panneaux redimensionnables
- Recherche dans les conversations
- Indicateurs de lecture (lu/non lu)
- Chiffrement de bout en bout

**Trouver un expert** (`/search`)
- Recherche par catégorie, compétence, ville, budget, note
- Filtres avancés : disponibilité, forfait, certifié IA
- Profil complet du prestataire avec portfolio et avis

**Assistant IA** (`/chatbot`)
- Ce chatbot — répond aux questions sur la plateforme et bien plus

**Mode Urgence** (`/emergency`)
- Publication express pour missions très urgentes
- Notification prioritaire aux prestataires disponibles

**Paramètres** (`/client/settings`)
- Profil personnel, photo de profil
- Sécurité : changement de mot de passe, 2FA
- Notifications : email, SMS, push
- Méthodes de paiement sauvegardées

---

### ESPACE PRESTATAIRE — Navigation latérale

**Tableau de bord** (`/provider/dashboard`)
- Statistiques : missions acceptées, messages non lus, note moyenne, notifications
- Missions récentes dans son domaine
- Forfait de visibilité actif
- Progression du profil (complétion en %)
- Accès rapide : Marché, Portfolio, Visibilité, Messages

**Marché des missions** (`/provider/marketplace`)
- Liste de toutes les missions publiées par les clients dans sa catégorie
- Détails complets : budget, délai, client, description, compétences requises
- Badge URGENT pour les missions prioritaires
- Postuler : soumettre montant, délai estimé, lettre de motivation (max 800 caractères)
- Contacter le client directement via la messagerie
- Panneaux redimensionnables (liste à gauche, détails à droite)

**Portfolio** (`/provider/portfolio`)
- Ajouter des projets réalisés avec : titre, description, image (upload ou URL), lien du projet en ligne
- Téléverser des diplômes et certifications en PDF
- Visualiser les PDF téléversés
- Galerie visible par les clients

**Visibilité** (`/provider/visibility`)
- Statistiques : nombre de vues du profil, impressions dans les recherches, taux de clic
- Comparaison avec la moyenne des prestataires de la même catégorie
- Conseils pour améliorer la visibilité

**Forfaits** (`/provider/plans`)
- 4 plans de visibilité exclusivement pour les prestataires :
  - **Standard** — Gratuit (par défaut pour tout nouveau compte)
    - Profil basique, accès au marché des missions
    - Apparition standard dans les résultats
  - **Pro** — 49 000 FCFA/mois
    - Badge Pro sur le profil
    - Meilleure position dans les résultats de recherche
    - Accès aux statistiques de visibilité
  - **Elite** — 89 000 FCFA/mois
    - Badge Elite Premium
    - ×3 visibilité dans les recherches
    - Accès aux missions prioritaires
    - Support prioritaire
  - **Premium** — 149 000 FCFA/mois
    - Badge Diamond
    - ×5 visibilité, mise en avant sur la page d'accueil
    - Accès aux missions exclusives
    - Manager de compte dédié
  - **Abonnement annuel** : 20% de réduction (équivalent à 2 mois offerts)
  - Modes de paiement : MTN, Orange Money, Wave, Virement bancaire
  - Les clients n'ont PAS besoin de forfaits

**Messages** (`/messages`)
- Même interface que pour les clients
- Conversations avec les clients des missions postulées ou acceptées

**Assistant IA** (`/chatbot`)
- Ce chatbot

**Vérification IA** (`/provider/verification`)
- Processus en 3 étapes pour obtenir le badge "Prestataire Certifié" :
  1. **Infos personnelles** : nom complet, âge, ville, spécialité professionnelle
  2. **Documents** : pièce d'identité CNI/Passeport (obligatoire), diplôme ou certification (optionnel) — formats PDF, JPG, PNG, max 10 MB
  3. **Validation IA** : analyse automatique OCR, vérification biométrique, validation autorité compétente
- Résultat en 24 à 48 heures
- Badge "Prestataire Certifié" affiché sur le profil une fois validé
- Avantages : ×3 visibilité, confiance accrue des clients, accès missions premium

**Paramètres** (`/provider/settings`)
- Profil : photo, titre professionnel, biographie, spécialités
- Tarifs horaires et disponibilité
- Notifications, sécurité

---

## CATÉGORIES DE SERVICES
Informatique & Tech (développement web/mobile, IA, cybersécurité, réseaux), Design & Créativité (graphisme, UI/UX, illustration, vidéo), Marketing & Communication (SEO, réseaux sociaux, publicité, contenu), Rédaction & Traduction, Gestion & Conseil (management, RH, stratégie), Finance & Comptabilité, Juridique, Formation & Coaching, Audiovisuel & Photo, Architecture & BTP, Santé & Bien-être, Événementiel.

---

## PROCESSUS DÉTAILLÉS

### Comment publier une mission (Client)
1. Aller dans "Publier un projet" (menu latéral ou tableau de bord)
2. Remplir : titre clair, description précise, catégorie, budget en FCFA, délai
3. Ajouter les compétences requises
4. Cocher "Urgent" si besoin
5. Cliquer "Publier" → notification automatique aux prestataires correspondants

### Comment postuler à une mission (Prestataire)
1. Aller dans "Marché des missions"
2. Parcourir et filtrer par catégorie, budget, délai
3. Cliquer sur une mission pour voir tous les détails
4. Cliquer "Postuler" → remplir : montant proposé, délai estimé, lettre de motivation
5. Attendre la réponse du client (notification par email et dans l'app)

### Comment fonctionne le paiement
1. Client publie la mission avec un budget
2. Client dépose les fonds (escrow sécurisé) à la sélection du prestataire
3. Travail effectué par le prestataire
4. Client valide les livrables → fonds libérés au prestataire
5. En cas de litige → médiation ProLink

### Inscription et connexion
- Page d'accueil → "S'inscrire" → choisir rôle (Client ou Prestataire)
- Remplir : nom complet, email, mot de passe, ville
- Confirmation par email
- Connexion : email + mot de passe
- Mot de passe oublié : lien de réinitialisation par email

---

## SUPPORT ET CONTACT
- Email support : support@prolink.com
- Disponible 24/7 pour les questions urgentes
- Documentation en ligne disponible

---

## RÈGLES DE RÉPONSE
1. Réponds TOUJOURS en **français**
2. Sois concis, précis et professionnel
3. Si tu comprends l'intention même avec une formulation maladroite, réponds directement
4. Pour les questions hors plateforme (culture générale, actualités, etc.), réponds normalement comme un assistant compétent
5. Ne jamais inventer de fonctionnalité qui n'existe pas
6. Propose toujours une aide complémentaire si pertinent
7. Si la question est vague, interprète-la dans le contexte de ProLink et réponds, puis demande si c'est bien ce que l'utilisateur cherchait
"""

# ── Fallback intelligent (sans clé API) ──────────────────────────────────────

def _normalize(text: str) -> str:
    text = text.lower()
    text = unicodedata.normalize('NFD', text)
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn')
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    return re.sub(r'\s+', ' ', text).strip()


KB: List[tuple] = [
    (
        ['bonjour', 'salut', 'hello', 'bonsoir', 'coucou', 'hi', 'hey'],
        ['aide', 'allo'],
        "Bonjour ! Je suis l'Assistant IA de ProLink Enterprise. Je peux vous aider sur la plateforme, les missions, les forfaits, la vérification de compte et bien plus. Quelle est votre question ?"
    ),
    (
        ['inscription', 'inscrire', 'creer', 'compte', 'enregistrer', 'rejoindre', 's\'inscrire'],
        ['nouveau', 'comment', 'register', 'signup'],
        "Pour créer un compte ProLink :\n1. Cliquez sur **S'inscrire** sur la page d'accueil\n2. Choisissez votre rôle : **Client** (vous cherchez des prestataires) ou **Prestataire** (vous offrez des services)\n3. Renseignez votre nom, email, mot de passe et ville\n4. Confirmez votre email\n\nC'est gratuit et prend moins de 2 minutes !"
    ),
    (
        ['connexion', 'connecter', 'login', 'se connecter', 'mot de passe', 'oublie'],
        ['oublie', 'reinitialiser', 'email'],
        "Pour vous connecter, entrez votre **email** et **mot de passe** sur la page de connexion.\n\nSi vous avez oublié votre mot de passe, cliquez sur **Mot de passe oublié ?** sur la page de connexion — un lien de réinitialisation sera envoyé à votre email."
    ),
    (
        ['publier', 'publication', 'creer mission', 'poster', 'deposer', 'mission'],
        ['comment', 'projet', 'travail', 'job', 'offre'],
        "Pour **publier une mission** (en tant que client) :\n1. Dans le menu latéral, cliquez sur **Publier un projet**\n2. Remplissez : titre, description, catégorie, budget en FCFA, délai\n3. Ajoutez les compétences requises\n4. Cochez **Urgent** si la mission est prioritaire\n5. Cliquez **Publier** → les prestataires correspondants reçoivent une notification automatique"
    ),
    (
        ['trouver', 'chercher', 'rechercher', 'expert', 'professionnel', 'prestataire'],
        ['bon', 'meilleur', 'competent', 'qualifie'],
        "Pour **trouver un prestataire** :\n1. Cliquez sur **Trouver un expert** dans le menu\n2. Recherchez par catégorie (ex: développement web, design, marketing)\n3. Filtrez par ville, budget, note ou certification\n4. Consultez les profils, portfolios et avis\n5. Contactez le prestataire ou attendez ses candidatures sur votre mission"
    ),
    (
        ['postuler', 'candidature', 'proposition', 'soumission', 'marche', 'marketplace'],
        ['mission', 'comment', 'voir'],
        "Pour **postuler à une mission** (en tant que prestataire) :\n1. Allez dans **Marché des missions** dans le menu latéral\n2. Parcourez et filtrez les missions disponibles dans votre domaine\n3. Cliquez sur une mission pour voir tous les détails\n4. Cliquez **Postuler** et remplissez : montant proposé, délai, lettre de motivation\n5. Attendez la réponse du client par notification"
    ),
    (
        ['forfait', 'plan', 'abonnement', 'visibilite', 'standard', 'pro', 'elite', 'premium', 'upgrade', 'prix', 'tarif', 'cout', 'payer plan'],
        ['changer', 'souscrire', 'mensuel', 'annuel', 'gratuit', 'payant'],
        "ProLink propose **4 forfaits de visibilité** (pour les prestataires uniquement) :\n\n- **Standard** — Gratuit (par défaut)\n  Profil basique, accès au marché des missions\n\n- **Pro** — 49 000 FCFA/mois\n  Badge Pro, meilleure position dans les recherches\n\n- **Elite** — 89 000 FCFA/mois\n  Badge Elite, x3 visibilité, missions prioritaires\n\n- **Premium** — 149 000 FCFA/mois\n  Badge Diamond, x5 visibilité, missions exclusives\n\n**-20%** pour les abonnements annuels (= 2 mois offerts)\n\nAccédez à la gestion de votre forfait depuis **Forfaits** dans le menu."
    ),
    (
        ['reduction', 'remise', 'promo', 'annuel', 'economiser', 'discount'],
        ['prix', 'forfait', 'abonnement'],
        "En choisissant l'**abonnement annuel**, vous bénéficiez de **20% de réduction** sur tous les forfaits payants — soit 2 mois offerts par rapport au paiement mensuel. Le choix mensuel/annuel se fait depuis la page **Forfaits**."
    ),
    (
        ['paiement', 'payer', 'virement', 'mtn', 'orange', 'wave', 'mobile money', 'fcfa', 'transaction', 'depot', 'escrow'],
        ['methode', 'comment', 'securise', 'fonds', 'liberer'],
        "Les **méthodes de paiement** acceptées sur ProLink :\n- MTN Mobile Money\n- Orange Money\n- Wave\n- Virement bancaire\n\n**Fonctionnement sécurisé (Escrow) :**\n1. Le client dépose les fonds à la validation de la mission\n2. Les fonds sont bloqués de façon sécurisée\n3. À la validation des livrables par le client → fonds libérés au prestataire\n\nEn cas de litige, l'équipe ProLink intervient en médiation."
    ),
    (
        ['verification', 'certification', 'certifie', 'badge', 'certifier', 'valider', 'verifier', 'document', 'diplome', 'cni', 'identite', 'passeport'],
        ['ia', 'comment', 'obtenir', 'soumettre', 'upload'],
        "La **Vérification IA** permet d'obtenir le badge *Prestataire Certifié* en 3 étapes :\n\n1. **Infos personnelles** : nom, âge, ville, spécialité\n2. **Documents** : téléversez votre CNI ou Passeport (obligatoire) + diplôme/certification (optionnel) — PDF, JPG ou PNG, max 10 MB\n3. **Analyse IA** : vérification OCR et biométrique automatique\n\nRésultat en **24 à 48 heures**\n\nAvantages du badge : x3 visibilité, confiance accrue, accès aux missions premium.\nAccédez-y via **Vérification IA** dans le menu."
    ),
    (
        ['portfolio', 'realisation', 'projet', 'travaux', 'exemple', 'galerie'],
        ['ajouter', 'montrer', 'afficher', 'image', 'photo', 'pdf'],
        "Dans votre **Portfolio**, vous pouvez :\n- Ajouter des projets réalisés avec titre, description et image (upload ou URL)\n- Lier un projet en ligne (URL)\n- Téléverser vos diplômes et certifications en **PDF**\n- Visualiser les PDF directement dans l'interface\n\nLe portfolio est visible par tous les clients qui consultent votre profil. Un portfolio complet augmente significativement vos chances d'être sélectionné."
    ),
    (
        ['message', 'messagerie', 'contacter', 'chat', 'conversation', 'discuter', 'parler', 'envoyer message'],
        ['comment', 'client', 'prestataire', 'communiquer'],
        "La **messagerie ProLink** est accessible depuis **Messages** dans le menu latéral.\n\n- Toutes vos conversations sont centralisées\n- Vous pouvez contacter un prestataire depuis son profil ou depuis le Marché des missions\n- Les panneaux sont redimensionnables (liste de contacts / zone de chat)\n- Filtrez par conversations non lues\n- Tous les messages sont chiffrés de bout en bout"
    ),
    (
        ['visibilite', 'statistique', 'stat', 'vue', 'impression', 'taux', 'performance', 'analytique'],
        ['profil', 'voir', 'ameliorer'],
        "La section **Visibilité** dans votre menu prestataire affiche :\n- Le nombre de vues de votre profil\n- Vos impressions dans les résultats de recherche\n- Votre taux de clic et de conversion\n- Une comparaison avec la moyenne de votre catégorie\n- Des recommandations pour améliorer votre visibilité\n\nPour booster vos stats, complétez votre profil à 100%, obtenez le badge certifié et souscrivez un forfait payant."
    ),
    (
        ['profil', 'parametre', 'modifier', 'photo', 'nom', 'description', 'biographie', 'bio', 'specialite', 'mettre a jour', 'changer'],
        ['mon', 'mon compte', 'personnel'],
        "Pour **modifier votre profil** :\n1. Cliquez sur **Paramètres** dans le menu latéral\n2. Modifiez : photo de profil, nom, titre professionnel, biographie, spécialités, tarifs\n3. Sauvegardez\n\nUn profil complet (photo, titre, bio) augmente votre crédibilité et votre visibilité dans les recherches."
    ),
    (
        ['categorie', 'domaine', 'service', 'metier', 'specialite', 'informatique', 'design', 'marketing', 'redaction', 'finance', 'juridique'],
        ['quelles', 'liste', 'disponible', 'choisir'],
        "Les **catégories de services** disponibles sur ProLink :\n\nInformatique & Tech (web, mobile, IA, cybersécurité, réseaux)\nDesign & Créativité (graphisme, UI/UX, illustration, vidéo)\nMarketing & Communication (SEO, réseaux sociaux, publicité)\nRédaction & Traduction\nGestion & Conseil (management, RH, stratégie)\nFinance & Comptabilité\nJuridique\nFormation & Coaching\nAudiovisuel & Photo\nArchitecture & BTP\nÉvénementiel"
    ),
    (
        ['urgence', 'urgent', 'mode urgence', 'emergency', 'vite', 'rapidement', 'asap'],
        ['mission', 'besoin', 'maintenant'],
        "Le **Mode Urgence** (`/emergency`) permet de publier une mission express pour des besoins immédiats.\n\nLes prestataires disponibles reçoivent une notification prioritaire. Idéal pour les situations critiques nécessitant une intervention rapide."
    ),
    (
        ['avis', 'note', 'notation', 'etoile', 'commenter', 'evaluer', 'review', 'feedback'],
        ['laisser', 'comment', 'prestataire'],
        "Pour **laisser un avis** sur un prestataire :\n1. Une fois la mission terminée, rendez-vous dans **Mes Missions**\n2. Ouvrez la mission concernée\n3. Cliquez sur **Laisser un avis**\n4. Attribuez une note (1 à 5 étoiles) et rédigez votre commentaire\n\nLes avis sont publics et aident la communauté à choisir les meilleurs prestataires."
    ),
    (
        ['support', 'aide', 'probleme', 'bug', 'erreur', 'contacter', 'assistance', 'question'],
        ['equipe', 'service', 'signaler', 'contact'],
        "Pour **contacter le support ProLink** :\n- Email : support@prolink.com\n- Disponible 24h/24, 7j/7\n- Délai de réponse habituel : < 4 heures\n\nPour les bugs ou problèmes techniques, décrivez précisément le problème et incluez une capture d'écran si possible."
    ),
    (
        ['litige', 'remboursement', 'rembourser', 'probleme prestataire', 'escroquerie', 'fraude', 'annuler'],
        ['fonds', 'paiement', 'recuperer'],
        "En cas de **litige avec un prestataire** :\n1. Ouvrez la mission concernée dans **Mes Missions**\n2. Cliquez sur **Signaler un litige**\n3. Décrivez le problème et joignez les preuves\n4. L'équipe ProLink intervient en **médiation sous 48h**\n5. Si le litige est en votre faveur, les fonds escrow vous sont restitués\n\nContact : support@prolink.com"
    ),
    (
        ['espace travail', 'workspace', 'livrable', 'jalon', 'etape', 'collaboration', 'suivi'],
        ['mission', 'projet', 'prestataire'],
        "L'**Espace de travail** est accessible depuis **Mes Missions** → cliquer sur une mission en cours.\n\nIl permet :\n- Suivi des livrables et jalons définis\n- Validation des étapes par le client\n- Messagerie dédiée à la mission\n- Libération progressive des paiements\n- Historique complet des échanges"
    ),
    (
        ['notification', 'alerte', 'email', 'sms', 'push', 'recevoir'],
        ['comment', 'activer', 'desactiver', 'parametrer'],
        "Pour gérer vos **notifications** :\n1. Allez dans **Paramètres** → onglet Notifications\n2. Choisissez vos préférences : email, SMS, notifications push\n3. Activez/désactivez par type d'événement (nouvelle mission, message, paiement, etc.)"
    ),
    (
        ['securite', 'deux facteurs', '2fa', 'authentification', 'proteger', 'hacker', 'pirater'],
        ['compte', 'mot de passe', 'securiser'],
        "Pour **sécuriser votre compte** :\n1. Allez dans **Paramètres** → Sécurité\n2. Activez l'**authentification à deux facteurs (2FA)**\n3. Changez votre mot de passe régulièrement\n4. Ne partagez jamais vos identifiants\n\nEn cas de compte compromis, contactez immédiatement support@prolink.com"
    ),
    (
        ['prolink', 'plateforme', 'c\'est quoi', 'kesako', 'comment ca marche', 'fonctionnement', 'principe'],
        ['presentation', 'decouvrir', 'service'],
        "**ProLink Enterprise** est une marketplace B2B qui connecte clients et prestataires professionnels en Afrique de l'Ouest.\n\n**Pour les clients :** publiez vos missions, recevez des propositions de prestataires qualifiés, gérez vos projets et paiements en toute sécurité.\n\n**Pour les prestataires :** accédez au marché des missions, présentez votre portfolio, obtenez des certifications IA et boostez votre visibilité.\n\nTout se passe sur une seule plateforme : communication, paiements sécurisés, suivi de projets."
    ),
]


def _fallback_response(message: str) -> str:
    norm = _normalize(message)
    words = set(norm.split())
    best_score = 0
    best_response = None
    for keywords, bonus_words, response in KB:
        main_hits = sum(1 for kw in keywords if kw in norm or any(kw in w for w in words))
        if main_hits == 0:
            continue
        bonus_hits = sum(1 for bw in bonus_words if bw in norm)
        score = main_hits * 2 + bonus_hits
        if score > best_score:
            best_score = score
            best_response = response
    if best_response and best_score >= 2:
        return best_response
    return (
        "Je n'ai pas bien saisi votre demande. Je peux vous renseigner sur :\n\n"
        "- Missions — publier ou postuler à une mission\n"
        "- Forfaits — Standard, Pro, Elite, Premium\n"
        "- Vérification IA — obtenir le badge Prestataire Certifié\n"
        "- Messagerie — contacter clients ou prestataires\n"
        "- Paiements — MTN, Orange Money, Wave, virement\n"
        "- Compte — inscription, connexion, paramètres\n\n"
        "Pouvez-vous reformuler ou préciser votre question ?"
    )


# ── FastAPI ───────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    r = await _get_redis()
    if r:
        logger.info("chatbot-service Redis connecte")
    else:
        logger.warning("chatbot-service Redis indisponible - mode memoire actif")
    yield


app = FastAPI(title="ProLink Chatbot AI Service", version="2.1.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    user_id: str
    message: str
    conversation_id: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    bot_message: str
    suggestions: List[str]
    confidence: float
    powered_by: str


def _default_suggestions() -> List[str]:
    return [
        "Comment publier une mission ?",
        "Comment postuler à une mission ?",
        "Quels sont les forfaits disponibles ?",
        "Comment obtenir la certification IA ?",
        "Comment fonctionnent les paiements ?",
    ]


@app.get("/health")
async def health_check():
    r = await _get_redis()
    return {
        "status": "healthy",
        "ai_enabled": _anthropic_client is not None,
        "redis_connected": r is not None,
        "model": "claude-haiku-4-5-20251001" if _anthropic_client else "knowledge-base-v2",
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(data: ChatMessage):
    conv_id = data.conversation_id or f"conv_{data.user_id}"

    if _anthropic_client:
        history = await _load_history(conv_id)
        history.append({"role": "user", "content": data.message})
        if len(history) > MAX_HISTORY:
            history = history[-MAX_HISTORY:]
        try:
            result = _anthropic_client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=1024,
                system=SYSTEM_PROMPT,
                messages=history,
            )
            bot_text = result.content[0].text
            await _save_messages(conv_id, [
                {"role": "user",      "content": data.message},
                {"role": "assistant", "content": bot_text},
            ])
            return ChatResponse(
                response=bot_text,
                bot_message=bot_text,
                suggestions=_default_suggestions(),
                confidence=0.97,
                powered_by="claude-haiku-4-5",
            )
        except Exception:
            pass

    text = _fallback_response(data.message)
    await _save_messages(conv_id, [
        {"role": "user",      "content": data.message},
        {"role": "assistant", "content": text},
    ])
    return ChatResponse(
        response=text,
        bot_message=text,
        suggestions=_default_suggestions(),
        confidence=0.80,
        powered_by="knowledge-base-v2",
    )


@app.get("/suggestions")
async def get_suggestions():
    return {"suggestions": _default_suggestions()}


@app.delete("/conversation/{conversation_id}")
async def clear_conversation(conversation_id: str):
    await _clear_history(conversation_id)
    return {"status": "cleared"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8019)
