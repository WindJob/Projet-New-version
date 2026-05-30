"""
Modèles de base de données pour Notification Service
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from datetime import datetime
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(50), nullable=False, index=True)
    notification_type = Column(String(50), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    action_url = Column(String(500))
    extra = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
