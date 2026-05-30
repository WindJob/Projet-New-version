"""
Modèles de base de données pour Auth Service
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum as SQLEnum, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from shared.db_postgresql import Base


class UserRole(enum.Enum):
    CLIENT = "client"
    PROVIDER = "provider"
    ADMIN = "admin"


class User(Base):
    """
    Table des utilisateurs
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), default=UserRole.CLIENT, nullable=False)
    phone = Column(String(20))
    google_id = Column(String(255), nullable=True, unique=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    email_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    sessions = relationship("UserSession", back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User(id={self.id}, email={self.email})>"


class UserSession(Base):
    """
    Table des sessions utilisateur (pour blacklist JWT)
    """
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    token_hash = Column(String(255), unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    is_revoked = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relation
    user = relationship("User", back_populates="sessions")

    def __repr__(self):
        return f"<UserSession(id={self.id}, user_id={self.user_id})>"


class Role(Base):
    """
    Table des rôles et permissions
    """
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(String(255))
    permissions = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<Role(id={self.id}, name={self.name})>"


class AuditLog(Base):
    """Logs d'audit des actions admin et événements système."""
    __tablename__ = "audit_logs"

    id           = Column(Integer, primary_key=True, index=True)
    timestamp    = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    user_email   = Column(String(255), default="system", nullable=False)
    action       = Column(String(100), nullable=False, index=True)
    target       = Column(String(255), default="")
    ip_address   = Column(String(50), default="")
    status       = Column(String(20), default="success")   # success | warning | error
    sector       = Column(String(50), default="Auth")       # Auth | Modération | Paiements | …
    details      = Column(Text, default="")

    def __repr__(self):
        return f"<AuditLog(id={self.id}, action={self.action})>"


class Report(Base):
    """Signalements utilisateurs."""
    __tablename__ = "reports"

    id              = Column(Integer, primary_key=True, index=True)
    reporter_email  = Column(String(255), nullable=False)
    reporter_name   = Column(String(255), default="")
    target_email    = Column(String(255), nullable=False)
    target_name     = Column(String(255), default="")
    reason          = Column(String(100), nullable=False)
    description     = Column(Text, default="")
    evidence        = Column(String(255), default="—")
    urgency         = Column(String(20), default="medium")  # low | medium | high
    status          = Column(String(20), default="open", index=True)  # open | investigating | resolved | banned
    created_at      = Column(DateTime, default=datetime.utcnow, index=True, nullable=False)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<Report(id={self.id}, reason={self.reason}, status={self.status})>"
