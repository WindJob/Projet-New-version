# 🧪 Guide Complet des Tests Unitaires

## 🎯 Vue d'ensemble

Ce guide vous explique comment tester chaque microservice de la plateforme.

## 📦 Installation des Outils de Test

### Installer pytest et dépendances

```bash
# Activer l'environnement virtuel
# Windows: .\venv\Scripts\Activate.ps1
# Linux/Mac: source venv/bin/activate

# Installer pytest
pip install pytest pytest-cov pytest-asyncio httpx

# Ou utiliser requirements-test.txt
pip install -r requirements-test.txt
```

### requirements-test.txt

```txt
pytest==7.4.3
pytest-cov==4.1.0
pytest-asyncio==0.21.1
httpx==0.26.0
faker==21.0.0
```

## 🏗️ Structure des Tests

Chaque microservice a son fichier de tests :

```
auth-service/
├── main.py
├── models.py
├── tests.py              ← Tests unitaires
└── requirements.txt

user-service/
├── main.py
├── models.py
├── tests.py              ← Tests unitaires
└── requirements.txt
```

## 🚀 Exécuter les Tests

### Tous les tests

```bash
# Depuis la racine du projet
pytest --cov=. --cov-report=html
```

### Tests d'un service spécifique

```bash
# Auth Service
pytest auth-service/tests.py -v

# User Service
pytest user-service/tests.py -v

# Category Service
pytest category-service/tests.py -v
```

### Tests avec couverture de code

```bash
# Avec rapport de couverture
pytest --cov=auth-service --cov-report=term-missing

# Rapport HTML
pytest --cov=. --cov-report=html
# Ouvrir : htmlcov/index.html
```

## 📝 Exemples de Tests par Service

### 1. Auth Service

```python
# auth-service/tests.py

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_register():
    """Test d'inscription"""
    user_data = {
        "email": "test@example.com",
        "password": "Test123!",
        "full_name": "Jean Test"
    }
    
    response = client.post("/register", json=user_data)
    
    assert response.status_code == 200
    assert response.json()["email"] == user_data["email"]

def test_login():
    """Test de connexion"""
    # D'abord inscrire
    client.post("/register", json={
        "email": "login@test.com",
        "password": "Test123!",
        "full_name": "Jean Login"
    })
    
    # Puis connecter
    response = client.post("/login", json={
        "email": "login@test.com",
        "password": "Test123!"
    })
    
    assert response.status_code == 200
    assert "access_token" in response.json()
```

### 2. User Service

```python
# user-service/tests.py

def test_create_provider_profile():
    """Test création profil prestataire"""
    profile_data = {
        "user_id": "1",
        "bio": "Plombier professionnel",
        "skills": ["Plomberie", "Réparation"],
        "experience_years": 10,
        "hourly_rate": 50.0,
        "city": "Paris"
    }
    
    response = client.post("/providers", json=profile_data)
    
    assert response.status_code == 200
    assert response.json()["city"] == "Paris"

def test_search_providers():
    """Test recherche prestataires"""
    response = client.get("/search/providers?city=Paris")
    
    assert response.status_code == 200
    assert isinstance(response.json(), list)
```

### 3. Category Service

```python
# category-service/tests.py

def test_list_categories():
    """Test liste catégories"""
    response = client.get("/categories")
    
    assert response.status_code == 200
    categories = response.json()
    assert len(categories) > 0

def test_get_category_tree():
    """Test arborescence complète"""
    response = client.get("/tree")
    
    assert response.status_code == 200
    tree = response.json()
    assert isinstance(tree, list)
```

### 4. Content Service

```python
# content-service/tests.py

def test_create_post():
    """Test création publication"""
    post_data = {
        "provider_id": "1",
        "title": "Mon projet",
        "content": "Description du projet",
        "category": "Plomberie"
    }
    
    response = client.post("/posts", json=post_data)
    
    assert response.status_code == 200
    assert response.json()["title"] == post_data["title"]

def test_like_post():
    """Test like d'une publication"""
    response = client.post("/posts/1/like", json={"user_id": "2"})
    
    assert response.status_code == 200
```

### 5. Review Service

```python
# review-service/tests.py

def test_create_review():
    """Test création avis"""
    review_data = {
        "provider_id": "1",
        "client_id": "2",
        "rating": 5,
        "comment": "Excellent travail !",
        "service_type": "Rénovation"
    }
    
    response = client.post("/reviews", json=review_data)
    
    assert response.status_code == 200
    assert response.json()["rating"] == 5

def test_get_provider_rating():
    """Test note moyenne prestataire"""
    response = client.get("/providers/1/rating")
    
    assert response.status_code == 200
    assert "average_rating" in response.json()
```

### 6. Payment Service

```python
# payment-service/tests.py

def test_list_plans():
    """Test liste des forfaits"""
    response = client.get("/plans")
    
    assert response.status_code == 200
    plans = response.json()
    assert len(plans) == 4  # Standard, Basic, Medium, Premium

def test_create_subscription():
    """Test création abonnement"""
    sub_data = {
        "user_id": "1",
        "plan_id": "2",  # Basic
        "payment_method": "card"
    }
    
    response = client.post("/subscriptions", json=sub_data)
    
    assert response.status_code == 200
```

## 🔧 Mocking JWT pour les Tests

Pour tester les endpoints protégés :

```python
import jwt
from datetime import datetime, timedelta

def create_test_token(user_id: str, role: str) -> str:
    """Crée un token JWT pour les tests"""
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=1)
    }
    return jwt.encode(payload, "test-secret-key", algorithm="HS256")

# Utilisation dans un test
def test_protected_endpoint():
    token = create_test_token("1", "client")
    headers = {"Authorization": f"Bearer {token}"}
    
    response = client.get("/protected-route", headers=headers)
    
    assert response.status_code == 200
```

## 📊 Couverture de Code

### Générer un rapport

```bash
# Rapport dans le terminal
pytest --cov=. --cov-report=term-missing

# Rapport HTML
pytest --cov=. --cov-report=html
# Ouvrir le fichier : htmlcov/index.html

# Rapport XML (pour CI/CD)
pytest --cov=. --cov-report=xml
```

### Objectifs de couverture

| Service | Objectif | Status |
|---------|----------|--------|
| Auth Service | 90% | ✅ |
| User Service | 85% | ⏳ |
| Category Service | 85% | ⏳ |
| Content Service | 80% | ⏳ |
| Messaging Service | 85% | ⏳ |
| Review Service | 85% | ⏳ |
| Payment Service | 90% | ⏳ |
| Verification AI | 75% | ⏳ |
| Chatbot AI | 70% | ⏳ |
| Notification | 80% | ⏳ |

## 🧪 Tests d'Intégration

### Tester avec une vraie base de données

```python
@pytest.fixture
def test_db():
    """Fixture pour base de données de test"""
    # Créer la DB
    engine = create_engine("postgresql://localhost/test_db")
    Base.metadata.create_all(engine)
    yield
    # Nettoyer la DB
    Base.metadata.drop_all(engine)

def test_integration(test_db):
    """Test d'intégration"""
    # Tester avec une vraie DB PostgreSQL
    pass
```

## 🚀 Tests de Performance

### Utiliser locust pour les tests de charge

```bash
pip install locust
```

```python
# locustfile.py
from locust import HttpUser, task

class PlatformUser(HttpUser):
    @task
    def get_providers(self):
        self.client.get("/providers")
    
    @task
    def get_categories(self):
        self.client.get("/categories")
```

```bash
# Lancer locust
locust -f locustfile.py --host=http://localhost:8000
```

## 🔄 Tests dans Docker

### Exécuter les tests dans un conteneur

```bash
docker-compose run --rm auth-service pytest tests.py -v
```

### Fichier docker-compose.test.yml

```yaml
version: '3.8'

services:
  test-runner:
    build: .
    command: pytest --cov=. --cov-report=xml
    volumes:
      - ./coverage:/app/coverage
```

## 📁 Fichiers de Configuration

### pytest.ini

```ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*
addopts = 
    -v
    --strict-markers
    --cov=.
    --cov-report=html
    --cov-report=term-missing
```

### .coveragerc

```ini
[run]
source = .
omit = 
    */tests/*
    */venv/*
    */__pycache__/*
    */site-packages/*

[report]
precision = 2
exclude_lines = 
    pragma: no cover
    def __repr__
    raise AssertionError
    raise NotImplementedError
```

## 🎯 Bonnes Pratiques

### 1. Nommage des tests

```python
# ✅ Bon
def test_register_success():
def test_register_duplicate_email():
def test_login_wrong_password():

# ❌ À éviter
def test1():
def test_register_1():
```

### 2. Utilisation de fixtures

```python
@pytest.fixture
def sample_user():
    return {
        "email": "test@example.com",
        "password": "Test123!",
        "full_name": "Jean Test"
    }

def test_register(sample_user):
    response = client.post("/register", json=sample_user)
    assert response.status_code == 200
```

### 3. Tests indépendants

```python
# ✅ Bon - Chaque test est indépendant
def test_create_user():
    # Crée ses propres données
    pass

def test_delete_user():
    # Crée ses propres données
    pass

# ❌ À éviter - Tests dépendants
def test_create_user():
    global user_id
    # ...

def test_delete_user():
    # Utilise user_id du test précédent
    # ...
```

### 4. Mocking des services externes

```python
from unittest.mock import patch, MagicMock

@patch('services.email_service.send_email')
def test_register_sends_email(mock_send):
    mock_send.return_value = True
    
    response = client.post("/register", json=user_data)
    
    assert response.status_code == 200
    mock_send.assert_called_once()
```

## 📊 Rapport de Tests

### Exemple de sortie pytest

```
============================= test session starts ==============================
collected 15 items

auth-service/tests.py::test_register_success PASSED                      [  6%]
auth-service/tests.py::test_login_success PASSED                         [ 13%]
user-service/tests.py::test_create_provider PASSED                       [ 20%]

---------- coverage: platform win32, python 3.11.0 -----------
Name                    Stmts   Miss  Cover
-------------------------------------------
auth-service/main.py      150     15    90%
user-service/main.py      180     27    85%
-------------------------------------------
TOTAL                     330     42    87%

========================= 15 passed in 2.34s =============================
```

## 🐛 Dépannage

### Erreur : ModuleNotFoundError

```bash
# Solution
pip install pytest pytest-cov
```

### Erreur : Imports circulaires

```python
# Solution : Importer dans les fonctions
def test_something():
    from main import app
    # ...
```

### Tests trop lents

```bash
# Utiliser xdist pour paralléliser
pip install pytest-xdist
pytest -n auto  # Utilise tous les coeurs CPU
```

## ✨ Résumé

Après avoir suivi ce guide :

✅ Vous avez des tests pour chaque microservice  
✅ La couverture de code est > 80%  
✅ Les tests sont exécutés automatiquement  
✅ Les régressions sont détectées rapidement  
✅ La qualité du code est garantie  

**Les tests sont essentiels pour une plateforme professionnelle !** 🎉

---

📖 **Aller plus loin :**
- [Documentation pytest](https://docs.pytest.org/)
- [FastAPI Testing](https://fastapi.tiangolo.com/tutorial/testing/)
- [Coverage.py](https://coverage.readthedocs.io/)
