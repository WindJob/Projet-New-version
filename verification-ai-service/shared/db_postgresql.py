"""
Configuration de la base de données PostgreSQL
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# URL de connexion à la base de données
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:12032004@localhost:5432/platform_db"
)

# Ensure UTF-8 client encoding (fixes CP1252 locale issues on Windows)
if "client_encoding" not in DATABASE_URL:
    sep = "&" if "?" in DATABASE_URL else "?"
    DATABASE_URL = f"{DATABASE_URL}{sep}client_encoding=utf8"

# Création du moteur de base de données
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

# Session locale
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base déclarative
Base = declarative_base()


def get_db():
    """
    Dépendance FastAPI pour obtenir une session de base de données
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
