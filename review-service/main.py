"""
Review Service - Avis et notations des prestataires
"""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
import asyncio, pathlib, sys, os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.orm import Session

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("review-service")
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from models import Review, ProviderRating


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("review-service DB initialisée")
            break
        except Exception as e:
            logger.warning(f"DB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Review Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── Schemas ────────────────────────────────────────────────────────────────────

class ReviewCreate(BaseModel):
    provider_id: str
    client_id: str
    rating: int = Field(..., ge=1, le=5)
    comment: str
    service_type: str = ""


class ReviewResponse(BaseModel):
    id: str
    provider_id: str
    client_id: str
    rating: int
    comment: str
    service_type: str
    is_verified: bool
    created_at: str
    updated_at: str


def _rev_resp(r: Review) -> ReviewResponse:
    return ReviewResponse(
        id=str(r.id),
        provider_id=str(r.provider_id),
        client_id=str(r.client_id),
        rating=r.rating,
        comment=r.comment,
        service_type=r.service_type or "",
        is_verified=r.is_verified,
        created_at=r.created_at.isoformat(),
        updated_at=r.updated_at.isoformat() if r.updated_at else r.created_at.isoformat(),
    )


def _recalc_rating(provider_id: str, db: Session):
    reviews = db.query(Review).filter(Review.provider_id == provider_id).all()
    if not reviews:
        existing = db.query(ProviderRating).filter(ProviderRating.provider_id == provider_id).first()
        if existing:
            existing.average_rating = 0.0
            existing.total_reviews = 0
            existing.rating_breakdown_1 = 0
            existing.rating_breakdown_2 = 0
            existing.rating_breakdown_3 = 0
            existing.rating_breakdown_4 = 0
            existing.rating_breakdown_5 = 0
        db.commit()
        return

    total = len(reviews)
    avg = sum(r.rating for r in reviews) / total
    breakdown = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    for r in reviews:
        breakdown[r.rating] += 1

    existing = db.query(ProviderRating).filter(ProviderRating.provider_id == provider_id).first()
    if existing:
        existing.average_rating = round(avg, 2)
        existing.total_reviews = total
        existing.rating_breakdown_1 = breakdown[1]
        existing.rating_breakdown_2 = breakdown[2]
        existing.rating_breakdown_3 = breakdown[3]
        existing.rating_breakdown_4 = breakdown[4]
        existing.rating_breakdown_5 = breakdown[5]
        existing.updated_at = datetime.utcnow()
    else:
        pr = ProviderRating(
            provider_id=provider_id,
            average_rating=round(avg, 2),
            total_reviews=total,
            rating_breakdown_1=breakdown[1],
            rating_breakdown_2=breakdown[2],
            rating_breakdown_3=breakdown[3],
            rating_breakdown_4=breakdown[4],
            rating_breakdown_5=breakdown[5],
        )
        db.add(pr)
    db.commit()


# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── Reviews ────────────────────────────────────────────────────────────────────

@app.post("/reviews", response_model=ReviewResponse)
async def create_review(data: ReviewCreate, db: Session = Depends(get_db)):
    existing = db.query(Review).filter(
        Review.provider_id == data.provider_id,
        Review.client_id == data.client_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already reviewed this provider")

    review = Review(
        provider_id=data.provider_id,
        client_id=data.client_id,
        rating=data.rating,
        comment=data.comment,
        service_type=data.service_type,
        is_verified=True,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    _recalc_rating(data.provider_id, db)
    return _rev_resp(review)


@app.get("/reviews", response_model=List[ReviewResponse])
async def list_reviews(
    provider_id: Optional[str] = None,
    client_id: Optional[str] = None,
    min_rating: Optional[int] = None,
    skip: int = 0, limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(Review)
    if provider_id:
        q = q.filter(Review.provider_id == provider_id)
    if client_id:
        q = q.filter(Review.client_id == client_id)
    if min_rating is not None:
        q = q.filter(Review.rating >= min_rating)
    total = q.count()
    reviews = q.order_by(Review.created_at.desc()).offset(skip).limit(limit).all()
    return [_rev_resp(r) for r in reviews]


@app.get("/reviews/{review_id}", response_model=ReviewResponse)
async def get_review(review_id: str, db: Session = Depends(get_db)):
    review = db.query(Review).filter(Review.id == int(review_id)).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    return _rev_resp(review)


@app.delete("/reviews/{review_id}")
async def delete_review(review_id: str, db: Session = Depends(get_db)):
    review = db.query(Review).filter(Review.id == int(review_id)).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    provider_id = review.provider_id
    db.delete(review)
    db.commit()
    _recalc_rating(provider_id, db)
    return {"message": "Review deleted"}


# ── Provider ratings ───────────────────────────────────────────────────────────

@app.get("/providers/{provider_id}/rating")
async def get_rating(provider_id: str, db: Session = Depends(get_db)):
    rating = db.query(ProviderRating).filter(ProviderRating.provider_id == provider_id).first()
    if not rating:
        return {
            "provider_id": provider_id, "average_rating": 0.0, "total_reviews": 0,
            "rating_breakdown": {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
        }
    return {
        "provider_id": provider_id,
        "average_rating": rating.average_rating,
        "total_reviews": rating.total_reviews,
        "rating_breakdown": {
            "1": rating.rating_breakdown_1, "2": rating.rating_breakdown_2,
            "3": rating.rating_breakdown_3, "4": rating.rating_breakdown_4,
            "5": rating.rating_breakdown_5,
        },
    }


@app.get("/providers/{provider_id}/reviews")
async def get_provider_reviews(
    provider_id: str, skip: int = 0, limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(Review).filter(Review.provider_id == provider_id)
    total = q.count()
    reviews = q.order_by(Review.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "results": [_rev_resp(r) for r in reviews]}


@app.get("/stats/global")
async def global_stats(db: Session = Depends(get_db)):
    total = db.query(Review).count()
    if total == 0:
        return {"total_reviews": 0, "average_rating": 0.0, "total_providers_rated": 0}
    from sqlalchemy import func
    avg = db.query(func.avg(Review.rating)).scalar()
    providers = db.query(ProviderRating).count()
    return {
        "total_reviews": total,
        "average_rating": round(float(avg or 0), 2),
        "total_providers_rated": providers,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8006)
