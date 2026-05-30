"""
MongoDB connection for Messaging Service (platform_messaging database)
"""
import os, pathlib
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017/")
_client = AsyncIOMotorClient(MONGODB_URL)
_db = _client["platform_messaging"]

conversations_col = _db["conversations"]
messages_col      = _db["messages"]
