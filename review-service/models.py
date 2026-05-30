"""
Modèles de base de données pour Review Service
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, UniqueConstraint
from datetime import datetime
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import Base


class Review(Base):
    """
    Table des avis clients
    """
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(String(50), nullable=False, index=True)
    client_id = Column(String(50), nullable=False, index=True)
    rating = Column(Integer, nullable=False)  # 1 à 5
    comment = Column(Text, nullable=False)
    service_type = Column(String(255), nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Contrainte unique : un client ne peut laisser qu'un seul avis par prestataire
    __table_args__ = (
        UniqueConstraint('provider_id', 'client_id', name='unique_provider_client_review'),
    )

    def __repr__(self):
        return f"<Review(id={self.id}, provider_id={self.provider_id}, rating={self.rating})>"


class ProviderRating(Base):
    """
    Table des notes moyennes des prestataires (mise en cache)
    """
    __tablename__ = "provider_ratings"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(String(50), unique=True, nullable=False, index=True)
    average_rating = Column(Float, default=0.0, nullable=False)
    total_reviews = Column(Integer, default=0, nullable=False)
    rating_breakdown_1 = Column(Integer, default=0)  # Nombre de notes de 1 étoile
    rating_breakdown_2 = Column(Integer, default=0)  # Nombre de notes de 2 étoiles
    rating_breakdown_3 = Column(Integer, default=0)  # Nombre de notes de 3 étoiles
    rating_breakdown_4 = Column(Integer, default=0)  # Nombre de notes de 4 étoiles
    rating_breakdown_5 = Column(Integer, default=0)  # Nombre de notes de 5 étoiles
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<ProviderRating(provider_id={self.provider_id}, avg={self.average_rating})>"
