"""
Mission Service — gestion complète du cycle de vie des missions
"""
from fastapi import FastAPI, HTTPException, Depends, Query, Header
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy import create_engine, Column, String, Integer, Float, DateTime, Text, Enum as SAEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import enum
import os
import uuid
import jwt
import pathlib
import sys
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app

logger = get_logger("mission-service")

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:12032004@localhost:5432/platform_db")
if "client_encoding" not in DATABASE_URL:
    DATABASE_URL += ("&" if "?" in DATABASE_URL else "?") + "client_encoding=utf8"
JWT_SECRET = os.getenv("JWT_SECRET_KEY", "feda4b15ce13f825299813c30c17d1f18293441806b806605cd0d799cceec69c")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class MissionStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"
    pending = "pending"


class ProposalStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    refused = "refused"
    withdrawn = "withdrawn"


class WorkSchedule(str, enum.Enum):
    full_time = "full_time"
    part_time = "part_time"
    flexible = "flexible"


class Mission(Base):
    __tablename__ = "missions"
    id = Column(String(50), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(200), nullable=False)
    description = Column(Text)
    category = Column(String(100))
    budget = Column(Float, default=0)
    deadline = Column(String(50))
    location = Column(String(200))
    work_schedule = Column(SAEnum(WorkSchedule), default=WorkSchedule.flexible)
    status = Column(SAEnum(MissionStatus), default=MissionStatus.open)
    client_id = Column(String(50), nullable=False)
    provider_id = Column(String(50), nullable=True)
    progress = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class MissionProposal(Base):
    __tablename__ = "mission_proposals"
    id = Column(String(50), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(50), nullable=False)
    provider_id = Column(String(50), nullable=False)
    amount = Column(Float, default=0)
    duration = Column(String(100))
    message = Column(Text)
    status = Column(SAEnum(ProposalStatus), default=ProposalStatus.pending)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class MissionDeliverable(Base):
    __tablename__ = "mission_deliverables"
    id = Column(String(50), primary_key=True, default=lambda: str(uuid.uuid4()))
    mission_id = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    is_done = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


def init_db(retries=5):
    for i in range(retries):
        try:
            Base.metadata.create_all(bind=engine)
            return
        except Exception as e:
            if i == retries - 1:
                raise
            import time; time.sleep(2)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Mission Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(authorization: Optional[str] = Header(None)):
    """Décoder le JWT — lève 401 si absent ou invalide."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token d'authentification requis")
    try:
        token = authorization.split(" ")[1]
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except Exception:
        raise HTTPException(status_code=401, detail="Token invalide")


# ── Schemas ───────────────────────────────────────────────────

class MissionCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    budget: Optional[float] = 0
    deadline: Optional[str] = None
    location: Optional[str] = None
    work_schedule: Optional[WorkSchedule] = WorkSchedule.flexible
    client_id: str


class MissionUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    budget: Optional[float] = None
    deadline: Optional[str] = None
    location: Optional[str] = None
    work_schedule: Optional[WorkSchedule] = None
    status: Optional[MissionStatus] = None
    provider_id: Optional[str] = None
    progress: Optional[int] = None


class ProposalCreate(BaseModel):
    mission_id: str
    provider_id: str
    amount: Optional[float] = 0
    duration: Optional[str] = None
    message: Optional[str] = None


class ProposalUpdate(BaseModel):
    status: Optional[ProposalStatus] = None
    amount: Optional[float] = None
    message: Optional[str] = None


class DeliverableCreate(BaseModel):
    mission_id: str
    title: str


def mission_to_dict(m: Mission) -> dict:
    return {
        "id": m.id, "title": m.title, "description": m.description,
        "category": m.category, "budget": m.budget, "deadline": m.deadline,
        "location": m.location, "work_schedule": m.work_schedule,
        "status": m.status, "client_id": m.client_id, "provider_id": m.provider_id,
        "progress": m.progress,
        "created_at": m.created_at.isoformat() if m.created_at else None,
        "updated_at": m.updated_at.isoformat() if m.updated_at else None,
    }


def proposal_to_dict(p: MissionProposal) -> dict:
    return {
        "id": p.id, "mission_id": p.mission_id, "provider_id": p.provider_id,
        "amount": p.amount, "duration": p.duration, "message": p.message,
        "status": p.status,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


# ── Missions ──────────────────────────────────────────────────

@app.get("/missions")
def list_missions(
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    q = db.query(Mission)
    if client_id:
        q = q.filter(Mission.client_id == client_id)
    if status:
        q = q.filter(Mission.status == status)
    if category:
        q = q.filter(Mission.category == category)
    missions = q.order_by(Mission.created_at.desc()).offset(skip).limit(limit).all()
    from sqlalchemy import func
    mission_ids = [m.id for m in missions]
    counts = {}
    if mission_ids:
        rows = db.query(MissionProposal.mission_id, func.count(MissionProposal.id).label("cnt")) \
            .filter(MissionProposal.mission_id.in_(mission_ids)) \
            .group_by(MissionProposal.mission_id).all()
        counts = {r.mission_id: r.cnt for r in rows}
    result = []
    for m in missions:
        d = mission_to_dict(m)
        d["proposals_count"] = counts.get(m.id, 0)
        result.append(d)
    return result


@app.get("/missions/{mission_id}")
def get_mission(mission_id: str, db: Session = Depends(get_db)):
    m = db.query(Mission).filter(Mission.id == mission_id).first()
    if not m:
        raise HTTPException(404, "Mission not found")
    return mission_to_dict(m)


@app.post("/missions", status_code=201)
def create_mission(data: MissionCreate, db: Session = Depends(get_db),
                   _user: dict = Depends(get_current_user)):
    m = Mission(**data.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return mission_to_dict(m)


@app.put("/missions/{mission_id}")
def update_mission(mission_id: str, data: MissionUpdate, db: Session = Depends(get_db),
                   _user: dict = Depends(get_current_user)):
    m = db.query(Mission).filter(Mission.id == mission_id).first()
    if not m:
        raise HTTPException(404, "Mission not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(m, k, v)
    m.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(m)
    return mission_to_dict(m)


@app.delete("/missions/{mission_id}", status_code=204)
def delete_mission(mission_id: str, db: Session = Depends(get_db),
                   _user: dict = Depends(get_current_user)):
    m = db.query(Mission).filter(Mission.id == mission_id).first()
    if not m:
        raise HTTPException(404, "Mission not found")
    db.delete(m)
    db.commit()


@app.get("/missions/stats/client/{client_id}")
def client_stats(client_id: str, db: Session = Depends(get_db)):
    missions = db.query(Mission).filter(Mission.client_id == client_id).all()
    total = len(missions)
    in_progress = sum(1 for m in missions if m.status == MissionStatus.in_progress)
    completed = sum(1 for m in missions if m.status == MissionStatus.completed)
    pending = sum(1 for m in missions if m.status == MissionStatus.open)
    return {"total": total, "in_progress": in_progress, "completed": completed, "pending": pending}


# ── Proposals ─────────────────────────────────────────────────

@app.get("/proposals")
def list_proposals(
    mission_id: Optional[str] = None,
    provider_id: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    q = db.query(MissionProposal)
    if mission_id:
        q = q.filter(MissionProposal.mission_id == mission_id)
    if provider_id:
        q = q.filter(MissionProposal.provider_id == provider_id)
    if status:
        q = q.filter(MissionProposal.status == status)
    return [proposal_to_dict(p) for p in q.order_by(MissionProposal.created_at.desc()).all()]


@app.get("/proposals/{proposal_id}")
def get_proposal(proposal_id: str, db: Session = Depends(get_db)):
    p = db.query(MissionProposal).filter(MissionProposal.id == proposal_id).first()
    if not p:
        raise HTTPException(404, "Proposal not found")
    return proposal_to_dict(p)


@app.post("/proposals", status_code=201)
def create_proposal(data: ProposalCreate, db: Session = Depends(get_db),
                    _user: dict = Depends(get_current_user)):
    p = MissionProposal(**data.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return proposal_to_dict(p)


@app.put("/proposals/{proposal_id}")
def update_proposal(proposal_id: str, data: ProposalUpdate, db: Session = Depends(get_db),
                    _user: dict = Depends(get_current_user)):
    p = db.query(MissionProposal).filter(MissionProposal.id == proposal_id).first()
    if not p:
        raise HTTPException(404, "Proposal not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(p, k, v)
    p.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(p)
    return proposal_to_dict(p)


@app.get("/proposals/stats/provider/{provider_id}")
def provider_proposal_stats(provider_id: str, db: Session = Depends(get_db)):
    proposals = db.query(MissionProposal).filter(MissionProposal.provider_id == provider_id).all()
    total = len(proposals)
    accepted = sum(1 for p in proposals if p.status == ProposalStatus.accepted)
    pending = sum(1 for p in proposals if p.status == ProposalStatus.pending)
    refused = sum(1 for p in proposals if p.status == ProposalStatus.refused)
    total_revenue = sum(p.amount for p in proposals if p.status == ProposalStatus.accepted)
    return {
        "total": total, "accepted": accepted,
        "pending": pending, "refused": refused,
        "total_revenue": total_revenue
    }


# ── Deliverables ───────────────────────────────────────────────

@app.get("/missions/{mission_id}/deliverables")
def list_deliverables(mission_id: str, db: Session = Depends(get_db)):
    items = db.query(MissionDeliverable).filter(MissionDeliverable.mission_id == mission_id).all()
    return [{"id": d.id, "mission_id": d.mission_id, "title": d.title,
             "is_done": bool(d.is_done),
             "created_at": d.created_at.isoformat() if d.created_at else None} for d in items]


@app.post("/missions/{mission_id}/deliverables", status_code=201)
def add_deliverable(mission_id: str, data: DeliverableCreate, db: Session = Depends(get_db)):
    d = MissionDeliverable(mission_id=mission_id, title=data.title)
    db.add(d)
    db.commit()
    db.refresh(d)
    return {"id": d.id, "mission_id": d.mission_id, "title": d.title, "is_done": False}


@app.put("/missions/{mission_id}/deliverables/{deliverable_id}/toggle")
def toggle_deliverable(mission_id: str, deliverable_id: str, db: Session = Depends(get_db)):
    d = db.query(MissionDeliverable).filter(
        MissionDeliverable.id == deliverable_id,
        MissionDeliverable.mission_id == mission_id
    ).first()
    if not d:
        raise HTTPException(404, "Deliverable not found")
    d.is_done = 0 if d.is_done else 1
    db.commit()
    return {"id": d.id, "is_done": bool(d.is_done)}


@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}
