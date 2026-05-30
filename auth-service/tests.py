"""
Tests Unitaires - Auth Service
Testez l'authentification, l'inscription et la gestion des utilisateurs
"""
import pytest
from fastapi.testclient import TestClient
from main import app
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from shared.db_postgresql import Base, get_db
from models import User, UserRole

# Configuration de la base de données de test
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_auth.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


# Créer les tables de test
Base.metadata.create_all(bind=engine)

# Override de la dépendance get_db
app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_teardown():
    """Setup et teardown pour chaque test"""
    # Setup : créer la base de données
    Base.metadata.create_all(bind=engine)
    yield
    # Teardown : supprimer la base de données
    Base.metadata.drop_all(bind=engine)


class TestAuthRegistration:
    """Tests d'inscription"""
    
    def test_register_success(self):
        """Test d'inscription réussie"""
        user_data = {
            "email": "test@example.com",
            "password": "Test123!",
            "full_name": "Jean Test",
            "role": "client",
            "phone": "0612345678"
        }
        
        response = client.post("/register", json=user_data)
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == user_data["email"]
        assert data["full_name"] == user_data["full_name"]
        assert data["role"] == "client"
        assert "id" in data
    
    def test_register_duplicate_email(self):
        """Test d'inscription avec email déjà utilisé"""
        user_data = {
            "email": "test@example.com",
            "password": "Test123!",
            "full_name": "Jean Test"
        }
        
        # Première inscription
        client.post("/register", json=user_data)
        
        # Deuxième inscription avec même email
        response = client.post("/register", json=user_data)
        
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"]
    
    def test_register_invalid_email(self):
        """Test avec email invalide"""
        user_data = {
            "email": "invalid-email",
            "password": "Test123!",
            "full_name": "Jean Test"
        }
        
        response = client.post("/register", json=user_data)
        
        assert response.status_code == 422  # Validation error
    
    def test_register_weak_password(self):
        """Test avec mot de passe trop faible"""
        user_data = {
            "email": "test@example.com",
            "password": "123",  # Trop court
            "full_name": "Jean Test"
        }
        
        response = client.post("/register", json=user_data)
        
        # La validation dépend de votre implémentation
        # Soit FastAPI valide (422), soit vous ajoutez une validation custom
        assert response.status_code in [422, 400]


class TestAuthLogin:
    """Tests de connexion"""
    
    def test_login_success(self):
        """Test de connexion réussie"""
        # D'abord inscrire un utilisateur
        register_data = {
            "email": "login@test.com",
            "password": "Test123!",
            "full_name": "Jean Login"
        }
        client.post("/register", json=register_data)
        
        # Puis se connecter
        login_data = {
            "email": "login@test.com",
            "password": "Test123!"
        }
        response = client.post("/login", json=login_data)
        
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert "user_id" in data
    
    def test_login_wrong_password(self):
        """Test avec mauvais mot de passe"""
        # Inscrire un utilisateur
        register_data = {
            "email": "wrongpwd@test.com",
            "password": "Test123!",
            "full_name": "Jean Wrong"
        }
        client.post("/register", json=register_data)
        
        # Essayer de se connecter avec mauvais password
        login_data = {
            "email": "wrongpwd@test.com",
            "password": "WrongPassword123"
        }
        response = client.post("/login", json=login_data)
        
        assert response.status_code == 401
        assert "Invalid email or password" in response.json()["detail"]
    
    def test_login_nonexistent_user(self):
        """Test avec utilisateur inexistant"""
        login_data = {
            "email": "nonexistent@test.com",
            "password": "Test123!"
        }
        response = client.post("/login", json=login_data)
        
        assert response.status_code == 401


class TestAuthMe:
    """Tests de récupération du profil utilisateur"""
    
    def test_get_me_authenticated(self):
        """Test de récupération du profil avec authentification"""
        # S'inscrire et se connecter
        register_data = {
            "email": "me@test.com",
            "password": "Test123!",
            "full_name": "Jean Me"
        }
        client.post("/register", json=register_data)
        
        login_response = client.post("/login", json={
            "email": "me@test.com",
            "password": "Test123!"
        })
        token = login_response.json()["access_token"]
        
        # Récupérer le profil
        headers = {"Authorization": f"Bearer {token}"}
        response = client.get("/me", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "me@test.com"
        assert data["full_name"] == "Jean Me"
    
    def test_get_me_unauthenticated(self):
        """Test sans authentification"""
        response = client.get("/me")
        
        assert response.status_code == 401


class TestPasswordHashing:
    """Tests du hachage des mots de passe"""
    
    def test_password_is_hashed(self):
        """Vérifier que le mot de passe est haché en base"""
        from models import User
        from sqlalchemy.orm import Session
        
        db = TestingSessionLocal()
        
        # Créer un utilisateur directement en DB
        user = User(
            email="hash@test.com",
            password_hash="hashed_value",
            full_name="Test Hash"
        )
        db.add(user)
        db.commit()
        
        # Vérifier que le mot de passe n'est pas en clair
        assert user.password_hash != "plain_password"
        assert len(user.password_hash) > 50  # Un hash SHA-256 fait 64 caractères
        
        db.close()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
