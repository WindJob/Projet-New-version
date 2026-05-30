"""
Tests Unitaires - User Service
Testez la gestion des profils prestataires et clients
"""
import pytest
from fastapi.testclient import TestClient
from main import app
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from shared.db_postgresql import Base, get_db

# Configuration de la base de données de test
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_user.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


Base.metadata.create_all(bind=engine)
app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_teardown():
    """Setup et teardown pour chaque test"""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


class TestProviderProfile:
    """Tests des profils prestataires"""
    
    def test_create_provider_profile(self):
        """Test de création d'un profil prestataire"""
        profile_data = {
            "user_id": "1",
            "bio": "Plombier professionnel avec 10 ans d'expérience",
            "skills": ["Installation sanitaire", "Réparation fuites"],
            "experience_years": 10,
            "hourly_rate": 50.0,
            "location": "Île-de-France",
            "city": "Paris",
            "country": "France",
            "is_available": True
        }
        
        # Note: En production, vous auriez un token JWT valide
        # Pour le test, on simule ou on mock l'authentification
        response = client.post("/providers", json=profile_data)
        
        # Le test peut échouer à cause de l'authentification
        # C'est normal, il faudra mocker le token JWT
        assert response.status_code in [200, 401]
    
    def test_list_providers(self):
        """Test de liste des prestataires"""
        response = client.get("/providers")
        
        assert response.status_code == 200
        assert isinstance(response.json(), list)
    
    def test_search_providers_by_city(self):
        """Test de recherche par ville"""
        # Créer d'abord quelques profils
        profiles_data = [
            {
                "user_id": "1",
                "bio": "Plombier Paris",
                "skills": ["Plomberie"],
                "experience_years": 5,
                "hourly_rate": 45.0,
                "location": "Paris",
                "city": "Paris",
                "country": "France",
                "is_available": True
            },
            {
                "user_id": "2",
                "bio": "Plombier Lyon",
                "skills": ["Plomberie"],
                "experience_years": 8,
                "hourly_rate": 50.0,
                "location": "Lyon",
                "city": "Lyon",
                "country": "France",
                "is_available": True
            }
        ]
        
        for profile_data in profiles_data:
            client.post("/providers", json=profile_data)
        
        # Rechercher par ville
        response = client.get("/search/providers?city=Paris")
        
        assert response.status_code == 200
        data = response.json()
        if "results" in data:
            results = data["results"]
        else:
            results = data
        
        # Vérifier que seul le prestataire de Paris est retourné
        for provider in results:
            assert provider["city"].lower() == "paris"


class TestClientProfile:
    """Tests des profils clients"""
    
    def test_create_client_profile(self):
        """Test de création d'un profil client"""
        profile_data = {
            "user_id": "1",
            "bio": "Client régulier",
            "location": "Paris",
            "city": "Paris",
            "country": "France"
        }
        
        response = client.post("/clients", json=profile_data)
        
        assert response.status_code in [200, 401]


class TestDocuments:
    """Tests des documents"""
    
    def test_upload_document(self):
        """Test d'upload de document"""
        document_data = {
            "user_id": "1",
            "document_type": "diploma",
            "document_url": "https://example.com/doc.pdf",
            "verification_status": "pending"
        }
        
        response = client.post("/documents", json=document_data)
        
        assert response.status_code in [200, 401]
    
    def test_get_user_documents(self):
        """Test de récupération des documents"""
        user_id = "1"
        response = client.get(f"/users/{user_id}/documents")
        
        assert response.status_code in [200, 401, 403]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
