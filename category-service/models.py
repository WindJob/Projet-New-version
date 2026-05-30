"""
Modèles de base de données pour Category Service
"""
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import Base


class Category(Base):
    """
    Table des catégories de métiers
    """
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text)
    icon = Column(String(50), default="📁")
    parent_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    cni_only = Column(Boolean, default=False, nullable=False, server_default="false")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relation récursive pour les sous-catégories
    children = relationship("Category", backref="parent", remote_side=[id])

    def __repr__(self):
        return f"<Category(id={self.id}, name={self.name})>"


class Subcategory(Base):
    """
    Table des sous-catégories (métiers spécifiques)
    """
    __tablename__ = "subcategories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    description = Column(Text)
    requires_certificate = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relations
    category = relationship("Category", backref="subcategories")
    skills = relationship("Skill", back_populates="subcategory", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Subcategory(id={self.id}, name={self.name})>"


class Skill(Base):
    """
    Table des compétences spécifiques
    """
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    subcategory_id = Column(Integer, ForeignKey("subcategories.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relation
    subcategory = relationship("Subcategory", back_populates="skills")

    def __repr__(self):
        return f"<Skill(id={self.id}, name={self.name})>"
