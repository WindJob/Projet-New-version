"""
Configuration Redis pour le cache et les notifications
"""
import redis.asyncio as redis
import os

# URL de connexion à Redis
REDIS_URL = os.getenv(
    "REDIS_URL",
    "redis://localhost:6379/0"
)

# Client Redis asynchrone
redis_client = None


async def get_redis() -> redis.Redis:
    """
    Dépendance FastAPI pour obtenir un client Redis
    """
    global redis_client
    
    if redis_client is None:
        redis_client = redis.from_url(
            REDIS_URL,
            encoding="utf-8",
            decode_responses=True
        )
    
    return redis_client


async def close_redis():
    """
    Fermer la connexion Redis
    """
    global redis_client
    if redis_client:
        await redis_client.close()
