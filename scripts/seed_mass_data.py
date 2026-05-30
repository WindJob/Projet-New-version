# -*- coding: utf-8 -*-
"""
ProLink Enterprise — Génération massive de données de test
1001 nouveaux utilisateurs (300 clients + 700 prestataires + 1 admin)
+ missions, propositions, avis, documents CNI/certificats, messages, abonnements

Exécuter: C:\Python314\python.exe scripts\seed_mass_data.py
"""
import sys, io, os, hashlib, json, random, uuid
from datetime import datetime, timedelta

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import psycopg2
from psycopg2.extras import RealDictCursor, execute_values

DB_URL = "postgresql://postgres:12032004@localhost:5432/platform_db?client_encoding=utf8"

PWD_CLIENT   = hashlib.sha256(b"Client2026!").hexdigest()
PWD_PROVIDER = hashlib.sha256(b"Provider2026!").hexdigest()
PWD_ADMIN    = hashlib.sha256(b"Admin2026!").hexdigest()

random.seed(42)

# ──────────────────────────────────────────────────────────────────
#  DATA POOLS
# ──────────────────────────────────────────────────────────────────

MALE_FIRST = [
    "Kofi","Kwame","Ibrahim","Moussa","Yao","Koffi","Seydou","Mamadou","Oumar",
    "Amadou","Cheikh","Modibo","Souleymane","Abdoulaye","Boubacar","Issiaka",
    "Lassina","Drissa","Hamidou","Idrissa","Nouhoun","Alpha","Aly","Bamba",
    "Cheick","Daouda","Emeka","Felix","Gaoussou","Habib","Henri","Jean-Baptiste",
    "Julien","Kalifa","Laurent","Marcel","Nicolas","Olivier","Pascal","Raoul",
    "Samba","Thierno","Tiemoko","Valentin","Yacouba","Zakaria","Ange","Arsene",
    "Basile","Clovis","Denis","Edouard","Gaston","Hector","Joseph","Kassoum",
    "Leon","Mathieu","Patrice","Rodrigue","Sylvain","Theodore","Ulrich","Victor",
    "William","Yves","Aristide","Bertrand","Celestin","Dieudonné","Eric","Franck",
    "Ghislain","Innocent","Joel","Kevin","Louis","Marius","Nathan","Prosper",
    "Quentin","Samuel","Thibault","Urbain","Vincent","Xavier","Yannick","Zinedine",
    "Aboubacar","Adama","Adrien","Ahmed","Alain","Alexandre","Alexis","Alfred",
    "Aliou","Alou","Amara","Amidou","Amos","Anatole","Andre","Antoine","Armand",
]

FEMALE_FIRST = [
    "Fatima","Awa","Aminata","Fatoumata","Mariame","Aissatou","Kadiatou","Mariam",
    "Hawa","Oumou","Coumba","Ndeye","Rokhaya","Khady","Astou","Nafi","Bintou",
    "Sitan","Ramata","Safiatou","Rokia","Maimouna","Aichatou","Hadjia","Zainab",
    "Khadija","Hadja","Mabintou","Kadja","Adja","Adjoa","Abena","Akua","Efua",
    "Afua","Ama","Araba","Adwoa","Akosua","Afia","Yaa","Abla","Kafui","Sena",
    "Celestine","Christine","Delphine","Edwige","Florence","Georgette","Helene",
    "Irene","Jeanne","Laure","Martine","Nicole","Odile","Patricia","Rachel",
    "Simone","Therese","Valerie","Veronique","Yvonne","Alice","Bernadette",
    "Claudette","Diane","Emilienne","Francoise","Ginette","Honorine","Josephine",
    "Louise","Marie","Nathalie","Paulette","Solange","Tatiana","Aurelie","Beatrice",
    "Carine","Doriane","Esther","Grace","Isabelle","Joelle","Karine","Liliane",
    "Madeleine","Nadine","Pascale","Rebecca","Sandra","Sylvie","Viviane","Widad",
    "Yasmine","Zoe","Aline","Annette","Brigitte","Colette","Danielle","Elise",
]

LAST_NAMES = [
    "Coulibaly","Diallo","Traore","Kone","Ouedraogo","Sawadogo","Kabore","Zongo",
    "Bamba","Sylla","Camara","Kourouma","Toure","Diakite","Sanogo","Doumbia",
    "Diarra","Dembele","Sissoko","Keita","Kouyate","Ndiaye","Mbaye","Fall",
    "Gueye","Faye","Ba","Thiam","Sarr","Kane","Sow","Ly","Djiba","Badji",
    "Niang","Diop","Cisse","Asante","Mensah","Boateng","Acheampong","Darko",
    "Owusu","Adjei","Asare","Amponsah","Antwi","Kwarteng","Appiah","Agyemang",
    "Osei","Amoah","Opoku","Ntim","Frimpong","Gyamfi","Attiogbe","Gnassi",
    "Agbo","Segla","Houessou","Dossou","Tossou","Agossou","Abalo","Amegbo",
    "Kpade","Komi","Akakpo","Akpaki","Hounkpe","Ahounou","Gbagbo","Koffi",
    "N'Guessan","Brou","Kouadio","Kouassi","Ebo","Amoikon","Gnagne","Ehui",
    "Aka","Ake","Amani","Akadje","Akre","Adja","Coulibaly","Diabate","Goita",
    "Haidara","Jara","Kante","Maiga","Niare","Ongoiba","Sacko","Tarawele",
    "Uwimana","Valembois","Wague","Yattara","Doucoure","Bathily","Baldé",
    "Bodian","Camara","Diallo","Dramé","Fofana","Guirassy","Hann","Ibrahima",
    "Jalloh","Koivogui","Lamine","Mansaré","Nabe","Oulare","Pivi","Soumah",
]

CITIES_COUNTRIES = [
    ("Abidjan","Cote d'Ivoire","+225"),("Bouake","Cote d'Ivoire","+225"),
    ("Yamoussoukro","Cote d'Ivoire","+225"),("San Pedro","Cote d'Ivoire","+225"),
    ("Daloa","Cote d'Ivoire","+225"),("Dakar","Senegal","+221"),
    ("Saint-Louis","Senegal","+221"),("Thies","Senegal","+221"),
    ("Ziguinchor","Senegal","+221"),("Touba","Senegal","+221"),
    ("Ouagadougou","Burkina Faso","+226"),("Bobo-Dioulasso","Burkina Faso","+226"),
    ("Koudougou","Burkina Faso","+226"),("Banfora","Burkina Faso","+226"),
    ("Bamako","Mali","+223"),("Sikasso","Mali","+223"),
    ("Mopti","Mali","+223"),("Segou","Mali","+223"),
    ("Accra","Ghana","+233"),("Kumasi","Ghana","+233"),
    ("Tamale","Ghana","+233"),("Tema","Ghana","+233"),
    ("Lome","Togo","+228"),("Sokode","Togo","+228"),
    ("Cotonou","Benin","+229"),("Porto-Novo","Benin","+229"),
    ("Niamey","Niger","+227"),("Zinder","Niger","+227"),
    ("Conakry","Guinee","+224"),("Kankan","Guinee","+224"),
    ("Douala","Cameroun","+237"),("Yaounde","Cameroun","+237"),
    ("Libreville","Gabon","+241"),("Lagos","Nigeria","+234"),
    ("Abuja","Nigeria","+234"),("Monrovia","Liberia","+231"),
]

CATEGORIES_DATA = [
    ("Informatique & Tech","laptop",[
        ("Developpement Web",["React","Vue.js","Angular","Node.js","Django","Laravel","PHP","JavaScript","TypeScript","HTML/CSS"]),
        ("Developpement Mobile",["React Native","Flutter","Swift","Kotlin","Android","iOS","Expo","Firebase"]),
        ("Data Science & IA",["Python","Machine Learning","TensorFlow","PyTorch","SQL","R","Data Analysis","Pandas","Power BI"]),
        ("DevOps & Cloud",["Docker","Kubernetes","AWS","Azure","GCP","CI/CD","Linux","Terraform","Ansible","Jenkins"]),
        ("Cybersecurite",["Pentest","Securite reseau","Cryptographie","SIEM","ISO 27001","OWASP","Firewall","SOC"]),
    ]),
    ("Design & Creativite","design_services",[
        ("Design UI/UX",["Figma","Adobe XD","Sketch","Prototypage","Design System","UX Research","Wireframing","InVision"]),
        ("Graphisme & Branding",["Photoshop","Illustrator","InDesign","Identite visuelle","Logo","Charte graphique","Affiche"]),
        ("Motion Design & Video",["After Effects","Premiere Pro","Animation 2D","Motion Graphics","DaVinci Resolve","Final Cut"]),
        ("Photo & Retouche",["Lightroom","Photoshop","Photographie","Retouche","Drone","Reportage photo"]),
    ]),
    ("Marketing Digital","campaign",[
        ("Community Management",["Instagram","Facebook","LinkedIn","TikTok","Canva","Hootsuite","Gestion reseaux","Contenu"]),
        ("SEO & SEA",["Google Ads","SEO","Analytics","Facebook Ads","Copywriting","SEM","Audit SEO","Backlinks"]),
        ("Email Marketing",["Mailchimp","ActiveCampaign","Automation","CRM","Emailing","Segmentation","A/B Testing"]),
    ]),
    ("Comptabilite & Finance","account_balance",[
        ("Comptabilite generale",["Sage","OHADA","Bilan","Fiscalite","Audit","Trésorerie","Grand livre","Comptabilité analytique"]),
        ("Finance d'entreprise",["Analyse financiere","Business plan","Levée de fonds","Excel","Modelisation","Valorisation"]),
        ("Paie & RH",["Paie","CNPS","Contrats de travail","Recrutement","SIRH","Evaluation","Onboarding","Formation RH"]),
    ]),
    ("Juridique & Conseil","gavel",[
        ("Droit des affaires",["Droit OHADA","Contrats","SARL","SA","Arbitrage","Propriété intellectuelle","Fusion-acquisition"]),
        ("Conseil strategique",["Business strategy","Management","Restructuration","Audit organisationnel","OKR","KPI"]),
    ]),
    ("Formation & Enseignement","school",[
        ("Formations professionnelles",["Formation informatique","Management","Leadership","Excel","PowerPoint","Bureautique"]),
        ("Soutien scolaire",["Mathematiques","Physique","Francais","Anglais","Sciences","Philosophie","Histoire-Geo"]),
        ("Langues & Traduction",["Anglais","Francais","Espagnol","Arabe","Mandarin","Traduction","Interpretation"]),
    ]),
    ("Batiment & Travaux","construction",[
        ("Architecture & BTP",["AutoCAD","Revit","Architecture","Genie civil","Beton arme","Suivi de chantier","VRD"]),
        ("Electricite & Plomberie",["Plomberie","Electricite","Climatisation","Energies solaires","Domotique","Chauffe-eau"]),
    ]),
    ("Sante & Bien-etre","health_and_safety",[
        ("Sante & Medical",["Medecine generale","Infirmerie","Pharmacie","Sage-femme","Pediatrie","Teleconsultation"]),
        ("Sport & Nutrition",["Coach sportif","Nutrition","Yoga","Fitness","Dietetique","Kinesitherapie","Pilates"]),
    ]),
]

PROVIDER_TITLES = {
    "Developpement Web":["Developpeur Full-Stack","Developpeur Frontend","Developpeur Backend","Ingenieur Web Senior","Architecte Web"],
    "Developpement Mobile":["Developpeur Mobile","Ingenieur Mobile Senior","Developpeur React Native","Developpeur Flutter","Expert Mobile"],
    "Data Science & IA":["Data Scientist Senior","Ingenieur IA","Analyste de donnees","Expert Machine Learning","Data Engineer"],
    "DevOps & Cloud":["Ingenieur DevOps","Architecte Cloud","Administrateur Systeme","Expert AWS","SRE Engineer"],
    "Cybersecurite":["Consultant Securite","Expert Cybersecurite","Auditeur SI","Pentester Certifie","RSSI"],
    "Design UI/UX":["Designer UX/UI Senior","Product Designer","UX Researcher","Designer d'interfaces","Lead Designer"],
    "Graphisme & Branding":["Graphiste Senior","Directeur Artistique","Designer Identite Visuelle","Creatif Branding","DA"],
    "Motion Design & Video":["Motion Designer","Realisateur","Monteur Video Senior","Animateur 2D/3D","Post-producteur"],
    "Photo & Retouche":["Photographe Professionnel","Retoucheur Senior","Photographe Evenementiel","Directeur Photo"],
    "Community Management":["Community Manager Senior","Social Media Manager","Gestionnaire Reseaux Sociaux","Digital Strategist"],
    "SEO & SEA":["Consultant SEO Senior","Responsable Paid Ads","Expert Marketing Digital","Traffic Manager","SEO Lead"],
    "Email Marketing":["Specialiste Emailing","Consultant CRM Senior","Expert Marketing Automation","CRM Manager"],
    "Comptabilite generale":["Expert-Comptable","Comptable Senior","Auditeur Certifie","Fiscaliste OHADA","DAF"],
    "Finance d'entreprise":["Analyste Financier Senior","Directeur Financier","Consultant Finance","CFO","Controleur de gestion"],
    "Paie & RH":["Gestionnaire Paie","Responsable RH","Consultant RH Senior","DRH","HRBP"],
    "Droit des affaires":["Avocat d'Affaires","Juriste d'Entreprise","Consultant Juridique","Notaire","Arbitre"],
    "Conseil strategique":["Consultant Strategie","Business Analyst Senior","Coach Business","Manager Consulting","Directeur Conseil"],
    "Formations professionnelles":["Formateur Certifie","Coach Professionnel","Consultant Formation","Ingenieur Pedagogique"],
    "Soutien scolaire":["Enseignant certifie","Tuteur Senior","Professeur Particulier","Coach Scolaire"],
    "Langues & Traduction":["Traducteur assermente","Interprete professionnel","Enseignant de Langues","Redacteur bilingue"],
    "Architecture & BTP":["Architecte DPLG","Ingenieur BTP Senior","Chef de Chantier","Conducteur de travaux"],
    "Electricite & Plomberie":["Plombier certifie","Electricien diplome","Technicien CVC","Expert solaire","Domoticien"],
    "Sante & Medical":["Medecin generaliste","Infirmier(e) diplome","Pharmacien","Sage-Femme","Chirurgien"],
    "Sport & Nutrition":["Coach Sportif certifie","Nutritionniste clinicien","Kinesitherapeuthe","Dieteticien","Instructeur yoga"],
}

BIO_TEMPLATES = [
    "{title} avec {years} ans d'experience. Specialiste des projets en Afrique de l'Ouest, j'ai accompagne plus de {nb} clients.",
    "Fort de {years} annees en {domain}, j'apporte une expertise reconnue et un reseau solide dans l'espace CEDEAO.",
    "Professionnel certifie en {domain}. {years} ans d'experience, {nb}+ projets realises, disponible pour missions locales et remote.",
    "Expert {domain} bases a {city}. Je travaille avec des startups, PME et grandes entreprises a travers toute l'Afrique subsaharienne.",
    "{years} ans au service de l'excellence en {domain}. Approche pragmatique, communication claire, resultats mesurables.",
    "Diplome et certifie, j'exerce en {domain} depuis {years} ans. Mon expertise couvre le marche africain dans toute sa diversite.",
    "Passionne par {domain}, je mets {years} ans d'experience au service de vos projets. Ponctuel, rigoureux, oriente resultats.",
]

MISSION_TITLES_TEMPLATES = [
    "Developpement application web {adj} pour {sector}",
    "Creation site vitrine {adj} pour entreprise de {sector}",
    "Refonte UI/UX de plateforme {sector}",
    "Integration API paiement mobile {pm} pour {sector}",
    "Audit securite informatique systeme {sector}",
    "Formation equipe {size} personnes sur {tech}",
    "Migration infrastructure vers le cloud pour {sector}",
    "Developpement API REST pour gestion {sector}",
    "Mise en place CI/CD et DevOps pour startup {sector}",
    "Creation identite visuelle complete pour {sector}",
    "Gestion reseaux sociaux {months} mois pour marque {sector}",
    "Campagne Google Ads et Facebook pour {sector}",
    "Comptabilite et bilan annuel entreprise {sector}",
    "Conseil juridique creation societe {structure}",
    "Developpement application mobile iOS/Android pour {sector}",
    "Dashboard analytique et reporting pour {sector}",
    "Redaction contenu SEO {nb} articles pour {sector}",
    "Formation Excel et outils bureautique equipe {size} personnes",
    "Architecture microservices pour plateforme {sector}",
    "Traduction documents techniques {lang} vers {lang2}",
    "Plan comptable OHADA et declarations fiscales {sector}",
    "Coaching business plan et levee de fonds startup {sector}",
    "Conception et suivi chantier {type} a {city}",
    "Programme nutrition et coaching sportif {duration}",
    "Developpement chatbot IA pour service client {sector}",
]

MISSION_VARS = {
    "adj":["moderne","innovant","performant","sur mesure","professionnel","scalable"],
    "sector":["e-commerce","fintech","agroalimentaire","sante","education","immobilier",
              "logistique","tourisme","media","assurance","banque","ONG","startup"],
    "pm":["MTN Mobile Money","Orange Money","Wave","Moov Money","Free Money"],
    "tech":["React et Node.js","Python et Django","Flutter","DevOps","cybersecurite",
            "Excel avance","comptabilite OHADA","marketing digital"],
    "size":["5","10","15","20","30"],
    "months":["3","6","12"],
    "structure":["SARL","SA","SAS","cooperative","association"],
    "nb":["20","30","50","100"],
    "lang":["francais","anglais","espagnol","arabe","portugais"],
    "lang2":["anglais","francais","espagnol"],
    "type":["villa","immeuble","entrepot","bureaux","ecole"],
    "city":["Abidjan","Dakar","Ouagadougou","Bamako","Accra"],
    "duration":["3 mois","6 mois","1 an"],
}

MISSION_DESCS = [
    "Nous recherchons un expert pour realiser ce projet dans les meilleurs delais. Le candidat devra faire preuve de rigueur, de professionnalisme et d'une bonne communication tout au long du projet.",
    "Projet urgent pour une entreprise en pleine croissance. Le prestataire ideal maitrise parfaitement le domaine requis et a deja realise des missions similaires en Afrique de l'Ouest.",
    "Notre entreprise cherche un professionnel qualifie pour ce projet strategique. Une experience prealable dans le secteur est un atout majeur.",
    "Besoin d'un expert experimentes pour accompagner notre equipe sur ce projet. Disponibilite et reactivite sont indispensables.",
    "Mission a realiser dans un contexte africain avec des specificites locales. La connaissance du marche CEDEAO est un plus considerable.",
    "Nous souhaitons travailler avec un prestataire de confiance sur le long terme. Ce projet est la premiere etape d'une collaboration plus large.",
    "Projet innovant dans notre secteur. Nous privilegions la creativite, la rigueur technique et le respect des delais convenus.",
    "Startup en phase de croissance cherche expert pour consolider notre infrastructure. Stack moderne, equipe dynamique, projets ambitieux.",
]

REVIEW_COMMENTS = [
    "Excellent travail, tres professionnel et livraison dans les delais. Je recommande vivement.",
    "Tres satisfait de la collaboration. Le prestataire comprend bien les besoins du marche africain.",
    "Competent, serieux et a l'ecoute. Le resultat est parfait et depasse nos attentes.",
    "Bonne communication tout au long du projet. Resultat conforme aux attentes et au budget.",
    "Expertise avere, maitrise parfaite de son domaine. Ponctuel et tres professionnel.",
    "Travail soigne et professionnel. Delais respectes, budget maitrise.",
    "Tres bonne experience. Je ferai appel a nouveau a ses services sans hesitation.",
    "Reactif, efficace et de bon conseil. Un vrai partenaire de confiance.",
    "Projet livre dans les temps et dans le budget. Communication impeccable.",
    "Collaboration agreable et resultat de haute qualite. Tres recommande.",
    "Prestataire serieux, ponctuel et tres competent. Une reference dans son domaine.",
    "Mission accomplie avec brio. Excellent professionnel, je le recommande.",
    "Un vrai professionnel qui comprend les besoins du marche local africain.",
    "Parfaite execution du projet. Nous renouvellerons cette collaboration.",
    "Tres bonne maitrise technique et excellente gestion de projet. Bravo !",
]

MESSAGES = [
    "Bonjour, j'ai consulte votre profil et je suis interesse par vos services.",
    "Pouvez-vous me donner plus de details sur votre approche pour ce projet ?",
    "Quel est votre delai de livraison pour ce type de mission ?",
    "Votre profil correspond exactement a ce que nous recherchons.",
    "Avez-vous de l'experience avec des projets similaires en Afrique de l'Ouest ?",
    "Pouvez-vous partager des exemples de vos realisations recentes ?",
    "Bonjour, je suis disponible pour ce projet. Quand pouvons-nous commencer ?",
    "J'ai bien lu votre offre. Je suis pret a demarrer des cette semaine.",
    "Merci pour votre message. Je vous enverrai ma proposition demain.",
    "Le projet est maintenant termine. Merci pour votre excellent travail !",
    "Tres bonne collaboration, je vous recommande a mes contacts.",
    "Pourriez-vous nous rejoindre en visio cette semaine pour discuter ?",
    "Je vous ai envoye les acces necessaires pour demarrer.",
    "Votre travail depasse nos attentes. Nous continuons la collaboration.",
    "Bonjour, avez-vous de la disponibilite pour un projet urgent ?",
    "Super ! Je confirme notre accord. Le virement sera effectue demain.",
    "Merci beaucoup pour cette excellente prestation. Facture recue.",
    "Notre equipe est tres satisfaite du rendu. A bientot !",
]

NOTIF_TEMPLATES = [
    ("new_mission","Nouvelle mission disponible","Une mission dans votre domaine vient d'etre publiee."),
    ("proposal_accepted","Proposition acceptee !","Votre proposition a ete acceptee par le client."),
    ("new_message","Nouveau message","Vous avez recu un nouveau message."),
    ("payment_received","Paiement confirme","Votre paiement a ete traite avec succes."),
    ("review_received","Nouvel avis","Un client a laisse un avis sur votre profil."),
    ("plan_expiring","Forfait bientot expire","Votre forfait expire dans 7 jours."),
    ("profile_viewed","Profil consulte","Un client a consulte votre profil."),
    ("mission_update","Mission mise a jour","Le statut de votre mission a change."),
    ("proposal_received","Nouvelle proposition","Vous avez recu une nouvelle proposition pour votre mission."),
    ("system","Message de ProLink","Bienvenue sur ProLink Enterprise. Completez votre profil !"),
]

LANGUAGES = ["Francais","Anglais","Dioula","Bambara","Wolof","Haoussa","Twi","Fon","Ewe","Malinke","Peul","Moore","Kirundi","Swahili"]

# ──────────────────────────────────────────────────────────────────
#  HELPER FUNCTIONS
# ──────────────────────────────────────────────────────────────────

def rnd_name():
    gender = random.choice(["M","F"])
    first  = random.choice(MALE_FIRST if gender=="M" else FEMALE_FIRST)
    last   = random.choice(LAST_NAMES)
    return first, last

def rnd_phone(prefix):
    digits = "".join(str(random.randint(0,9)) for _ in range(8))
    return f"{prefix} {digits[:2]} {digits[2:4]} {digits[4:6]} {digits[6:8]}"

def rnd_date(days_back=730):
    return datetime.now() - timedelta(days=random.randint(0,days_back))

def rnd_future_date(days_forward=180):
    return datetime.now() + timedelta(days=random.randint(7,days_forward))

def fill_template(tmpl, **kwargs):
    for k,v in kwargs.items():
        tmpl = tmpl.replace(f"{{{k}}}", v)
    return tmpl

def rnd_mission_title(cats):
    tmpl = random.choice(MISSION_TITLES_TEMPLATES)
    result = tmpl
    for key, vals in MISSION_VARS.items():
        if f"{{{key}}}" in result:
            result = result.replace(f"{{{key}}}", random.choice(vals))
    return result

# ──────────────────────────────────────────────────────────────────
#  MAIN SEEDING FUNCTIONS
# ──────────────────────────────────────────────────────────────────

def seed_categories(cur):
    print("\n[1/14] Categories et sous-categories...")
    cat_ids = {}
    subcat_map = {}   # subcat_name -> id
    subcat_skills = {}  # subcat_id -> [skills]

    for cat_name, icon, subcats in CATEGORIES_DATA:
        cur.execute("""
            INSERT INTO categories (name, description, icon, created_at)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (name) DO UPDATE SET icon = EXCLUDED.icon
            RETURNING id, name
        """, (cat_name, f"Domaine {cat_name}", icon, datetime.now()))
        row = cur.fetchone()
        cat_id = row["id"]
        cat_ids[cat_name] = cat_id

        for subcat_name, skills in subcats:
            cur.execute("""
                INSERT INTO subcategories (name, category_id, description, created_at)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT DO NOTHING
                RETURNING id
            """, (subcat_name, cat_id, f"Specialite {subcat_name}", datetime.now()))
            r = cur.fetchone()
            if r:
                sc_id = r["id"]
                subcat_map[subcat_name] = sc_id
                subcat_skills[sc_id] = skills
                # Insert skills
                for skill in skills:
                    cur.execute("""
                        INSERT INTO skills (name, subcategory_id, created_at)
                        VALUES (%s, %s, %s) ON CONFLICT DO NOTHING
                    """, (skill, sc_id, datetime.now()))

    print(f"    {len(cat_ids)} categories, {len(subcat_map)} sous-categories")
    return cat_ids, subcat_map, subcat_skills


def seed_plans(cur):
    print("\n[2/14] Forfaits...")
    plan_ids = {}
    for p in [
        ("Basique",0,"XOF","monthly",json.dumps(["Profil public","Acces marche missions","Messagerie","5 propositions/mois"])),
        ("Standard",45000,"XOF","monthly",json.dumps(["Profil booste x2","Propositions illimitees","Badge certifie","Priorite dans les resultats","Statistiques avancees"])),
        ("Elite Pro",95000,"XOF","monthly",json.dumps(["Profil booste x5","Acces en avant-premiere","Badge Elite","Support prioritaire","Statistiques premium","Mise en avant home"])),
    ]:
        cur.execute("""
            INSERT INTO plans (name, description, price, currency, billing_cycle, features, is_active, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, true, %s)
            ON CONFLICT (name) DO UPDATE SET price = EXCLUDED.price, is_active = true
            RETURNING id
        """, (p[0], f"Forfait {p[0]}", p[1], p[2], p[3], p[4], datetime.now()))
        r = cur.fetchone()
        if r:
            plan_ids[p[0]] = r["id"]

    print(f"    {len(plan_ids)} forfaits")
    return plan_ids


def seed_users(cur, subcat_map):
    print("\n[3/14] Utilisateurs (1001)...")
    all_subcat_names = list(subcat_map.keys())

    users_data = []

    # 1 extra admin
    fn, ln = "Directeur", "ProLink"
    users_data.append((f"admin2@prolink.ci", PWD_ADMIN, "Admin ProLink 2", "ADMIN",
                        True, True, "+225 07 00 00 02", datetime.now()))

    # 300 clients
    used_emails = set()
    for i in range(1, 301):
        fn, ln = rnd_name()
        email = f"client{i:04d}@prolink.ci"
        city, country, prefix = random.choice(CITIES_COUNTRIES)
        phone = rnd_phone(prefix)
        users_data.append((email, PWD_CLIENT, f"{fn} {ln}", "CLIENT",
                           True, random.random() > 0.1, phone, rnd_date(400)))

    # 700 providers
    for i in range(1, 701):
        fn, ln = rnd_name()
        email = f"provider{i:04d}@prolink.ci"
        city, country, prefix = random.choice(CITIES_COUNTRIES)
        phone = rnd_phone(prefix)
        users_data.append((email, PWD_PROVIDER, f"{fn} {ln}", "PROVIDER",
                           True, random.random() > 0.05, phone, rnd_date(500)))

    inserted = execute_values(cur, """
        INSERT INTO users (email, password_hash, full_name, role, is_active, email_verified, phone, created_at)
        VALUES %s
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, role
    """, users_data, fetch=True)

    # Build lookup
    uid_map = {r["email"]: r["id"] for r in inserted}

    # Also fetch existing users we may have skipped
    cur.execute("SELECT id, email, role FROM users WHERE email LIKE 'client%@prolink.ci' OR email LIKE 'provider%@prolink.ci' OR email LIKE 'admin%@prolink.ci'")
    for r in cur.fetchall():
        uid_map[r["email"]] = r["id"]

    clients  = [(uid_map[e], e) for (e,ph,fn,role,a,v,p,d) in users_data if role=="CLIENT" and e in uid_map]
    providers= [(uid_map[e], e) for (e,ph,fn,role,a,v,p,d) in users_data if role=="PROVIDER" and e in uid_map]

    print(f"    {len(clients)} clients, {len(providers)} prestataires inseres/existants")
    return clients, providers, uid_map


def seed_provider_profiles(cur, providers, subcat_map, subcat_skills):
    print("\n[4/14] Profils prestataires...")
    all_subcat_names = list(subcat_map.keys())
    rows = []
    for user_id, email in providers:
        subcat_name = random.choice(all_subcat_names)
        sc_id = subcat_map[subcat_name]
        skills = subcat_skills.get(sc_id, ["Communication","Gestion de projet"])
        chosen_skills = random.sample(skills, min(random.randint(3,6), len(skills)))

        titles_list = PROVIDER_TITLES.get(subcat_name, ["Consultant","Expert","Professionnel"])
        title = random.choice(titles_list)

        years = random.randint(2,18)
        city, country, _ = random.choice(CITIES_COUNTRIES)
        nb = random.randint(5,120)
        bio = random.choice(BIO_TEMPLATES).format(
            title=title, years=years, domain=subcat_name.lower(),
            nb=nb, city=city
        )
        rate = random.choice([5000,8000,10000,12000,15000,18000,20000,25000,30000,35000,40000,50000,60000,80000])
        rating = round(random.uniform(3.5, 5.0), 1)
        total_reviews = random.randint(0, 80)
        langs = random.sample(LANGUAGES, random.randint(1,3))
        certs_list = random.sample(["PMP","AWS","Google Analytics","HubSpot","OHADA","ISO 27001","CFA","ACCA","CIMA","Cisco","Oracle"], random.randint(0,3))
        v_status = random.choices(["verified","pending","under_review"], weights=[70,20,10])[0]
        exp_rate = f"{random.randint(85,100)}%"
        member_since = rnd_date(1000).strftime("%Y-%m")

        rows.append((
            str(user_id), title, bio, json.dumps(chosen_skills),
            years, float(rate), city, country, str(sc_id),
            random.random() > 0.15, rating, total_reviews,
            v_status, random.random() > 0.7,
            json.dumps(langs), json.dumps(certs_list),
            "< 24 heures" if random.random() > 0.3 else "< 4 heures",
            exp_rate, member_since,
            f"{fn} {ln}" if False else None,  # full_name handled separately
            rnd_date(500), datetime.now()
        ))

    execute_values(cur, """
        INSERT INTO provider_profiles
            (user_id, title, bio, skills, experience_years, hourly_rate,
             city, country, subcategory_id, is_available, rating, total_reviews,
             verification_status, requires_certificate,
             languages, certifications, response_time, completion_rate, member_since,
             full_name, created_at, updated_at)
        VALUES %s
        ON CONFLICT (user_id) DO NOTHING
    """, rows)
    print(f"    {len(rows)} profils prestataires")

    # Update full_name separately using a join
    cur.execute("""
        UPDATE provider_profiles pp
        SET full_name = u.full_name
        FROM users u
        WHERE CAST(pp.user_id AS INTEGER) = u.id AND pp.full_name IS NULL
    """)


def seed_client_profiles(cur, clients):
    print("\n[5/14] Profils clients...")
    rows = []
    for user_id, email in clients:
        city, country, _ = random.choice(CITIES_COUNTRIES)
        rows.append((str(user_id), "Client sur ProLink Enterprise.", city, country, rnd_date(400), datetime.now()))

    execute_values(cur, """
        INSERT INTO client_profiles (user_id, bio, city, country, created_at, updated_at)
        VALUES %s ON CONFLICT (user_id) DO NOTHING
    """, rows)
    print(f"    {len(rows)} profils clients")


def seed_user_documents(cur, clients, providers, uid_map):
    print("\n[6/14] Documents d'identite (CNI/Passeport)...")
    rows = []
    all_users = clients + providers

    for user_id, email in all_users:
        # CNI obligatoire pour tous
        status = random.choices(["verified","pending","rejected"], weights=[65,30,5])[0]
        rows.append((
            str(user_id), "CNI",
            f"/uploads/documents/cni/{user_id:06d}_cni.pdf",
            status,
            rnd_date(300),
            rnd_date(30) if status == "verified" else None,
            "admin" if status == "verified" else None
        ))
        # Passeport ou carte de resident pour 30%
        if random.random() < 0.30:
            doc_type = random.choice(["Passeport","Carte de resident","Permis de conduire"])
            rows.append((
                str(user_id), doc_type,
                f"/uploads/documents/identite/{user_id:06d}_{doc_type.lower().replace(' ','_')}.pdf",
                random.choices(["verified","pending"], weights=[50,50])[0],
                rnd_date(200), None, None
            ))

    execute_values(cur, """
        INSERT INTO user_documents (user_id, document_type, document_url, verification_status, uploaded_at, verified_at, verified_by)
        VALUES %s ON CONFLICT DO NOTHING
    """, rows)
    print(f"    {len(rows)} documents d'identite")


def seed_verification_documents(cur, providers):
    print("\n[7/14] Documents de verification (diplomes/certificats)...")
    rows = []
    diploma_titles = [
        "Licence en Informatique","Master Informatique","BTS Developpement Web",
        "Master Finance","Licence Comptabilite","BTS Commerce","Master Marketing",
        "Licence Droit","Master Management","Diplome d'Ingenieur","MBA",
        "Licence Sciences de Gestion","Master Ressources Humaines","DUT Informatique",
        "Master Data Science","Licence Design","BTS Communication",
        "Master Architecture","Licence Sciences Medicales","Diplome d'Architecte",
    ]
    cert_names = [
        "AWS Certified Developer","Google Analytics Certified","HubSpot Marketing",
        "PMP (Project Management)","Cisco CCNA","Oracle Database","OHADA Expert",
        "ISO 27001 Lead Auditor","Google Cloud Professional","Facebook Blueprint",
        "Microsoft Azure Fundamentals","Scrum Master","Six Sigma Green Belt",
        "CFA Level I","ACCA Fundamentals","CompTIA Security+","Certified Ethical Hacker",
    ]
    universities = [
        "Universite Felix Houphouet-Boigny","Universite Cheikh Anta Diop",
        "Universite de Ouagadougou","Universite de Bamako","University of Ghana",
        "Universite de Lome","Universite d'Abomey-Calavi","INP-HB Yamoussoukro",
        "ESMT Dakar","ISCAE Abidjan","Universite Paris-Dauphine (Antenne Afrique)",
        "CESAG Dakar","HEC Abidjan","ESGIS Lome","UGBMB Cotonou",
    ]

    for user_id, email in providers:
        # 1-2 diplomes
        nb_diplomas = random.randint(1,2)
        for n in range(nb_diplomas):
            diploma = random.choice(diploma_titles)
            uni = random.choice(universities)
            year = random.randint(2005,2022)
            status = random.choices(["verified","pending","under_review"], weights=[60,30,10])[0]
            ocr = json.dumps({
                "nom": diploma, "etablissement": uni, "annee": year,
                "mention": random.choice(["Bien","Tres Bien","Assez Bien","Passable"])
            })
            rows.append((
                str(user_id), "Diplome universitaire",
                f"{diploma} - {uni} ({year})",
                f"/uploads/diplomes/{user_id:06d}_diplome_{n+1}.pdf",
                status, ocr,
                round(random.uniform(0.75,0.99),2),
                None,
                rnd_date(400),
                rnd_date(60) if status == "verified" else None
            ))

        # 1-3 certificats professionnels
        nb_certs = random.randint(1,3)
        chosen_certs = random.sample(cert_names, min(nb_certs, len(cert_names)))
        for i, cert in enumerate(chosen_certs):
            status = random.choices(["verified","pending"], weights=[70,30])[0]
            rows.append((
                str(user_id), "Certificat professionnel",
                cert,
                f"/uploads/certificats/{user_id:06d}_cert_{i+1}.pdf",
                status,
                json.dumps({"certification": cert, "organisme": random.choice(["AWS","Google","Microsoft","PMP Institute","OHADA","Cisco","Oracle"])}),
                round(random.uniform(0.80,0.99),2),
                None,
                rnd_date(300),
                rnd_date(30) if status == "verified" else None
            ))

    # Batch insert
    for i in range(0, len(rows), 500):
        execute_values(cur, """
            INSERT INTO verification_documents
                (user_id, document_type, document_name, file_url, verification_status,
                 ocr_data, confidence_score, rejection_reason, uploaded_at, verified_at)
            VALUES %s ON CONFLICT DO NOTHING
        """, rows[i:i+500])

    print(f"    {len(rows)} documents de verification")


def seed_missions(cur, clients):
    print("\n[8/14] Missions...")
    categories = [name for name,_,_ in CATEGORIES_DATA]
    statuses = ["open","open","open","in_progress","in_progress","completed","completed","cancelled","pending"]
    schedules = ["full_time","part_time","flexible"]
    rows = []
    mission_ids = []

    for uid, email in clients:
        # Each client publishes 1-3 missions
        nb = random.randint(1,3)
        for _ in range(nb):
            mid = str(uuid.uuid4())
            title = rnd_mission_title(categories)
            cat = random.choice(categories)
            budget = random.choice([80000,120000,150000,200000,250000,300000,350000,400000,500000,600000,750000,900000,1200000])
            status = random.choice(statuses)
            deadline = rnd_future_date(180).strftime("%Y-%m-%d")
            city, country, _ = random.choice(CITIES_COUNTRIES)
            location = f"{city}, {country}" if random.random() > 0.3 else "Remote"
            schedule = random.choice(schedules)
            desc = random.choice(MISSION_DESCS)
            created = rnd_date(300)
            rows.append((
                mid, title, desc, cat, float(budget),
                deadline, location, schedule, status,
                str(uid), None, 0, created, datetime.now()
            ))
            mission_ids.append((mid, str(uid), status, cat))

    execute_values(cur, """
        INSERT INTO missions
            (id, title, description, category, budget, deadline, location,
             work_schedule, status, client_id, provider_id, progress, created_at, updated_at)
        VALUES %s ON CONFLICT (id) DO NOTHING
    """, rows)
    print(f"    {len(rows)} missions")
    return mission_ids


def seed_proposals(cur, providers, mission_ids):
    print("\n[9/14] Propositions...")
    open_missions = [(mid,cid,cat) for mid,cid,status,cat in mission_ids if status in ("open","in_progress","pending")]
    rows = []
    provider_list = list(providers)

    for mid, client_id, cat in open_missions:
        nb_props = random.randint(1,5)
        chosen = random.sample(provider_list, min(nb_props, len(provider_list)))
        for pid, pemail in chosen:
            if str(pid) == client_id:
                continue
            prop_id = str(uuid.uuid4())
            amount = random.choice([50000,80000,100000,150000,200000,250000,300000,400000,500000,600000,800000])
            duration = random.choice(["1 semaine","2 semaines","1 mois","2 mois","3 mois","6 mois"])
            msg = random.choice([
                "Bonjour, je suis tres interesse par votre projet. Fort de mon experience, je peux livrer dans les delais.",
                "Votre mission correspond parfaitement a mon profil. J'ai realise des projets similaires avec succes.",
                "Je souhaite postuler pour cette mission. Mon approche sera rigoureuse et orientee resultat.",
                "Experimente dans ce domaine, je suis disponible immediatement. Mes references parlent d'elles-memes.",
                "Ce projet m'interesse beaucoup. Je propose une approche methodique et un suivi regulier.",
            ])
            status = random.choices(["pending","accepted","refused","withdrawn"], weights=[50,30,15,5])[0]
            rows.append((
                prop_id, mid, str(pid), float(amount), duration, msg, status,
                rnd_date(200), datetime.now()
            ))

    execute_values(cur, """
        INSERT INTO mission_proposals
            (id, mission_id, provider_id, amount, duration, message, status, created_at, updated_at)
        VALUES %s ON CONFLICT (id) DO NOTHING
    """, rows)
    print(f"    {len(rows)} propositions")
    return rows


def seed_reviews(cur, providers, clients, mission_ids):
    print("\n[10/14] Avis et notes...")
    completed = [(mid,cid) for mid,cid,status,cat in mission_ids if status == "completed"]
    client_ids = [str(uid) for uid,_ in clients]
    provider_ids = [str(uid) for uid,_ in providers]
    rows = []

    for mid, client_id in completed:
        if not provider_ids:
            break
        provider_id = random.choice(provider_ids)
        if provider_id == client_id:
            continue
        rating = random.choices([3,4,5,5,5], weights=[5,20,40,25,10])[0]
        comment = random.choice(REVIEW_COMMENTS)
        service_type = random.choice([name for name,_,_ in CATEGORIES_DATA])
        rows.append((
            provider_id, client_id, rating, comment, service_type,
            True, rnd_date(200), datetime.now()
        ))

    # Also add standalone reviews (not tied to missions)
    for _ in range(200):
        if len(provider_ids) < 2 or len(client_ids) < 2:
            break
        provider_id = random.choice(provider_ids)
        client_id = random.choice(client_ids)
        if provider_id == client_id:
            continue
        rating = random.choices([2,3,4,5,5], weights=[3,10,30,40,17])[0]
        service_type = random.choice([name for name,_,_ in CATEGORIES_DATA])
        rows.append((
            provider_id, client_id, rating,
            random.choice(REVIEW_COMMENTS), service_type,
            random.random() > 0.1, rnd_date(500), datetime.now()
        ))

    execute_values(cur, """
        INSERT INTO reviews (provider_id, client_id, rating, comment, service_type, is_verified, created_at, updated_at)
        VALUES %s ON CONFLICT DO NOTHING
    """, rows)

    # Update provider ratings
    cur.execute("""
        UPDATE provider_profiles pp
        SET rating = sub.avg_r, total_reviews = sub.cnt
        FROM (
            SELECT provider_id, ROUND(AVG(rating)::numeric, 1) as avg_r, COUNT(*) as cnt
            FROM reviews GROUP BY provider_id
        ) sub
        WHERE pp.user_id = sub.provider_id
    """)
    print(f"    {len(rows)} avis")


def seed_subscriptions(cur, providers, plan_ids):
    print("\n[11/14] Abonnements...")
    sub_rows = []
    pay_rows = []
    plan_names = list(plan_ids.keys())

    for uid, email in providers:
        if random.random() < 0.65:  # 65% ont un abonnement
            plan_name = random.choices(plan_names, weights=[40,40,20])[0]
            plan_id = plan_ids[plan_name]
            price = [0,45000,95000][plan_names.index(plan_name)]
            start = rnd_date(90)
            end   = start + timedelta(days=30)
            status = "active" if end > datetime.now() else "expired"
            if status == "expired" and random.random() > 0.5:
                # Renouvele
                start = datetime.now() - timedelta(days=random.randint(1,25))
                end   = start + timedelta(days=30)
                status = "active"

            sub_rows.append((str(uid), plan_id, status, start, end, None, start, datetime.now()))
            if price > 0:
                tx_id = f"TXN-{uuid.uuid4().hex[:12].upper()}"
                pm = random.choice(["mtn_money","orange_money","wave","bank_transfer"])
                pay_rows.append((str(uid), 1, float(price), "XOF", pm, "completed", tx_id, None, start, start))

    if sub_rows:
        inserted = execute_values(cur, """
            INSERT INTO subscriptions (user_id, plan_id, status, start_date, end_date, cancelled_at, created_at, updated_at)
            VALUES %s RETURNING id
        """, sub_rows, fetch=True)

        if pay_rows and inserted:
            # Associate payment with subscription
            for i, pay in enumerate(pay_rows[:len(inserted)]):
                sub_id = inserted[min(i, len(inserted)-1)]["id"]
                cur.execute("""
                    INSERT INTO payments (user_id, subscription_id, amount, currency, payment_method, status, transaction_id, failure_reason, created_at, completed_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING
                """, (pay[0], sub_id, pay[2], pay[3], pay[4], pay[5], pay[6], pay[7], pay[8], pay[9]))

    print(f"    {len(sub_rows)} abonnements, {len(pay_rows)} paiements")


def seed_notifications(cur, clients, providers):
    print("\n[12/14] Notifications...")
    all_users = clients + providers
    rows = []
    for uid, email in all_users:
        nb = random.randint(2, 8)
        for _ in range(nb):
            ntype, title, msg = random.choice(NOTIF_TEMPLATES)
            rows.append((
                str(uid), ntype, title, msg,
                random.random() > 0.4, None, None, rnd_date(60)
            ))

    for i in range(0, len(rows), 500):
        execute_values(cur, """
            INSERT INTO notifications (user_id, notification_type, title, message, is_read, action_url, extra, created_at)
            VALUES %s ON CONFLICT DO NOTHING
        """, rows[i:i+500])
    print(f"    {len(rows)} notifications")


def seed_conversations(cur, clients, providers):
    print("\n[13/14] Conversations et messages...")
    conv_rows = []
    msg_rows  = []

    provider_list = list(providers)
    client_list   = list(clients)

    nb_convs = min(400, len(client_list) * 2)
    pairs_used = set()

    for _ in range(nb_convs):
        client_id = str(random.choice(client_list)[0])
        provider_id = str(random.choice(provider_list)[0])
        pair = (client_id, provider_id)
        if pair in pairs_used:
            continue
        pairs_used.add(pair)

        last_msg = random.choice(MESSAGES)
        last_at  = rnd_date(120)
        subject  = random.choice(["Proposition de mission","Demande de devis","Collaboration projet","Question sur vos services","Suivi mission"])

        cur.execute("""
            INSERT INTO conversations (participant1_id, participant2_id, subject, last_message, last_message_at, created_at)
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT DO NOTHING RETURNING id
        """, (client_id, provider_id, subject, last_msg, last_at, last_at))
        r = cur.fetchone()
        if not r:
            continue
        conv_id = r["id"]

        # 4-12 messages in this conversation
        nb_msgs = random.randint(4, 12)
        msg_time = last_at - timedelta(days=random.randint(1,10))
        for j in range(nb_msgs):
            sender = client_id if j % 2 == 0 else provider_id
            content = random.choice(MESSAGES)
            is_read = j < nb_msgs - random.randint(0,2)
            msg_rows.append((conv_id, sender, content, "text", is_read, msg_time + timedelta(hours=j*2)))

    if msg_rows:
        for i in range(0, len(msg_rows), 500):
            execute_values(cur, """
                INSERT INTO chat_messages (conversation_id, sender_id, content, message_type, is_read, created_at)
                VALUES %s ON CONFLICT DO NOTHING
            """, msg_rows[i:i+500])

    print(f"    {len(pairs_used)} conversations, {len(msg_rows)} messages")


def seed_posts(cur, providers):
    print("\n[14/14] Publications portfolio...")
    categories_list = [name for name,_,_ in CATEGORIES_DATA]
    post_titles = [
        "Refonte complete d'une plateforme e-commerce en {tech}",
        "Dashboard analytique pour entreprise agroalimentaire",
        "Application mobile de livraison en temps reel",
        "Identite visuelle pour startup fintech",
        "Integration paiement mobile Multi-operateurs",
        "Systeme de gestion RH complet OHADA",
        "Campagne marketing digital - +200% de visibilite",
        "Architecture microservices pour application SaaS",
        "Formation equipe IT sur cybersecurite",
        "Site institutionnel ONG humanitaire",
        "Audit et optimisation SEO - x3 trafic organique",
        "Plan comptable et bilan annuel groupe industriel",
        "Application de tele-consultation medicale",
        "Systeme de supervision IoT pour agriculture",
        "Plateforme e-learning pour universite africaine",
    ]
    post_contents = [
        "Ce projet m'a permis de mettre en oeuvre mes competences et de delivrer une solution de haute qualite adaptee au contexte africain.",
        "Mission realisee avec succes. Le client a exprime une entiere satisfaction. Technologies modernes et approche agile.",
        "Un beau defi technique releve en equipe. Le resultat a depasse les attentes initiales du client.",
        "Projet realise en respectant les contraintes budgetaires et les delais convenus. 100% de satisfaction client.",
        "Une experience enrichissante qui m'a permis de consolider mon expertise et d'apporter une vraie valeur ajoutee.",
    ]
    rows = []
    provider_sample = random.sample(list(providers), min(300, len(providers)))
    for uid, email in provider_sample:
        nb = random.randint(1, 4)
        for _ in range(nb):
            tech = random.choice(["React","Flutter","Python","Figma","Node.js","Django","AWS","Docker"])
            title = random.choice(post_titles).format(tech=tech)
            content = random.choice(post_contents)
            cat = random.choice(categories_list)
            tags = random.sample(["Web","Mobile","IA","Design","Finance","Marketing","DevOps","Cloud","Securite","Formation"], random.randint(2,4))
            rows.append((
                str(uid), title, content, cat, json.dumps(tags),
                random.randint(0,50), random.randint(0,10),
                rnd_date(400), datetime.now()
            ))

    for i in range(0, len(rows), 500):
        execute_values(cur, """
            INSERT INTO posts (provider_id, title, content, category, tags, likes_count, comments_count, created_at, updated_at)
            VALUES %s ON CONFLICT DO NOTHING
        """, rows[i:i+500])
    print(f"    {len(rows)} publications portfolio")


# ──────────────────────────────────────────────────────────────────
#  ENTRY POINT
# ──────────────────────────────────────────────────────────────────

def main():
    print("=" * 70)
    print("  ProLink Enterprise - Generation massive de donnees de test")
    print("=" * 70)

    try:
        conn = psycopg2.connect(DB_URL)
        conn.autocommit = False
        cur  = conn.cursor(cursor_factory=RealDictCursor)
        print("\n[OK] Connexion PostgreSQL etablie")
    except Exception as e:
        print(f"[ERREUR] Connexion : {e}")
        sys.exit(1)

    try:
        cat_ids, subcat_map, subcat_skills = seed_categories(cur)
        conn.commit()

        plan_ids = seed_plans(cur)
        conn.commit()

        clients, providers, uid_map = seed_users(cur, subcat_map)
        conn.commit()

        seed_provider_profiles(cur, providers, subcat_map, subcat_skills)
        conn.commit()

        seed_client_profiles(cur, clients)
        conn.commit()

        seed_user_documents(cur, clients, providers, uid_map)
        conn.commit()

        seed_verification_documents(cur, providers)
        conn.commit()

        mission_ids = seed_missions(cur, clients)
        conn.commit()

        seed_proposals(cur, providers, mission_ids)
        conn.commit()

        seed_reviews(cur, providers, clients, mission_ids)
        conn.commit()

        seed_subscriptions(cur, providers, plan_ids)
        conn.commit()

        seed_notifications(cur, clients, providers)
        conn.commit()

        seed_conversations(cur, clients, providers)
        conn.commit()

        seed_posts(cur, providers)
        conn.commit()

    except Exception as e:
        conn.rollback()
        import traceback
        print(f"\n[ERREUR CRITIQUE] {e}")
        traceback.print_exc()
        sys.exit(1)
    finally:
        cur.close()
        conn.close()

    # ── Summary ─────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("  GENERATION TERMINEE AVEC SUCCES")
    print("=" * 70)

    conn2 = psycopg2.connect(DB_URL)
    cur2  = conn2.cursor()
    for table in ["users","provider_profiles","client_profiles","user_documents",
                  "verification_documents","missions","mission_proposals",
                  "reviews","subscriptions","payments","notifications",
                  "conversations","chat_messages","posts","categories","subcategories","plans"]:
        cur2.execute(f"SELECT COUNT(*) FROM {table}")
        count = cur2.fetchone()[0]
        print(f"    {table:<30} {count:>6} enregistrements")
    cur2.close()
    conn2.close()

    print("\n" + "=" * 70)
    print("  COMPTES DE TEST (echantillon)")
    print("=" * 70)
    print()
    print("  ADMINS:")
    print("    admin@prolink.ci          | Admin2026!")
    print("    admin2@prolink.ci         | Admin2026!")
    print()
    print("  CLIENTS (client0001 a client0300):")
    print("    client0001@prolink.ci     | Client2026!")
    print("    client0042@prolink.ci     | Client2026!")
    print("    client0150@prolink.ci     | Client2026!")
    print()
    print("  PRESTATAIRES (provider0001 a provider0700):")
    print("    provider0001@prolink.ci   | Provider2026!")
    print("    provider0100@prolink.ci   | Provider2026!")
    print("    provider0500@prolink.ci   | Provider2026!")
    print()
    print("  URL: http://localhost:3000/login")
    print()


if __name__ == "__main__":
    main()
