"""
Messaging Service - Chat temps reel entre clients et prestataires (MongoDB)
"""
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict
import json, asyncio, uuid, os
from contextlib import asynccontextmanager
from pymongo import ReturnDocument
from database import conversations_col, messages_col
import sys, pathlib
from dotenv import load_dotenv
load_dotenv(pathlib.Path(__file__).parent.parent / '.env')
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
import jwt as _jwt
logger = get_logger("messaging-service")

_JWT_SECRET = os.getenv("JWT_SECRET_KEY", "change-me-in-production")
_JWT_ALGO   = "HS256"


def _verify_ws_token(token: Optional[str], expected_user_id: str) -> bool:
    if not token:
        return False
    try:
        payload = _jwt.decode(token, _JWT_SECRET, algorithms=[_JWT_ALGO])
        uid = str(payload.get("sub") or payload.get("user_id") or "")
        return uid == expected_user_id
    except _jwt.PyJWTError:
        return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            await conversations_col.create_index("participant1_id")
            await conversations_col.create_index("participant2_id")
            await conversations_col.create_index([("last_message_at", -1)])
            await messages_col.create_index("conversation_id")
            await messages_col.create_index([("created_at", 1)])
            logger.info("messaging-service MongoDB pret")
            break
        except Exception as e:
            logger.warning(f"messaging-service MongoDB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Messaging Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── WebSocket Manager ──────────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self.active: Dict[str, List[WebSocket]] = {}

    async def connect(self, ws: WebSocket, user_id: str):
        await ws.accept()
        self.active.setdefault(user_id, []).append(ws)

    def disconnect(self, ws: WebSocket, user_id: str):
        if user_id in self.active:
            try:
                self.active[user_id].remove(ws)
            except ValueError:
                pass
            if not self.active[user_id]:
                del self.active[user_id]

    async def send(self, message: dict, user_id: str):
        for ws in self.active.get(user_id, []):
            try:
                await ws.send_json(message)
            except Exception:
                pass


manager = ConnectionManager()


# ── Schemas ────────────────────────────────────────────────────────────────────

class ConversationCreate(BaseModel):
    participant1_id: str
    participant2_id: str
    subject: Optional[str] = None


class MessageCreate(BaseModel):
    conversation_id: str
    sender_id: str
    content: str
    message_type: str = "text"


def _fmt(dt) -> Optional[str]:
    if isinstance(dt, datetime):
        return dt.isoformat()
    return str(dt) if dt else None


def _conv_out(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "participant1_id": doc["participant1_id"],
        "participant2_id": doc["participant2_id"],
        "subject": doc.get("subject"),
        "last_message": doc.get("last_message"),
        "last_message_at": _fmt(doc.get("last_message_at")),
        "created_at": _fmt(doc.get("created_at")) or "",
    }


def _msg_out(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "conversation_id": doc["conversation_id"],
        "sender_id": doc["sender_id"],
        "content": doc["content"],
        "message_type": doc.get("message_type", "text"),
        "is_read": doc.get("is_read", False),
        "created_at": _fmt(doc.get("created_at")) or "",
    }


# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    try:
        from database import conversations_col
        await conversations_col.database.command("ping")
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── WebSocket ──────────────────────────────────────────────────────────────────

@app.websocket("/ws/{user_id}")
async def ws_endpoint(websocket: WebSocket, user_id: str, token: Optional[str] = Query(None)):
    if not _verify_ws_token(token, user_id):
        await websocket.close(code=1008)
        return
    await manager.connect(websocket, user_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)


# ── Conversations ──────────────────────────────────────────────────────────────

@app.post("/conversations")
async def create_conversation(data: ConversationCreate):
    existing = await conversations_col.find_one({
        "$or": [
            {"participant1_id": data.participant1_id, "participant2_id": data.participant2_id},
            {"participant1_id": data.participant2_id, "participant2_id": data.participant1_id},
        ]
    })
    if existing:
        return _conv_out(existing)

    now = datetime.utcnow()
    conv = {
        "_id": str(uuid.uuid4()),
        "participant1_id": data.participant1_id,
        "participant2_id": data.participant2_id,
        "subject": data.subject,
        "last_message": None,
        "last_message_at": None,
        "created_at": now,
    }
    await conversations_col.insert_one(conv)
    return _conv_out(conv)


@app.get("/conversations")
async def list_conversations(user_id: str):
    cursor = conversations_col.find({
        "$or": [{"participant1_id": user_id}, {"participant2_id": user_id}]
    }).sort([("last_message_at", -1), ("created_at", -1)])
    convs = await cursor.to_list(length=200)
    return [_conv_out(c) for c in convs]


@app.get("/conversations/{conv_id}")
async def get_conversation(conv_id: str):
    conv = await conversations_col.find_one({"_id": conv_id})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return _conv_out(conv)


# ── Messages ───────────────────────────────────────────────────────────────────

@app.post("/messages")
async def send_message(data: MessageCreate):
    conv = await conversations_col.find_one({"_id": data.conversation_id})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    now = datetime.utcnow()
    msg = {
        "_id": str(uuid.uuid4()),
        "conversation_id": data.conversation_id,
        "sender_id": data.sender_id,
        "content": data.content,
        "message_type": data.message_type,
        "is_read": False,
        "created_at": now,
    }
    await messages_col.insert_one(msg)
    await conversations_col.update_one(
        {"_id": data.conversation_id},
        {"$set": {"last_message": data.content, "last_message_at": now}},
    )

    receiver = (conv["participant2_id"]
                if data.sender_id == conv["participant1_id"]
                else conv["participant1_id"])
    await manager.send({"type": "new_message",
                        "conversation_id": data.conversation_id,
                        "message": _msg_out(msg)}, receiver)
    return _msg_out(msg)


@app.get("/conversations/{conv_id}/messages")
async def get_messages(conv_id: str, skip: int = 0, limit: int = 50):
    cursor = messages_col.find({"conversation_id": conv_id}) \
        .sort("created_at", 1).skip(skip).limit(limit)
    msgs = await cursor.to_list(length=limit)
    return [_msg_out(m) for m in msgs]


@app.put("/messages/{msg_id}/read")
async def mark_read(msg_id: str):
    result = await messages_col.update_one({"_id": msg_id}, {"$set": {"is_read": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"message": "Message marked as read"}


@app.put("/conversations/{conv_id}/read-all")
async def mark_all_read(conv_id: str, user_id: str):
    await messages_col.update_many(
        {"conversation_id": conv_id, "sender_id": {"$ne": user_id}, "is_read": False},
        {"$set": {"is_read": True}},
    )
    return {"message": "All messages marked as read"}


@app.get("/users/{user_id}/unread-count")
async def unread_count(user_id: str):
    cursor = conversations_col.find({
        "$or": [{"participant1_id": user_id}, {"participant2_id": user_id}]
    }, {"_id": 1})
    convs = await cursor.to_list(length=1000)
    conv_ids = [c["_id"] for c in convs]
    count = await messages_col.count_documents({
        "conversation_id": {"$in": conv_ids},
        "sender_id": {"$ne": user_id},
        "is_read": False,
    })
    return {"user_id": user_id, "unread_count": count}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8005)
