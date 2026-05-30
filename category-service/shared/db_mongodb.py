"""
Configuration de la base de données MongoDB
"""
from motor.motor_asyncio import AsyncIOMotorClient
import os

# URL de connexion à MongoDB
MONGODB_URL = os.getenv(
    "MONGODB_URL",
    "mongodb://localhost:27017/"
)

# Nom de la base de données
DATABASE_NAME = os.getenv("DATABASE_NAME", "platform_db")

# Client MongoDB asynchrone
client = AsyncIOMotorClient(MONGODB_URL)

# Base de données
db = client[DATABASE_NAME]


def get_db():
    """
    Dépendance FastAPI pour obtenir une base de données MongoDB
    """
    return db


async def get_async_db():
    """
    Version asynchrone pour obtenir la base de données
    """
    yield db
