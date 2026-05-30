"""
User Service - Gestion des profils utilisateurs (prestataires et clients)
"""
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
import jwt, os, asyncio, pathlib, json, math
from asyncio import Lock as AsyncLock
from sqlalchemy import text
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

import sys
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("user-service")
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from models import ProviderProfile, ClientProfile, Document

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key")
ALGORITHM = "HS256"
security = HTTPBearer()

# ── Géolocalisation ────────────────────────────────────────────────────────────

KNOWN_CITIES: dict = {
    "abidjan":        ( 5.3599, -4.0083), "san pedro":      ( 4.7485, -6.6363),
    "bouake":         ( 7.6866, -5.0306), "yamoussoukro":   ( 6.8276, -5.2893),
    "daloa":          ( 6.8774, -6.4502), "korhogo":        ( 9.4578, -5.6290),
    "dakar":          (14.7167,-17.4677), "saint-louis":    (16.0179,-16.4896),
    "thies":          (14.7910,-16.9359), "ziguinchor":     (12.5628,-16.2742),
    "touba":          (14.8600,-15.8800), "kaolack":        (14.1390,-16.0726),
    "ouagadougou":    (12.3647, -1.5332), "bobo-dioulasso": (11.1771, -4.2979),
    "koudougou":      (12.2598, -2.3634), "banfora":        (10.6281, -4.7681),
    "bamako":         (12.6392, -8.0029), "sikasso":        (11.3135, -5.6601),
    "mopti":          (14.4960, -4.1960), "segou":          (13.4500, -6.2691),
    "accra":          ( 5.5557, -0.1969), "kumasi":         ( 6.6885, -1.6244),
    "tamale":         ( 9.4008, -0.8393), "tema":           ( 5.6698, -0.0166),
    "douala":         ( 4.0511,  9.7679), "yaounde":        ( 3.8480, 11.5021),
    "bafoussam":      ( 5.4781, 10.4176), "garoua":         ( 9.3015, 13.3974),
    "cotonou":        ( 6.3654,  2.4183), "porto-novo":     ( 6.4968,  2.6289),
    "lome":           ( 6.1375,  1.2123), "kpalime":        ( 6.8997,  0.6285),
    "niamey":         (13.5137,  2.1098), "zinder":         (13.8073,  8.9881),
    "conakry":        ( 9.6412,-13.5784), "kankan":         (10.3833, -9.3000),
    "lagos":          ( 6.5244,  3.3792), "abuja":          ( 9.0579,  7.4951),
    "kano":           (12.0022,  8.5920), "ibadan":         ( 7.3775,  3.9470),
    "nairobi":        (-1.2921, 36.8219), "mombasa":        (-4.0435, 39.6682),
    "johannesburg":   (-26.204, 28.0473), "cape town":      (-33.924, 18.4243),
    "casablanca":     (33.5731, -7.5898), "rabat":          (34.0209, -6.8416),
    "tunis":          (36.8065, 10.1815), "algiers":        (36.7372,  3.0869),
    "cairo":          (30.0444, 31.2357), "paris":          (48.8566,  2.3522),
    "lyon":           (45.7640,  4.8357), "marseille":      (43.2965,  5.3698),
    "brussels":       (50.8503,  4.3517), "london":         (51.5074, -0.1278),
    "montreal":       (45.5017,-73.5673), "new york":       (40.7128,-74.0060),
}

_geo_cache: dict = {}
_geo_lock = AsyncLock()


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2
         + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    return R * 2 * math.asin(math.sqrt(max(0.0, a)))


async def geocode_address(address: str) -> Optional[tuple]:
    if not address or not address.strip():
        return None
    normalized = address.strip().lower()

    # 1. Dict de villes connues (instantané, aucun appel réseau)
    for key, coords in KNOWN_CITIES.items():
        if key in normalized:
            return coords

    # 2. Cache mémoire
    if normalized in _geo_cache:
        return _geo_cache[normalized]

    # 3. Cache Redis
    redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    try:
        import redis as redis_lib
        rc = redis_lib.Redis.from_url(redis_url, decode_responses=True, socket_connect_timeout=1)
        cached = rc.get(f"geo:{normalized}")
        if cached:
            lat_s, lng_s = cached.split(",")
            result = (float(lat_s), float(lng_s))
            _geo_cache[normalized] = result
            return result
    except Exception:
        rc = None

    # 4. Nominatim (max 1 req/s)
    async with _geo_lock:
        # Re-check cache après l'attente du lock
        if normalized in _geo_cache:
            return _geo_cache[normalized]
        try:
            from geopy.geocoders import Nominatim
            geolocator = Nominatim(user_agent="menwork_platform_v1", timeout=5)
            await asyncio.sleep(1.1)
            loc = await asyncio.get_event_loop().run_in_executor(
                None, lambda: geolocator.geocode(address)
            )
            if loc:
                result = (loc.latitude, loc.longitude)
                _geo_cache[normalized] = result
                try:
                    rc.setex(f"geo:{normalized}", 86400 * 30, f"{result[0]},{result[1]}")
                except Exception:
                    pass
                return result
        except Exception as e:
            logger.warning(f"Geocode '{address}': {e}")
    return None


async def _background_geocoder():
    """Géocode les profils sans coordonnées au démarrage."""
    await asyncio.sleep(15)
    try:
        with SessionLocal() as db:
            profiles = db.query(ProviderProfile).filter(
                ProviderProfile.latitude.is_(None),
                ProviderProfile.city.isnot(None),
                ProviderProfile.city != "",
            ).all()
        logger.info(f"Géocodeur: {len(profiles)} profils à géocoder")
        for p in profiles:
            try:
                address = f"{p.city}, {p.country}" if p.country else p.city
                coords = await geocode_address(address)
                if coords:
                    with SessionLocal() as db:
                        prof = db.query(ProviderProfile).filter(ProviderProfile.id == p.id).first()
                        if prof:
                            prof.latitude = coords[0]
                            prof.longitude = coords[1]
                            db.commit()
            except asyncio.CancelledError:
                raise
            except Exception as e:
                logger.warning(f"Géocode profil {p.id}: {e}")
        logger.info("Géocodeur terminé")
    except asyncio.CancelledError:
        pass
    except Exception as e:
        logger.error(f"Géocodeur erreur: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            with engine.connect() as conn:
                for stmt in [
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT ''",
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS portfolio JSONB DEFAULT '[]'::jsonb",
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS presentation TEXT DEFAULT ''",
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(30) DEFAULT ''",
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION",
                    "ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION",
                ]:
                    try:
                        conn.execute(text(stmt))
                        conn.commit()
                    except Exception:
                        pass
            logger.info("user-service DB initialisée")
            break
        except Exception as e:
            logger.warning(f"DB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    geo_task = asyncio.create_task(_background_geocoder())
    yield
    geo_task.cancel()
    try:
        await geo_task
    except asyncio.CancelledError:
        pass


app = FastAPI(title="User Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Auth helper ────────────────────────────────────────────────────────────────

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        role = payload.get("role")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"id": user_id, "role": role}
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ── Pydantic schemas ───────────────────────────────────────────────────────────

class ProviderProfileCreate(BaseModel):
    user_id: str
    full_name: str = ""
    bio: str = ""
    skills: List[str] = []
    experience_years: int = 0
    hourly_rate: float = 0.0
    location: str = ""
    city: str = ""
    country: str = ""
    subcategory_id: str = ""
    is_available: Optional[bool] = True
    title: str = ""
    languages: List[str] = []
    certifications: List[str] = []
    response_time: str = "< 24 hours"
    completion_rate: str = "100%"
    avatar_url: Optional[str] = ""
    portfolio: Optional[List[dict]] = []
    presentation: Optional[str] = ""
    phone: Optional[str] = ""


class ClientProfileCreate(BaseModel):
    user_id: str
    bio: Optional[str] = ""
    location: Optional[str] = ""
    city: Optional[str] = ""
    country: Optional[str] = ""


class DocumentUpload(BaseModel):
    user_id: str
    document_type: str
    document_url: str = ""
    verification_status: str = "pending"


class ProviderProfileResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    bio: str
    skills: List[str]
    experience_years: int
    hourly_rate: float
    location: str
    city: str
    country: str
    subcategory_id: str
    is_available: bool = True
    rating: float
    total_reviews: int
    verification_status: str
    title: str
    languages: List[str]
    certifications: List[str]
    response_time: str
    completion_rate: str
    member_since: str
    created_at: str
    avatar_url: str
    portfolio: List[dict]
    presentation: str
    phone: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    distance_km: Optional[float] = None


class ClientProfileResponse(BaseModel):
    id: str
    user_id: str
    bio: Optional[str]
    location: Optional[str]
    city: Optional[str]
    country: Optional[str]
    created_at: str


def _provider_to_resp(p: ProviderProfile, distance_km: Optional[float] = None) -> ProviderProfileResponse:
    return ProviderProfileResponse(
        id=str(p.id),
        user_id=str(p.user_id),
        full_name=p.full_name or "",
        bio=p.bio or "",
        skills=p.skills or [],
        experience_years=p.experience_years or 0,
        hourly_rate=p.hourly_rate or 0.0,
        location=p.location or "",
        city=p.city or "",
        country=p.country or "",
        subcategory_id=p.subcategory_id or "",
        is_available=p.is_available if p.is_available is not None else True,
        rating=p.rating or 0.0,
        total_reviews=p.total_reviews or 0,
        verification_status=p.verification_status or "pending",
        title=p.title or "",
        languages=p.languages or [],
        certifications=p.certifications or [],
        response_time=p.response_time or "< 24 hours",
        completion_rate=p.completion_rate or "100%",
        member_since=p.member_since or (str(p.created_at.year) if p.created_at else ""),
        created_at=p.created_at.isoformat() if p.created_at else "",
        avatar_url=p.avatar_url or "",
        portfolio=p.portfolio or [],
        presentation=p.presentation or "",
        phone=p.phone or "",
        latitude=p.latitude,
        longitude=p.longitude,
        distance_km=round(distance_km, 1) if distance_km is not None else None,
    )


def _client_to_resp(c: ClientProfile) -> ClientProfileResponse:
    return ClientProfileResponse(
        id=str(c.id),
        user_id=str(c.user_id),
        bio=c.bio,
        location=c.location,
        city=c.city,
        country=c.country,
        created_at=c.created_at.isoformat() if c.created_at else "",
    )


# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── Provider Profiles ──────────────────────────────────────────────────────────

@app.post("/providers", response_model=ProviderProfileResponse)
async def create_provider_profile(
    data: ProviderProfileCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user["role"] not in ("provider", "admin"):
        raise HTTPException(status_code=403, detail="Only providers can create provider profiles")

    existing = db.query(ProviderProfile).filter(ProviderProfile.user_id == data.user_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Provider profile already exists")

    # Géocodage de la ville
    lat, lng = None, None
    if data.city:
        address = f"{data.city}, {data.country}" if data.country else data.city
        coords = await geocode_address(address)
        if coords:
            lat, lng = coords

    profile = ProviderProfile(
        user_id=data.user_id,
        full_name=data.full_name,
        bio=data.bio,
        skills=data.skills,
        experience_years=data.experience_years,
        hourly_rate=data.hourly_rate,
        location=data.location,
        city=data.city,
        country=data.country,
        subcategory_id=data.subcategory_id,
        is_available=data.is_available,
        title=data.title,
        languages=data.languages,
        certifications=data.certifications,
        response_time=data.response_time,
        completion_rate=data.completion_rate,
        verification_status="pending",
        member_since=str(datetime.utcnow().year),
        rating=0.0,
        total_reviews=0,
        phone=data.phone or "",
        latitude=lat,
        longitude=lng,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return _provider_to_resp(profile)


@app.get("/providers", response_model=List[ProviderProfileResponse])
async def list_providers(
    skip: int = 0,
    limit: int = 20,
    city: Optional[str] = None,
    min_rating: Optional[float] = None,
    db: Session = Depends(get_db),
):
    q = db.query(ProviderProfile)
    if city:
        q = q.filter(ProviderProfile.city.ilike(f"%{city}%"))
    if min_rating is not None:
        q = q.filter(ProviderProfile.rating >= min_rating)
    total = q.count()
    profiles = q.offset(skip).limit(limit).all()
    return [_provider_to_resp(p) for p in profiles]


@app.get("/geocode")
async def geocode_endpoint(address: str):
    coords = await geocode_address(address)
    if not coords:
        raise HTTPException(status_code=404, detail="Adresse introuvable")
    return {"latitude": coords[0], "longitude": coords[1], "address": address}


@app.get("/providers/nearby")
async def get_nearby_providers(
    lat: float,
    lng: float,
    radius_km: float = 25.0,
    limit: int = 50,
    min_rating: Optional[float] = None,
    db: Session = Depends(get_db),
):
    profiles = db.query(ProviderProfile).filter(
        ProviderProfile.latitude.isnot(None),
        ProviderProfile.longitude.isnot(None),
        ProviderProfile.is_available == True,
    ).all()

    if min_rating is not None:
        profiles = [p for p in profiles if (p.rating or 0) >= min_rating]

    results = []
    for p in profiles:
        dist = haversine_km(lat, lng, p.latitude, p.longitude)
        if dist <= radius_km:
            results.append((p, dist))

    results.sort(key=lambda x: x[1])
    results = results[:limit]

    return {
        "total": len(results),
        "results": [_provider_to_resp(p, dist) for p, dist in results],
    }


@app.get("/providers/{provider_id}", response_model=ProviderProfileResponse)
async def get_provider(provider_id: str, db: Session = Depends(get_db)):
    profile = db.query(ProviderProfile).filter(ProviderProfile.id == int(provider_id)).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Provider not found")
    return _provider_to_resp(profile)


@app.get("/providers/by-user/{user_id}", response_model=ProviderProfileResponse)
async def get_provider_by_user(user_id: str, db: Session = Depends(get_db)):
    profile = db.query(ProviderProfile).filter(ProviderProfile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Provider not found")
    return _provider_to_resp(profile)


@app.put("/providers/{provider_id}", response_model=ProviderProfileResponse)
async def update_provider(
    provider_id: str,
    data: ProviderProfileCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(ProviderProfile).filter(ProviderProfile.id == int(provider_id)).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Provider not found")
    if str(profile.user_id) != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    city_changed = data.city and data.city != profile.city
    for field, value in data.dict(exclude={"user_id"}).items():
        setattr(profile, field, value)

    # Re-géocode si la ville a changé
    if city_changed or (data.city and profile.latitude is None):
        address = f"{data.city}, {data.country}" if data.country else data.city
        coords = await geocode_address(address)
        if coords:
            profile.latitude, profile.longitude = coords

    profile.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(profile)
    return _provider_to_resp(profile)


@app.put("/providers/{provider_id}/rating")
async def update_provider_rating(
    provider_id: str,
    rating: float,
    total_reviews: int,
    db: Session = Depends(get_db),
):
    profile = db.query(ProviderProfile).filter(ProviderProfile.id == int(provider_id)).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Provider not found")
    profile.rating = rating
    profile.total_reviews = total_reviews
    db.commit()
    return {"message": "Rating updated"}


# ── Search ─────────────────────────────────────────────────────────────────────

@app.get("/search/providers")
async def search_providers(
    query: Optional[str] = None,
    skills: Optional[str] = None,
    city: Optional[str] = None,
    min_rating: Optional[float] = None,
    max_price: Optional[float] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: Optional[float] = None,
    sort_by: Optional[str] = None,   # "distance" | "rating" | "price"
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(ProviderProfile)
    if city:
        q = q.filter(ProviderProfile.city.ilike(f"%{city}%"))
    if min_rating is not None:
        q = q.filter(ProviderProfile.rating >= min_rating)
    if max_price is not None:
        q = q.filter(ProviderProfile.hourly_rate <= max_price)

    profiles = q.all()

    if skills:
        skill_list = [s.strip().lower() for s in skills.split(",")]
        profiles = [p for p in profiles
                    if any(s in [sk.lower() for sk in (p.skills or [])] for s in skill_list)]

    if query:
        q_lower = query.lower()
        profiles = [p for p in profiles
                    if q_lower in (p.bio or "").lower()
                    or q_lower in (p.title or "").lower()
                    or any(q_lower in sk.lower() for sk in (p.skills or []))]

    # ── Calcul des distances si coordonnées fournies ───────────────────────────
    with_dist: list[tuple] = []
    for p in profiles:
        dist = None
        if lat is not None and lng is not None and p.latitude is not None and p.longitude is not None:
            dist = haversine_km(lat, lng, p.latitude, p.longitude)
        with_dist.append((p, dist))

    # Filtre rayon
    if lat is not None and lng is not None and radius_km is not None:
        with_dist = [(p, d) for p, d in with_dist if d is not None and d <= radius_km]

    # Tri
    if sort_by == "distance" and lat is not None:
        with_dist.sort(key=lambda x: (x[1] is None, x[1] or 0))
    elif sort_by == "rating":
        with_dist.sort(key=lambda x: -(x[0].rating or 0))
    elif sort_by == "price":
        with_dist.sort(key=lambda x: (x[0].hourly_rate or 0))

    total = len(with_dist)
    with_dist = with_dist[skip:skip + limit]
    return {"total": total, "results": [_provider_to_resp(p, d) for p, d in with_dist]}


# ── Client Profiles ────────────────────────────────────────────────────────────

@app.post("/clients", response_model=ClientProfileResponse)
async def create_client_profile(
    data: ClientProfileCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.query(ClientProfile).filter(ClientProfile.user_id == data.user_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Client profile already exists")

    profile = ClientProfile(
        user_id=data.user_id,
        bio=data.bio,
        location=data.location,
        city=data.city,
        country=data.country,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return _client_to_resp(profile)


@app.get("/clients/{client_id}", response_model=ClientProfileResponse)
async def get_client(client_id: str, current_user: dict = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    profile = db.query(ClientProfile).filter(ClientProfile.id == int(client_id)).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Client not found")
    if str(profile.user_id) != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return _client_to_resp(profile)


# ── Documents ──────────────────────────────────────────────────────────────────

@app.post("/documents")
async def upload_document(
    data: DocumentUpload,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = Document(
        user_id=data.user_id,
        document_type=data.document_type,
        document_url=data.document_url,
        verification_status=data.verification_status,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return {"message": "Document uploaded", "document_id": str(doc.id), "status": doc.verification_status}


@app.get("/users/{user_id}/documents")
async def get_user_documents(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user_id != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    docs = db.query(Document).filter(Document.user_id == user_id).all()
    return [
        {
            "id": str(d.id), "user_id": d.user_id, "document_type": d.document_type,
            "document_url": d.document_url, "verification_status": d.verification_status,
            "uploaded_at": d.uploaded_at.isoformat() if d.uploaded_at else "",
        }
        for d in docs
    ]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
