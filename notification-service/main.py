"""
Notification Service - Gestion des notifications en temps reel
Persistance : PostgreSQL (notifications historique)
Cache : Redis (compteur non-lus par utilisateur)
"""
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict
import asyncio, pathlib, sys, json
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from sqlalchemy.orm import Session
import redis.asyncio as aioredis
import jwt as _jwt
import os

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from shared.logging_config import get_logger
from shared.middleware import setup_app
from models import Notification

logger = get_logger("notification-service")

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


# ── Redis cache (compteur non-lus) ─────────────────────────────────────────────
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
_redis: Optional[aioredis.Redis] = None
UNREAD_TTL = 60  # secondes


async def _get_redis() -> Optional[aioredis.Redis]:
    global _redis
    if _redis is not None:
        return _redis
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=5, socket_timeout=5)
        await r.ping()
        _redis = r
        return _redis
    except Exception:
        return None


async def _invalidate_unread(user_id: str):
    r = await _get_redis()
    if r:
        try:
            await r.delete(f"notifications:unread:{user_id}")
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("notification-service PostgreSQL pret")
            break
        except Exception as e:
            logger.warning(f"notification-service DB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    r = await _get_redis()
    if r:
        logger.info("notification-service Redis connecte")
    else:
        logger.warning("notification-service Redis indisponible - cache desactive")
    yield


app = FastAPI(title="Notification Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── WebSocket manager ─────────────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections.setdefault(user_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket) if hasattr(
                self.active_connections[user_id], 'discard') else None
            try:
                self.active_connections[user_id].remove(websocket)
            except ValueError:
                pass
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_to_user(self, data: dict, user_id: str):
        for ws in self.active_connections.get(user_id, []):
            try:
                await ws.send_json(data)
            except RuntimeError:
                pass


manager = ConnectionManager()


# ── Schemas ───────────────────────────────────────────────────────────────────────

class NotificationCreate(BaseModel):
    user_id: str
    notification_type: str
    title: str
    message: str
    action_url: Optional[str] = None
    metadata: Optional[dict] = None


class NotificationResponse(BaseModel):
    id: int
    user_id: str
    notification_type: str
    title: str
    message: str
    is_read: bool
    action_url: Optional[str]
    metadata: Optional[dict]
    created_at: str


def _notif_resp(n: Notification) -> NotificationResponse:
    try:
        meta = json.loads(n.extra) if n.extra else None
    except Exception:
        meta = None
    return NotificationResponse(
        id=n.id, user_id=n.user_id,
        notification_type=n.notification_type,
        title=n.title, message=n.message,
        is_read=n.is_read, action_url=n.action_url,
        metadata=meta,
        created_at=n.created_at.isoformat(),
    )


# ── Health ────────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    r = await _get_redis()
    return {"status": "healthy" if db_ok else "degraded", "database": db_ok, "redis": r is not None}


# ── WebSocket ─────────────────────────────────────────────────────────────────────

@app.websocket("/ws/notifications/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: Optional[str] = Query(None)):
    if not _verify_ws_token(token, user_id):
        await websocket.close(code=1008)
        return
    await manager.connect(websocket, user_id)
    db = SessionLocal()
    try:
        unread = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False,
        ).all()
        for n in unread:
            await manager.send_to_user(_notif_resp(n).dict(), user_id)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    finally:
        db.close()


# ── Notifications CRUD ────────────────────────────────────────────────────────────

@app.post("/notifications", response_model=NotificationResponse)
async def create_notification(data: NotificationCreate, db: Session = Depends(get_db)):
    extra = json.dumps(data.metadata) if data.metadata else None
    notif = Notification(
        user_id=data.user_id,
        notification_type=data.notification_type,
        title=data.title,
        message=data.message,
        action_url=data.action_url,
        extra=extra,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    await _invalidate_unread(data.user_id)
    resp = _notif_resp(notif)
    await manager.send_to_user(resp.dict(), data.user_id)
    return resp


@app.get("/notifications", response_model=List[NotificationResponse])
async def list_notifications(
    user_id: str,
    notification_type: Optional[str] = None,
    is_read: Optional[bool] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    q = db.query(Notification).filter(Notification.user_id == user_id)
    if notification_type:
        q = q.filter(Notification.notification_type == notification_type)
    if is_read is not None:
        q = q.filter(Notification.is_read == is_read)
    items = q.order_by(Notification.created_at.desc()).offset(skip).limit(limit).all()
    return [_notif_resp(n) for n in items]


@app.get("/notifications/{notification_id}", response_model=NotificationResponse)
async def get_notification(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    return _notif_resp(n)


@app.put("/notifications/{notification_id}/read")
async def mark_as_read(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    await _invalidate_unread(n.user_id)
    return {"message": "Notification marked as read"}


@app.put("/notifications/read-all")
async def mark_all_as_read(user_id: str, db: Session = Depends(get_db)):
    db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.is_read == False,
    ).update({"is_read": True})
    db.commit()
    await _invalidate_unread(user_id)
    return {"message": "All notifications marked as read"}


@app.delete("/notifications/{notification_id}")
async def delete_notification(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(n)
    db.commit()
    return {"message": "Notification deleted"}


@app.get("/users/{user_id}/unread-count")
async def get_unread_count(user_id: str, db: Session = Depends(get_db)):
    r = await _get_redis()
    if r:
        try:
            cached = await r.get(f"notifications:unread:{user_id}")
            if cached is not None:
                return {"user_id": user_id, "unread_count": int(cached)}
        except Exception:
            pass
    count = db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.is_read == False,
    ).count()
    if r:
        try:
            await r.set(f"notifications:unread:{user_id}", count, ex=UNREAD_TTL)
        except Exception:
            pass
    return {"user_id": user_id, "unread_count": count}


@app.get("/users/{user_id}/summary")
async def get_notification_summary(user_id: str, db: Session = Depends(get_db)):
    all_notifs = db.query(Notification).filter(Notification.user_id == user_id).all()
    unread_count = sum(1 for n in all_notifs if not n.is_read)
    by_type: dict = {}
    for n in all_notifs:
        t = n.notification_type
        if t not in by_type:
            by_type[t] = {"total": 0, "unread": 0}
        by_type[t]["total"] += 1
        if not n.is_read:
            by_type[t]["unread"] += 1
    return {
        "user_id": user_id,
        "total_notifications": len(all_notifs),
        "unread_notifications": unread_count,
        "by_type": by_type,
    }


# ── Convenience senders ───────────────────────────────────────────────────────────

@app.post("/notifications/send/message")
async def send_message_notification(
    user_id: str, sender_name: str, conversation_id: str,
    db: Session = Depends(get_db),
):
    return await create_notification(NotificationCreate(
        user_id=user_id, notification_type="message",
        title="Nouveau message",
        message=f"{sender_name} vous a envoyé un message",
        action_url=f"/messages/{conversation_id}",
    ), db)


@app.post("/notifications/send/like")
async def send_like_notification(
    user_id: str, liker_name: str, post_id: str,
    db: Session = Depends(get_db),
):
    return await create_notification(NotificationCreate(
        user_id=user_id, notification_type="like",
        title="Nouveau like",
        message=f"{liker_name} a aimé votre publication",
        action_url=f"/posts/{post_id}",
    ), db)


@app.post("/notifications/send/review")
async def send_review_notification(
    user_id: str, reviewer_name: str, rating: int, review_id: str,
    db: Session = Depends(get_db),
):
    return await create_notification(NotificationCreate(
        user_id=user_id, notification_type="review",
        title="Nouvel avis",
        message=f"{reviewer_name} vous a noté {rating}/5",
        action_url=f"/reviews/{review_id}",
    ), db)


@app.post("/notifications/send/verification")
async def send_verification_notification(
    user_id: str, document_type: str, status: str,
    db: Session = Depends(get_db),
):
    if status == "approved":
        title, message = "Document vérifié", f"Votre {document_type} a été vérifié avec succès !"
    else:
        title, message = "Document rejeté", f"Votre {document_type} n'a pas pu être vérifié."
    return await create_notification(NotificationCreate(
        user_id=user_id, notification_type="verification",
        title=title, message=message, action_url="/profile/documents",
    ), db)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8010)
