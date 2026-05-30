"""
Modèles de base de données pour Payment Service
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import Base


class Plan(Base):
    __tablename__ = "plans"

    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String(50), unique=True, nullable=False)
    description  = Column(Text)
    price        = Column(Float, nullable=False, default=0.0)
    currency     = Column(String(3), default="XAF", nullable=False)
    billing_cycle = Column(String(20), default="monthly", nullable=False)
    features     = Column(Text, default="[]")
    is_active    = Column(Boolean, default=True, nullable=False)
    created_at   = Column(DateTime, default=datetime.utcnow, nullable=False)

    subscriptions = relationship("Subscription", back_populates="plan")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(String(50), nullable=False, index=True)
    plan_id      = Column(Integer, ForeignKey("plans.id"), nullable=False)
    status       = Column(String(20), default="pending")
    start_date   = Column(DateTime, nullable=False)
    end_date     = Column(DateTime, nullable=False)
    cancelled_at = Column(DateTime)
    created_at   = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at   = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    plan     = relationship("Plan", back_populates="subscriptions")
    payments = relationship("Payment", back_populates="subscription")


class Payment(Base):
    __tablename__ = "payments"

    id               = Column(Integer, primary_key=True, index=True)
    user_id          = Column(String(50), nullable=False, index=True)
    subscription_id  = Column(Integer, ForeignKey("subscriptions.id"), nullable=False)
    amount           = Column(Float, nullable=False)
    currency         = Column(String(3), default="XAF", nullable=False)
    payment_method   = Column(String(50), default="mtn")   # mtn | orange | bank
    phone_number     = Column(String(20), nullable=True)    # numéro Mobile Money
    campay_reference = Column(String(255), nullable=True, index=True)  # ref Campay
    status           = Column(String(30), default="pending", nullable=False)
    # pending | processing | completed | failed | awaiting_transfer | cancelled
    transaction_id   = Column(String(255), unique=True, nullable=True)
    failure_reason   = Column(Text)
    operator         = Column(String(20), nullable=True)   # mtn | orange | bank
    created_at       = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at     = Column(DateTime)

    subscription = relationship("Subscription", back_populates="payments")
    transactions = relationship("Transaction", back_populates="payment")


class Transaction(Base):
    __tablename__ = "transactions"

    id             = Column(Integer, primary_key=True, index=True)
    payment_id     = Column(Integer, ForeignKey("payments.id"), nullable=False)
    transaction_id = Column(String(255), unique=True, nullable=False)
    amount         = Column(Float, nullable=False)
    currency       = Column(String(3), nullable=False)
    status         = Column(String(20), nullable=False)
    extra          = Column(Text)
    created_at     = Column(DateTime, default=datetime.utcnow, nullable=False)

    payment = relationship("Payment", back_populates="transactions")


class PaymentConfig(Base):
    """Configuration des comptes de réception — gérée par l'Admin."""
    __tablename__ = "payment_configs"

    id         = Column(Integer, primary_key=True, index=True)
    key        = Column(String(100), unique=True, nullable=False)
    value      = Column(Text, default="")
    label      = Column(String(200), default="")
    is_secret  = Column(Boolean, default=False)   # masqué dans l'API publique
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ── Valeurs de config par défaut ────────────────────────────────────────────────
DEFAULT_CONFIGS = [
    # Mobile Money — comptes qui reçoivent les paiements
    {"key": "mtn_account",       "label": "Compte MTN Mobile Money (réception)",  "value": "",                   "is_secret": False},
    {"key": "mtn_account_name",  "label": "Nom du compte MTN",                    "value": "MENWork Cameroun",   "is_secret": False},
    {"key": "orange_account",    "label": "Compte Orange Money (réception)",       "value": "",                   "is_secret": False},
    {"key": "orange_account_name","label":"Nom du compte Orange Money",            "value": "MENWork Cameroun",   "is_secret": False},
    # Virement bancaire
    {"key": "bank_name",         "label": "Banque",                                "value": "Ecobank Cameroun",   "is_secret": False},
    {"key": "bank_account",      "label": "Numéro de compte",                      "value": "",                   "is_secret": False},
    {"key": "bank_holder",       "label": "Titulaire du compte",                   "value": "MENWork SAS",        "is_secret": False},
    {"key": "bank_rib",          "label": "RIB / Clé",                             "value": "",                   "is_secret": False},
    {"key": "bank_swift",        "label": "Code SWIFT/BIC",                        "value": "ECOCMCMX",           "is_secret": False},
    {"key": "bank_branch",       "label": "Agence",                                "value": "Douala — Akwa",      "is_secret": False},
    # Campay API
    {"key": "campay_username",   "label": "Campay Username",                       "value": "",                   "is_secret": True},
    {"key": "campay_password",   "label": "Campay Password",                       "value": "",                   "is_secret": True},
    {"key": "campay_env",        "label": "Campay Environnement (demo / prod)",     "value": "demo",               "is_secret": False},
    {"key": "campay_webhook_secret","label":"Secret Webhook Campay",               "value": "",                   "is_secret": True},
]
