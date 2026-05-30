"""
Auth Service - Authentification, gestion utilisateurs, tokens JWT
"""
import os, uuid, time, asyncio, pathlib
from collections import defaultdict
from datetime import datetime, timedelta
from enum import Enum
from typing import Optional, List

import bcrypt
import jwt
from fastapi import FastAPI, HTTPException, Depends, Request, status
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

import sys
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from models import User, UserSession, Role, AuditLog, Report
from models import UserRole as ModelUserRole

logger = get_logger("auth-service")

# ── Config ────────────────────────────────────────────────────────────────────
SECRET_KEY            = os.getenv("JWT_SECRET_KEY", "change-me-in-production")
ALGORITHM             = "HS256"
ACCESS_TOKEN_MINUTES  = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_DAYS    = 7
ALLOWED_ORIGINS       = [o.strip() for o in
                          os.getenv("ALLOWED_ORIGINS",
                                    "http://localhost:3000,http://localhost:8000").split(",")]
GOOGLE_CLIENT_ID      = os.getenv("GOOGLE_CLIENT_ID", "")

security = HTTPBearer()

# ── In-memory revoked-JTI set (sufficient for 30-min tokens) ─────────────────
# Maps jti -> expiry epoch.  Cleaned up lazily on each check.
_revoked: dict[str, float] = {}

def _revoke(jti: str, exp: float) -> None:
    _revoked[jti] = exp
    # Purge expired entries while we're here
    now = time.time()
    for k in list(_revoked):
        if _revoked[k] < now:
            del _revoked[k]

def _is_revoked(jti: str) -> bool:
    exp = _revoked.get(jti)
    if exp is None:
        return False
    if exp < time.time():
        del _revoked[jti]
        return False
    return True

# ── Login rate-limiter (5 attempts / 60 s per IP) ────────────────────────────
_login_attempts: dict[str, list[float]] = defaultdict(list)
_RATE_LIMIT   = 5
_RATE_WINDOW  = 60  # seconds

def _check_rate_limit(ip: str) -> None:
    now = time.time()
    recent = [t for t in _login_attempts[ip] if now - t < _RATE_WINDOW]
    _login_attempts[ip] = recent
    if len(recent) >= _RATE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Please wait before retrying.",
            headers={"Retry-After": str(_RATE_WINDOW)},
        )
    _login_attempts[ip].append(now)


# ── Password helpers ──────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()

def verify_password(plain: str, hashed: str) -> bool:
    """Supports bcrypt (new) and SHA-256 (legacy) hashes transparently."""
    try:
        if hashed.startswith(("$2b$", "$2a$")):
            return bcrypt.checkpw(plain.encode(), hashed.encode())
        # Legacy SHA-256 — still accepted until migrated on next login
        import hashlib
        return hashlib.sha256(plain.encode()).hexdigest() == hashed
    except Exception:
        return False


# ── JWT helpers ───────────────────────────────────────────────────────────────

def _make_token(payload: dict, expires_delta: timedelta) -> str:
    data = {**payload, "jti": str(uuid.uuid4()),
            "exp": datetime.utcnow() + expires_delta}
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)

def create_access_token(user_id: str, role: str) -> str:
    return _make_token(
        {"sub": user_id, "role": role, "typ": "access"},
        timedelta(minutes=ACCESS_TOKEN_MINUTES),
    )

def create_refresh_token(user_id: str) -> str:
    return _make_token(
        {"sub": user_id, "typ": "refresh"},
        timedelta(days=REFRESH_TOKEN_DAYS),
    )

def _decode(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ── Current-user dependency ───────────────────────────────────────────────────

def get_current_user_db(
    creds: HTTPAuthorizationCredentials = Depends(security),
    db:    Session                       = Depends(get_db),
) -> User:
    payload = _decode(creds.credentials)
    if payload.get("typ") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")
    if _is_revoked(payload.get("jti", "")):
        raise HTTPException(status_code=401, detail="Token has been revoked")
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return user


# ── Lifespan ──────────────────────────────────────────────────────────────────

def _record_log(db: Session, action: str, target: str = "", user_email: str = "system",
                ip: str = "", status: str = "success", sector: str = "Auth", details: str = ""):
    """Enregistre un événement dans audit_logs (silencieux en cas d'erreur)."""
    try:
        db.add(AuditLog(action=action, target=target, user_email=user_email,
                        ip_address=ip, status=status, sector=sector, details=details))
        db.commit()
    except Exception:
        db.rollback()


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            from sqlalchemy import text as _text
            with engine.connect() as conn:
                for stmt in [
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id VARCHAR(255)",
                ]:
                    try:
                        conn.execute(_text(stmt))
                        conn.commit()
                    except Exception:
                        pass
            logger.info("auth-service PostgreSQL ready")
            break
        except Exception as exc:
            logger.warning("DB init attempt %s/5: %s", attempt + 1, exc)
            if attempt < 4:
                await asyncio.sleep(3)
    yield
    logger.info("auth-service shutting down")


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(title="Auth Service", version="2.0.0", lifespan=lifespan)
setup_app(app, logger)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────

class UserRoleEnum(str, Enum):
    CLIENT   = "client"
    PROVIDER = "provider"
    ADMIN    = "admin"


class UserCreate(BaseModel):
    email:     EmailStr
    password:  str
    full_name: str
    role:      UserRoleEnum = UserRoleEnum.CLIENT
    phone:     Optional[str] = None

    @field_validator("password")
    @classmethod
    def _strong_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("full_name")
    @classmethod
    def _nonempty_name(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("full_name cannot be empty")
        return v.strip()


class UserLogin(BaseModel):
    email:    EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token:  str
    refresh_token: str
    token_type:    str = "bearer"
    user_id:       str
    role:          str
    email:         str
    full_name:     str


class RefreshRequest(BaseModel):
    refresh_token: str


class UserResponse(BaseModel):
    id:         str
    email:      str
    full_name:  str
    role:       str
    is_active:  bool
    created_at: str


class PasswordChange(BaseModel):
    current_password: str
    new_password:     str

    @field_validator("new_password")
    @classmethod
    def _strong(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone:     Optional[str] = None


class GoogleLoginRequest(BaseModel):
    credential: str


# ── Helpers ───────────────────────────────────────────────────────────────────

def _role_val(user: User) -> str:
    return user.role.value if hasattr(user.role, "value") else str(user.role)

def _user_resp(user: User) -> UserResponse:
    return UserResponse(
        id=str(user.id), email=user.email, full_name=user.full_name,
        role=_role_val(user), is_active=user.is_active,
        created_at=user.created_at.isoformat(),
    )


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        db.execute(__import__("sqlalchemy").text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    status_str = "healthy" if db_ok else "degraded"
    if not db_ok:
        logger.warning("Health check: PostgreSQL unreachable")
    return {"status": status_str, "database": db_ok}


# ── Auth endpoints ────────────────────────────────────────────────────────────

@app.post("/register", response_model=TokenResponse, status_code=201)
async def register(data: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    role_key = data.role.name if hasattr(data.role, "name") else str(data.role).upper()
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        full_name=data.full_name.strip(),
        role=ModelUserRole[role_key],
        phone=data.phone,
        is_active=True,
        email_verified=False,
    )
    db.add(user); db.commit(); db.refresh(user)
    logger.info("New user registered: %s role=%s", user.email, _role_val(user))
    _record_log(db, "USER_REGISTERED", target=user.email, status="success", sector="Auth",
                details=f"role={_role_val(user)}")

    return TokenResponse(
        access_token=create_access_token(str(user.id), _role_val(user)),
        refresh_token=create_refresh_token(str(user.id)),
        user_id=str(user.id), role=_role_val(user),
        email=user.email, full_name=user.full_name,
    )


@app.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)

    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        logger.warning("Failed login attempt for email=%s ip=%s", data.email, client_ip)
        _record_log(db, "USER_LOGIN_FAILED", target=data.email, ip=client_ip, status="warning", sector="Auth")
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")

    # Lazy migration: upgrade legacy SHA-256 hashes to bcrypt on first login
    if not user.password_hash.startswith(("$2b$", "$2a$")):
        user.password_hash = hash_password(data.password)
        db.commit()
        logger.info("Migrated password hash to bcrypt for user_id=%s", user.id)

    logger.info("User logged in: %s", user.email)
    return TokenResponse(
        access_token=create_access_token(str(user.id), _role_val(user)),
        refresh_token=create_refresh_token(str(user.id)),
        user_id=str(user.id), role=_role_val(user),
        email=user.email, full_name=user.full_name,
    )


@app.post("/refresh", response_model=TokenResponse)
async def refresh_token(data: RefreshRequest, db: Session = Depends(get_db)):
    payload = _decode(data.refresh_token)
    if payload.get("typ") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")
    if _is_revoked(payload.get("jti", "")):
        raise HTTPException(status_code=401, detail="Refresh token revoked")

    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    # Rotate: revoke old refresh token, issue new pair
    _revoke(payload["jti"], payload["exp"])
    logger.info("Token refreshed for user_id=%s", user.id)
    return TokenResponse(
        access_token=create_access_token(str(user.id), _role_val(user)),
        refresh_token=create_refresh_token(str(user.id)),
        user_id=str(user.id), role=_role_val(user),
        email=user.email, full_name=user.full_name,
    )


@app.post("/logout")
async def logout(
    creds: HTTPAuthorizationCredentials = Depends(security),
    db:    Session                       = Depends(get_db),
):
    payload = _decode(creds.credentials)
    _revoke(payload.get("jti", str(uuid.uuid4())), payload.get("exp", time.time()))
    logger.info("User logged out: user_id=%s", payload.get("sub"))
    return {"message": "Logged out successfully"}


@app.post("/google-login", response_model=TokenResponse)
async def google_login(data: GoogleLoginRequest, db: Session = Depends(get_db)):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google Sign-In non configuré côté serveur.")
    try:
        id_info = google_id_token.verify_oauth2_token(
            data.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError as exc:
        logger.warning("Invalid Google token: %s", exc)
        raise HTTPException(status_code=401, detail="Token Google invalide ou expiré.")

    email      = id_info["email"]
    full_name  = id_info.get("name", email.split("@")[0])
    google_sub = id_info["sub"]

    user = db.query(User).filter(User.email == email).first()

    if user:
        if _role_val(user) == "provider":
            raise HTTPException(
                status_code=403,
                detail="Les prestataires doivent se connecter avec leur email et mot de passe.",
            )
        if not user.is_active:
            raise HTTPException(status_code=403, detail="Compte désactivé.")
        # Attach google_id if first Google login for an existing account
        if not user.google_id:
            user.google_id = google_sub
            db.commit()
    else:
        user = User(
            email=email,
            password_hash="",
            full_name=full_name,
            role=ModelUserRole.CLIENT,
            google_id=google_sub,
            is_active=True,
            email_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info("New Google user created: %s", email)

    logger.info("Google login: user_id=%s email=%s", user.id, user.email)
    return TokenResponse(
        access_token=create_access_token(str(user.id), _role_val(user)),
        refresh_token=create_refresh_token(str(user.id)),
        user_id=str(user.id),
        role=_role_val(user),
        email=user.email,
        full_name=user.full_name,
    )


# ── User management ───────────────────────────────────────────────────────────

@app.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user_db)):
    return _user_resp(current_user)


@app.get("/users", response_model=List[UserResponse])
async def list_users(
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return [_user_resp(u) for u in db.query(User).all()]


@app.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id:      str,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin" and str(current_user.id) != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_resp(user)


@app.put("/users/{user_id}/activate")
async def toggle_activate(
    user_id:      str,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    action = "USER_ACTIVATED" if user.is_active else "USER_SUSPENDED"
    logger.info("User %s %s by admin %s", user_id, action, current_user.id)
    _record_log(db, action, target=user.email, user_email=current_user.email,
                status="success", sector="Modération")
    return {"message": f"User {'activated' if user.is_active else 'deactivated'}"}


@app.put("/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id:      str,
    data:         dict,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    role_str = data.get("role", "").lower()
    valid_roles = {"client": "CLIENT", "provider": "PROVIDER", "admin": "ADMIN"}
    if role_str not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Rôle invalide. Valeurs acceptées : {list(valid_roles)}")
    user.role = ModelUserRole[valid_roles[role_str]]
    user.updated_at = datetime.utcnow()
    db.commit()
    logger.info("Role of user %s changed to %s by admin %s", user_id, role_str, current_user.id)
    _record_log(db, "USER_ROLE_CHANGED", target=user.email, user_email=current_user.email,
                status="success", sector="Modération", details=f"new_role={role_str}")
    return _user_resp(user)


@app.delete("/users/{user_id}")
async def delete_user(
    user_id:      str,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Impossible de supprimer son propre compte")
    db.delete(user)
    db.commit()
    logger.info("User %s deleted by admin %s", user_id, current_user.id)
    return {"message": f"User {user_id} deleted"}


@app.put("/users/{user_id}/profile", response_model=UserResponse)
async def update_profile(
    user_id: str,
    data:    ProfileUpdate,
    db:      Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if data.full_name is not None:
        user.full_name = data.full_name.strip()
    if data.phone is not None:
        user.phone = data.phone
    user.updated_at = datetime.utcnow()
    db.commit()
    return _user_resp(user)


@app.put("/users/{user_id}/password")
async def change_password(
    user_id: str,
    data:    PasswordChange,
    db:      Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.password_hash = hash_password(data.new_password)
    user.updated_at    = datetime.utcnow()
    db.commit()
    logger.info("Password changed for user_id=%s", user_id)
    return {"message": "Password updated successfully"}


@app.get("/roles")
async def get_roles():
    return {
        "client":   {"name": "Client",   "permissions": ["view_providers", "book_services", "publish_missions"]},
        "provider": {"name": "Provider", "permissions": ["create_profile", "apply_missions", "receive_bookings"]},
        "admin":    {"name": "Admin",    "permissions": ["manage_users", "manage_all"]},
    }


# ── Audit Logs ────────────────────────────────────────────────────────────────

@app.get("/logs")
async def get_audit_logs(
    skip:    int            = 0,
    limit:   int            = 100,
    status:  Optional[str] = None,
    sector:  Optional[str] = None,
    search:  Optional[str] = None,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    q = db.query(AuditLog).order_by(AuditLog.timestamp.desc())
    if status:
        q = q.filter(AuditLog.status == status)
    if sector:
        q = q.filter(AuditLog.sector == sector)
    if search:
        like = f"%{search}%"
        from sqlalchemy import or_
        q = q.filter(or_(
            AuditLog.action.ilike(like),
            AuditLog.user_email.ilike(like),
            AuditLog.target.ilike(like),
            AuditLog.ip_address.ilike(like),
        ))
    total = q.count()
    logs  = q.offset(skip).limit(limit).all()
    return {
        "total": total,
        "logs": [
            {
                "id":         l.id,
                "timestamp":  l.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                "user_email": l.user_email,
                "action":     l.action,
                "target":     l.target,
                "ip_address": l.ip_address,
                "status":     l.status,
                "sector":     l.sector,
                "details":    l.details,
            }
            for l in logs
        ],
    }


# ── Reports ───────────────────────────────────────────────────────────────────

class ReportCreate(BaseModel):
    reporter_email: str
    reporter_name:  str = ""
    target_email:   str
    target_name:    str = ""
    reason:         str
    description:    str = ""
    evidence:       str = "—"
    urgency:        str = "medium"


@app.get("/reports")
async def get_reports(
    skip:   int            = 0,
    limit:  int            = 100,
    status: Optional[str] = None,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    q = db.query(Report).order_by(Report.created_at.desc())
    if status and status != "all":
        q = q.filter(Report.status == status)
    total   = q.count()
    reports = q.offset(skip).limit(limit).all()
    return {
        "total": total,
        "reports": [_report_resp(r) for r in reports],
    }


@app.post("/reports", status_code=201)
async def create_report(
    data: ReportCreate,
    db:   Session = Depends(get_db),
):
    r = Report(**data.dict())
    db.add(r); db.commit(); db.refresh(r)
    _record_log(db, "REPORT_SUBMITTED", target=data.target_email,
                user_email=data.reporter_email, status="warning", sector="Modération",
                details=data.reason)
    return _report_resp(r)


@app.put("/reports/{report_id}/status")
async def update_report_status(
    report_id:    str,
    data:         dict,
    current_user: User    = Depends(get_current_user_db),
    db:           Session = Depends(get_db),
):
    if _role_val(current_user) != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    r = db.query(Report).filter(Report.id == int(report_id)).first()
    if not r:
        raise HTTPException(status_code=404, detail="Report not found")
    new_status = data.get("status", "open")
    valid = {"open", "investigating", "resolved", "banned"}
    if new_status not in valid:
        raise HTTPException(status_code=400, detail=f"Statut invalide. Valeurs: {list(valid)}")
    r.status = new_status
    r.updated_at = datetime.utcnow()
    db.commit()
    _record_log(db, "REPORT_STATUS_CHANGED", target=r.target_email,
                user_email=current_user.email, status="success", sector="Modération",
                details=f"status={new_status}")
    return _report_resp(r)


def _report_resp(r: Report) -> dict:
    return {
        "id":             r.id,
        "reporter_email": r.reporter_email,
        "reporter_name":  r.reporter_name,
        "target_email":   r.target_email,
        "target_name":    r.target_name,
        "reason":         r.reason,
        "description":    r.description,
        "evidence":       r.evidence,
        "urgency":        r.urgency,
        "status":         r.status,
        "date":           r.created_at.strftime("%d %b %Y"),
        "created_at":     r.created_at.isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
