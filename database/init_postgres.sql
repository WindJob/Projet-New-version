-- ============================================
-- Script d'initialisation de la base de données
-- Platform - Marketplace de Services
-- ============================================

-- Ce script est exécuté automatiquement par SQLAlchemy
-- Les modèles sont définis dans chaque microservice

-- ============================================
-- AUTH SERVICE
-- ============================================

-- Table users (créée par SQLAlchemy depuis models.py)
-- Table sessions (créée par SQLAlchemy depuis models.py)
-- Table roles (créée par SQLAlchemy depuis models.py)

-- Données initiales pour les rôles
INSERT INTO roles (name, description, permissions, created_at)
VALUES 
    ('client', 'Client de la plateforme', 'read,write', NOW()),
    ('provider', 'Prestataire de services', 'read,write,publish', NOW()),
    ('admin', 'Administrateur de la plateforme', 'read,write,delete,manage', NOW())
ON CONFLICT (name) DO NOTHING;


-- ============================================
-- USER SERVICE
-- ============================================

-- Table provider_profiles (créée par SQLAlchemy)
-- Table client_profiles (créée par SQLAlchemy)
-- Table documents (créée par SQLAlchemy)


-- ============================================
-- CATEGORY SERVICE
-- ============================================

-- Table categories (créée par SQLAlchemy)
-- Table subcategories (créée par SQLAlchemy)
-- Table skills (créée par SQLAlchemy)

-- Catégories principales
INSERT INTO categories (id, name, description, icon, parent_id, created_at)
VALUES 
    (1, 'Bâtiment', 'Travaux du bâtiment et construction', '🏠', NULL, NOW()),
    (2, 'Informatique', 'Services informatiques et développement', '💻', NULL, NOW()),
    (3, 'Design', 'Création graphique et design', '🎨', NULL, NOW()),
    (4, 'Maison', 'Services à domicile et entretien', '🏡', NULL, NOW()),
    (5, 'Événementiel', 'Organisation d''événements', '🎉', NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- Sous-catégories Bâtiment
INSERT INTO subcategories (id, name, category_id, description, created_at)
VALUES 
    (1, 'Plombier', 1, 'Installation et réparation de plomberie', NOW()),
    (2, 'Électricien', 1, 'Installation électrique', NOW()),
    (3, 'Maçon', 1, 'Travaux de maçonnerie', NOW()),
    (4, 'Peintre', 1, 'Travaux de peinture', NOW()),
    (5, 'Couvreur', 1, 'Installation et réparation de toitures', NOW())
ON CONFLICT (id) DO NOTHING;

-- Sous-catégories Informatique
INSERT INTO subcategories (id, name, category_id, description, created_at)
VALUES 
    (6, 'Développeur Web', 2, 'Développement de sites web', NOW()),
    (7, 'Développeur Mobile', 2, 'Développement d''applications mobiles', NOW()),
    (8, 'Développeur Logiciel', 2, 'Développement de logiciels', NOW()),
    (9, 'Administrateur Réseau', 2, 'Administration de systèmes et réseaux', NOW()),
    (10, 'Data Scientist', 2, 'Analyse de données', NOW())
ON CONFLICT (id) DO NOTHING;

-- Sous-catégories Design
INSERT INTO subcategories (id, name, category_id, description, created_at)
VALUES 
    (11, 'Designer Graphique', 3, 'Création de supports visuels', NOW()),
    (12, 'Designer UX/UI', 3, 'Design d''expérience utilisateur', NOW()),
    (13, 'Photographe', 3, 'Séances photo professionnelles', NOW()),
    (14, 'Vidéaste', 3, 'Réalisation de vidéos', NOW()),
    (15, 'Illustrateur', 3, 'Création d''illustrations', NOW())
ON CONFLICT (id) DO NOTHING;

-- Compétences (exemples)
INSERT INTO skills (name, subcategory_id, created_at)
VALUES 
    -- Plombier
    ('Installation sanitaire', 1, NOW()),
    ('Réparation fuites', 1, NOW()),
    ('Débouchage canalisations', 1, NOW()),
    ('Installation chauffage', 1, NOW()),
    
    -- Électricien
    ('Tableau électrique', 2, NOW()),
    ('Mise aux normes', 2, NOW()),
    ('Dépannage électrique', 2, NOW()),
    ('Installation éclairage', 2, NOW()),
    
    -- Développeur Web
    ('HTML/CSS', 6, NOW()),
    ('JavaScript', 6, NOW()),
    ('React', 6, NOW()),
    ('Node.js', 6, NOW()),
    ('Python/Django', 6, NOW()),
    ('PHP/Symfony', 6, NOW()),
    
    -- Designer Graphique
    ('Photoshop', 11, NOW()),
    ('Illustrator', 11, NOW()),
    ('InDesign', 11, NOW()),
    ('Figma', 12, NOW()),
    ('Sketch', 12, NOW())
ON CONFLICT DO NOTHING;


-- ============================================
-- PAYMENT SERVICE
-- ============================================

-- Table plans (créée par SQLAlchemy)
-- Table subscriptions (créée par SQLAlchemy)
-- Table payments (créée par SQLAlchemy)
-- Table transactions (créée par SQLAlchemy)

-- Forfaits disponibles
INSERT INTO plans (name, description, price, currency, billing_cycle, features, is_active, created_at)
VALUES 
    ('Standard', 'Forfait gratuit de base', 0.0, 'EUR', 'monthly', 
     'Profil basique|5 publications/mois|Recherche limitée', true, NOW()),
    ('Basic', 'Forfait essentiel pour démarrer', 9.99, 'EUR', 'monthly', 
     'Profil complet|Publications illimitées|Messagerie|Support email', true, NOW()),
    ('Medium', 'Forfait recommandé pour les professionnels', 19.99, 'EUR', 'monthly', 
     'Profil premium|Publications illimitées|Messagerie prioritaire|Statistiques avancées|Badge vérifié|Support téléphonique', true, NOW()),
    ('Premium', 'Forfait ultime pour une visibilité maximale', 39.99, 'EUR', 'monthly', 
     'Profil ultra-premium|Publications illimitées|Mise en avant homepage|Chat prioritaire|Statistiques détaillées|Badge vérifié|Support 24/7|Coaching personnalisé', true, NOW())
ON CONFLICT (name) DO NOTHING;


-- ============================================
-- NOTES IMPORTANTES
-- ============================================

-- Toutes les autres tables sont créées automatiquement par SQLAlchemy
-- lors du premier démarrage de chaque microservice.

-- Les index sont également créés automatiquement sur :
-- - Les clés primaires
-- - Les champs de recherche (email, user_id, provider_id, city)
-- - Les champs de tri (created_at, updated_at)

-- Pour vérifier que les tables ont été créées :
-- \dt (dans psql)

-- Pour voir la structure d'une table :
-- \d nom_table
