"""
Modèles SQLAlchemy pour le User Service
"""
from sqlalchemy import Column, Integer, String, Boolean, Float, DateTime, Text, JSON
from datetime import datetime
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import Base


class ProviderProfile(Base):
    __tablename__ = "provider_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(255), default="")
    bio = Column(Text, default="")
    skills = Column(JSON, default=list)
    experience_years = Column(Integer, default=0)
    hourly_rate = Column(Float, default=0.0)
    location = Column(String(255), default="")
    city = Column(String(100), default="", index=True)
    country = Column(String(100), default="")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    subcategory_id = Column(String(50), default="")
    is_available = Column(Boolean, default=True)
    rating = Column(Float, default=0.0)
    total_reviews = Column(Integer, default=0)
    verification_status = Column(String(50), default="pending")
    requires_certificate = Column(Boolean, default=True)
    title = Column(String(255), default="")
    languages = Column(JSON, default=list)
    certifications = Column(JSON, default=list)
    response_time = Column(String(100), default="< 24 hours")
    completion_rate = Column(String(20), default="100%")
    member_since = Column(String(10), default="")
    avatar_url = Column(Text, default="")
    portfolio = Column(JSON, default=list)
    presentation = Column(Text, default="")
    phone = Column(String(30), default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ClientProfile(Base):
    __tablename__ = "client_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(50), unique=True, index=True, nullable=False)
    bio = Column(Text, default="")
    location = Column(String(255), default="")
    city = Column(String(100), default="")
    country = Column(String(100), default="")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Document(Base):
    __tablename__ = "user_documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(50), index=True, nullable=False)
    document_type = Column(String(50), nullable=False)
    document_url = Column(String(500), default="")
    verification_status = Column(String(50), default="pending")
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    verified_at = Column(DateTime, nullable=True)
    verified_by = Column(String(50), nullable=True)
