"""
MongoDB connection for Content Service (platform_content database)
"""
import os, pathlib
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017/")
_client = AsyncIOMotorClient(MONGODB_URL)
_db = _client["platform_content"]

posts_col         = _db["posts"]
post_images_col   = _db["post_images"]
post_videos_col   = _db["post_videos"]
post_likes_col    = _db["post_likes"]
post_comments_col = _db["post_comments"]
