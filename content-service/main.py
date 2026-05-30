"""
Content Service - Publications, likes, commentaires (MongoDB)
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
import asyncio, uuid, os
from contextlib import asynccontextmanager
from pymongo import ReturnDocument
from database import posts_col, post_images_col, post_videos_col, post_likes_col, post_comments_col
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("content-service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            await posts_col.create_index("provider_id")
            await posts_col.create_index([("created_at", -1)])
            await post_likes_col.create_index([("post_id", 1), ("user_id", 1)])
            await post_comments_col.create_index("post_id")
            await post_images_col.create_index("post_id")
            await post_videos_col.create_index("post_id")
            logger.info("content-service MongoDB pret")
            break
        except Exception as e:
            logger.warning(f"content-service MongoDB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Content Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── Schemas ────────────────────────────────────────────────────────────────────

class PostCreate(BaseModel):
    provider_id: str
    title: str
    content: str
    category: str = ""
    tags: Optional[List[str]] = []


class PostImageCreate(BaseModel):
    post_id: str
    image_url: str
    caption: Optional[str] = None


class PostVideoCreate(BaseModel):
    post_id: str
    video_url: str
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    caption: Optional[str] = None


class CommentCreate(BaseModel):
    post_id: str
    user_id: str
    content: str


def _fmt(dt) -> str:
    if isinstance(dt, datetime):
        return dt.isoformat()
    return str(dt) if dt else ""


def _post_out(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "provider_id": doc["provider_id"],
        "title": doc["title"],
        "content": doc["content"],
        "category": doc.get("category", ""),
        "tags": doc.get("tags", []),
        "likes_count": doc.get("likes_count", 0),
        "comments_count": doc.get("comments_count", 0),
        "created_at": _fmt(doc.get("created_at")),
        "updated_at": _fmt(doc.get("updated_at") or doc.get("created_at")),
    }


def _comment_out(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "post_id": doc["post_id"],
        "user_id": doc["user_id"],
        "content": doc["content"],
        "created_at": _fmt(doc.get("created_at")),
    }


# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    try:
        from database import posts_col
        await posts_col.database.command("ping")
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── Posts ──────────────────────────────────────────────────────────────────────

@app.post("/posts")
async def create_post(data: PostCreate):
    now = datetime.utcnow()
    doc = {
        "_id": str(uuid.uuid4()),
        "provider_id": data.provider_id,
        "title": data.title,
        "content": data.content,
        "category": data.category,
        "tags": data.tags or [],
        "likes_count": 0,
        "comments_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    await posts_col.insert_one(doc)
    return _post_out(doc)


@app.get("/posts")
async def list_posts(provider_id: Optional[str] = None, category: Optional[str] = None,
                     skip: int = 0, limit: int = 20):
    filt = {}
    if provider_id:
        filt["provider_id"] = provider_id
    if category:
        filt["category"] = category
    cursor = posts_col.find(filt).sort("created_at", -1).skip(skip).limit(limit)
    posts = await cursor.to_list(length=limit)
    return [_post_out(p) for p in posts]


@app.get("/posts/{post_id}")
async def get_post(post_id: str):
    doc = await posts_col.find_one({"_id": post_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    return _post_out(doc)


@app.put("/posts/{post_id}")
async def update_post(post_id: str, data: PostCreate):
    now = datetime.utcnow()
    doc = await posts_col.find_one_and_update(
        {"_id": post_id},
        {"$set": {"title": data.title, "content": data.content,
                  "category": data.category, "tags": data.tags or [],
                  "updated_at": now}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    return _post_out(doc)


@app.delete("/posts/{post_id}")
async def delete_post(post_id: str):
    result = await posts_col.delete_one({"_id": post_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Post not found")
    await post_images_col.delete_many({"post_id": post_id})
    await post_videos_col.delete_many({"post_id": post_id})
    await post_likes_col.delete_many({"post_id": post_id})
    await post_comments_col.delete_many({"post_id": post_id})
    return {"message": "Post deleted"}


# ── Likes ──────────────────────────────────────────────────────────────────────

@app.post("/posts/{post_id}/like")
async def like_post(post_id: str, user_id: str):
    post = await posts_col.find_one({"_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    existing = await post_likes_col.find_one({"post_id": post_id, "user_id": user_id})
    if existing:
        raise HTTPException(status_code=400, detail="Already liked")
    await post_likes_col.insert_one({
        "_id": str(uuid.uuid4()), "post_id": post_id,
        "user_id": user_id, "created_at": datetime.utcnow(),
    })
    updated = await posts_col.find_one_and_update(
        {"_id": post_id},
        {"$inc": {"likes_count": 1}},
        return_document=ReturnDocument.AFTER,
    )
    return {"message": "Post liked", "likes_count": updated["likes_count"]}


@app.post("/posts/{post_id}/unlike")
async def unlike_post(post_id: str, user_id: str):
    post = await posts_col.find_one({"_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    like = await post_likes_col.find_one({"post_id": post_id, "user_id": user_id})
    if not like:
        raise HTTPException(status_code=400, detail="Not liked yet")
    await post_likes_col.delete_one({"post_id": post_id, "user_id": user_id})
    await posts_col.update_one(
        {"_id": post_id, "likes_count": {"$gt": 0}},
        {"$inc": {"likes_count": -1}},
    )
    updated = await posts_col.find_one({"_id": post_id})
    return {"message": "Post unliked", "likes_count": updated.get("likes_count", 0)}


# ── Comments ───────────────────────────────────────────────────────────────────

@app.post("/comments")
async def create_comment(data: CommentCreate):
    post = await posts_col.find_one({"_id": data.post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment = {
        "_id": str(uuid.uuid4()),
        "post_id": data.post_id,
        "user_id": data.user_id,
        "content": data.content,
        "created_at": datetime.utcnow(),
    }
    await post_comments_col.insert_one(comment)
    await posts_col.update_one({"_id": data.post_id}, {"$inc": {"comments_count": 1}})
    return _comment_out(comment)


@app.get("/posts/{post_id}/comments")
async def get_comments(post_id: str):
    cursor = post_comments_col.find({"post_id": post_id}).sort("created_at", 1)
    comments = await cursor.to_list(length=1000)
    return [_comment_out(c) for c in comments]


@app.delete("/comments/{comment_id}")
async def delete_comment(comment_id: str):
    comment = await post_comments_col.find_one({"_id": comment_id})
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    await post_comments_col.delete_one({"_id": comment_id})
    await posts_col.update_one(
        {"_id": comment["post_id"], "comments_count": {"$gt": 0}},
        {"$inc": {"comments_count": -1}},
    )
    return {"message": "Comment deleted"}


# ── Images ─────────────────────────────────────────────────────────────────────

@app.post("/posts/{post_id}/images")
async def add_image(post_id: str, data: PostImageCreate):
    post = await posts_col.find_one({"_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    img_id = str(uuid.uuid4())
    await post_images_col.insert_one({
        "_id": img_id, "post_id": post_id,
        "image_url": data.image_url, "caption": data.caption,
        "created_at": datetime.utcnow(),
    })
    return {"message": "Image added", "image_id": img_id}


@app.get("/posts/{post_id}/images")
async def get_images(post_id: str):
    cursor = post_images_col.find({"post_id": post_id})
    images = await cursor.to_list(length=100)
    return [{"id": i["_id"], "post_id": i["post_id"], "image_url": i["image_url"],
             "caption": i.get("caption"),
             "created_at": _fmt(i.get("created_at"))} for i in images]


# ── Videos ─────────────────────────────────────────────────────────────────────

@app.post("/posts/{post_id}/videos")
async def add_video(post_id: str, data: PostVideoCreate):
    post = await posts_col.find_one({"_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    vid_id = str(uuid.uuid4())
    await post_videos_col.insert_one({
        "_id": vid_id,
        "post_id": post_id,
        "video_url": data.video_url,
        "thumbnail_url": data.thumbnail_url,
        "duration_seconds": data.duration_seconds,
        "caption": data.caption,
        "created_at": datetime.utcnow(),
    })
    return {"message": "Video added", "video_id": vid_id}


@app.get("/posts/{post_id}/videos")
async def get_videos(post_id: str):
    cursor = post_videos_col.find({"post_id": post_id})
    videos = await cursor.to_list(length=100)
    return [
        {
            "id": v["_id"],
            "post_id": v["post_id"],
            "video_url": v["video_url"],
            "thumbnail_url": v.get("thumbnail_url"),
            "duration_seconds": v.get("duration_seconds"),
            "caption": v.get("caption"),
            "created_at": _fmt(v.get("created_at")),
        }
        for v in videos
    ]


@app.delete("/videos/{video_id}")
async def delete_video(video_id: str):
    result = await post_videos_col.delete_one({"_id": video_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Video not found")
    return {"message": "Video deleted"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
