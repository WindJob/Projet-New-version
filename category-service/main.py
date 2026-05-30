"""
Category Service - Gestion des catégories et métiers
"""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
import asyncio, pathlib, sys, os, time as _time
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("category-service")
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from models import Category, Subcategory, Skill

SEED_CATEGORIES = [
    {"name": "Bâtiment", "description": "Travaux du bâtiment et construction", "icon": "🏠"},
    {"name": "Informatique", "description": "Services informatiques et développement", "icon": "💻"},
    {"name": "Design", "description": "Création graphique et design", "icon": "🎨"},
    {"name": "Services à la personne", "description": "Aide et services aux particuliers", "icon": "🤝"},
]

SEED_SUBCATEGORIES = [
    {"name": "Plombier", "category_name": "Bâtiment", "description": "Installation et réparation de plomberie", "requires_certificate": True},
    {"name": "Électricien", "category_name": "Bâtiment", "description": "Installation électrique", "requires_certificate": True},
    {"name": "Maçon", "category_name": "Bâtiment", "description": "Travaux de maçonnerie", "requires_certificate": True},
    {"name": "Développeur Web", "category_name": "Informatique", "description": "Développement de sites web", "requires_certificate": False},
    {"name": "Développeur Mobile", "category_name": "Informatique", "description": "Développement d'applications mobiles", "requires_certificate": False},
    {"name": "DevOps Engineer", "category_name": "Informatique", "description": "Infrastructure et CI/CD", "requires_certificate": False},
    {"name": "Designer Graphique", "category_name": "Design", "description": "Création de supports visuels", "requires_certificate": False},
    {"name": "UI/UX Designer", "category_name": "Design", "description": "Design d'interface et expérience utilisateur", "requires_certificate": False},
    {"name": "Femme de ménage", "category_name": "Services à la personne", "description": "Services de nettoyage", "requires_certificate": False},
    {"name": "Auxiliaire de vie", "category_name": "Services à la personne", "description": "Aide à domicile pour personnes dépendantes", "requires_certificate": True},
    {"name": "Coiffeur", "category_name": "Design", "description": "Coupe et coiffage", "requires_certificate": False},
]

SEED_SKILLS = [
    {"name": "HTML/CSS", "subcategory_name": "Développeur Web"},
    {"name": "JavaScript", "subcategory_name": "Développeur Web"},
    {"name": "React", "subcategory_name": "Développeur Web"},
    {"name": "Node.js", "subcategory_name": "Développeur Web"},
    {"name": "Python", "subcategory_name": "Développeur Web"},
    {"name": "Swift", "subcategory_name": "Développeur Mobile"},
    {"name": "Kotlin", "subcategory_name": "Développeur Mobile"},
    {"name": "React Native", "subcategory_name": "Développeur Mobile"},
    {"name": "Docker", "subcategory_name": "DevOps Engineer"},
    {"name": "Kubernetes", "subcategory_name": "DevOps Engineer"},
    {"name": "AWS", "subcategory_name": "DevOps Engineer"},
    {"name": "Terraform", "subcategory_name": "DevOps Engineer"},
    {"name": "Installation sanitaire", "subcategory_name": "Plombier"},
    {"name": "Réparation fuites", "subcategory_name": "Plombier"},
    {"name": "Tableau électrique", "subcategory_name": "Électricien"},
    {"name": "Photoshop", "subcategory_name": "Designer Graphique"},
    {"name": "Illustrator", "subcategory_name": "Designer Graphique"},
    {"name": "Figma", "subcategory_name": "UI/UX Designer"},
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            # Add cni_only column if it doesn't exist yet (for existing databases)
            try:
                with engine.connect() as conn:
                    conn.execute(__import__('sqlalchemy').text(
                        "ALTER TABLE categories ADD COLUMN IF NOT EXISTS cni_only BOOLEAN NOT NULL DEFAULT false"
                    ))
                    conn.commit()
            except Exception:
                pass
            db = SessionLocal()
            try:
                if db.query(Category).count() == 0:
                    cat_map = {}
                    for c in SEED_CATEGORIES:
                        cat = Category(name=c["name"], description=c["description"], icon=c["icon"])
                        db.add(cat)
                        db.flush()
                        cat_map[c["name"]] = cat.id

                    sub_map = {}
                    for s in SEED_SUBCATEGORIES:
                        sub = Subcategory(
                            name=s["name"],
                            category_id=cat_map[s["category_name"]],
                            description=s["description"],
                            requires_certificate=s["requires_certificate"],
                        )
                        db.add(sub)
                        db.flush()
                        sub_map[s["name"]] = sub.id

                    for sk in SEED_SKILLS:
                        if sk["subcategory_name"] in sub_map:
                            db.add(Skill(name=sk["name"], subcategory_id=sub_map[sk["subcategory_name"]]))

                    db.commit()
            finally:
                db.close()
            logger.info("category-service DB initialisée")
            break
        except Exception as e:
            logger.warning(f"DB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Category Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str
    description: str = ""
    icon: Optional[str] = "📁"
    parent_id: Optional[int] = None
    cni_only: bool = False


class CategoryCniUpdate(BaseModel):
    cni_only: bool


class SubcategoryCreate(BaseModel):
    name: str
    category_id: int
    description: str = ""
    requires_certificate: bool = True


class SkillCreate(BaseModel):
    name: str
    subcategory_id: int


class CategoryResponse(BaseModel):
    id: int
    name: str
    description: str
    icon: str
    parent_id: Optional[int]
    cni_only: bool
    created_at: str


class SubcategoryResponse(BaseModel):
    id: int
    name: str
    category_id: int
    description: str
    requires_certificate: bool


class SkillResponse(BaseModel):
    id: int
    name: str
    subcategory_id: int


def _cat_resp(c: Category) -> CategoryResponse:
    return CategoryResponse(
        id=c.id, name=c.name, description=c.description or "",
        icon=c.icon or "📁", parent_id=c.parent_id,
        cni_only=c.cni_only if c.cni_only is not None else False,
        created_at=c.created_at.isoformat(),
    )


def _sub_resp(s: Subcategory) -> SubcategoryResponse:
    return SubcategoryResponse(
        id=s.id, name=s.name, category_id=s.category_id,
        description=s.description or "",
        requires_certificate=s.requires_certificate if s.requires_certificate is not None else False,
    )


def _skill_resp(s: Skill) -> SkillResponse:
    return SkillResponse(id=s.id, name=s.name, subcategory_id=s.subcategory_id)


# ── Health ────────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── Categories ────────────────────────────────────────────────────────────────────

@app.get("/categories", response_model=List[CategoryResponse])
async def list_categories(parent_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Category)
    if parent_id is not None:
        q = q.filter(Category.parent_id == parent_id)
    else:
        q = q.filter(Category.parent_id == None)
    return [_cat_resp(c) for c in q.all()]


@app.post("/categories", response_model=CategoryResponse)
async def create_category(data: CategoryCreate, db: Session = Depends(get_db)):
    cat = Category(name=data.name, description=data.description,
                   icon=data.icon, parent_id=data.parent_id, cni_only=data.cni_only)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    _invalidate_tree_cache()
    return _cat_resp(cat)


@app.get("/categories/{category_id}", response_model=CategoryResponse)
async def get_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return _cat_resp(cat)


@app.put("/categories/{category_id}", response_model=CategoryResponse)
async def update_category(category_id: int, data: CategoryCreate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    cat.name = data.name
    cat.description = data.description
    cat.icon = data.icon or "📁"
    cat.parent_id = data.parent_id
    cat.cni_only = data.cni_only
    db.commit()
    db.refresh(cat)
    _invalidate_tree_cache()
    return _cat_resp(cat)


@app.patch("/categories/{category_id}/cni-policy", response_model=CategoryResponse)
async def update_category_cni_policy(category_id: int, data: CategoryCniUpdate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    cat.cni_only = data.cni_only
    db.commit()
    db.refresh(cat)
    _invalidate_tree_cache()
    return _cat_resp(cat)


@app.delete("/categories/{category_id}")
async def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()
    _invalidate_tree_cache()
    return {"message": "Category deleted"}


# ── Subcategories ─────────────────────────────────────────────────────────────────

@app.get("/subcategories", response_model=List[SubcategoryResponse])
async def list_subcategories(category_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Subcategory)
    if category_id is not None:
        q = q.filter(Subcategory.category_id == category_id)
    return [_sub_resp(s) for s in q.all()]


@app.post("/subcategories", response_model=SubcategoryResponse)
async def create_subcategory(data: SubcategoryCreate, db: Session = Depends(get_db)):
    sub = Subcategory(name=data.name, category_id=data.category_id,
                      description=data.description, requires_certificate=data.requires_certificate)
    db.add(sub)
    db.commit()
    db.refresh(sub)
    _invalidate_tree_cache()
    return _sub_resp(sub)


@app.get("/subcategories/{subcategory_id}", response_model=SubcategoryResponse)
async def get_subcategory(subcategory_id: int, db: Session = Depends(get_db)):
    sub = db.query(Subcategory).filter(Subcategory.id == subcategory_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    return _sub_resp(sub)


@app.put("/subcategories/{subcategory_id}", response_model=SubcategoryResponse)
async def update_subcategory(subcategory_id: int, data: SubcategoryCreate, db: Session = Depends(get_db)):
    sub = db.query(Subcategory).filter(Subcategory.id == subcategory_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    sub.name = data.name
    sub.category_id = data.category_id
    sub.description = data.description
    sub.requires_certificate = data.requires_certificate
    db.commit()
    db.refresh(sub)
    _invalidate_tree_cache()
    return _sub_resp(sub)


@app.delete("/subcategories/{subcategory_id}")
async def delete_subcategory(subcategory_id: int, db: Session = Depends(get_db)):
    sub = db.query(Subcategory).filter(Subcategory.id == subcategory_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    db.delete(sub)
    db.commit()
    _invalidate_tree_cache()
    return {"message": "Subcategory deleted"}


# ── Skills ────────────────────────────────────────────────────────────────────────

@app.get("/skills", response_model=List[SkillResponse])
async def list_skills(subcategory_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Skill)
    if subcategory_id is not None:
        q = q.filter(Skill.subcategory_id == subcategory_id)
    return [_skill_resp(s) for s in q.all()]


@app.post("/skills", response_model=SkillResponse)
async def create_skill(data: SkillCreate, db: Session = Depends(get_db)):
    skill = Skill(name=data.name, subcategory_id=data.subcategory_id)
    db.add(skill)
    db.commit()
    db.refresh(skill)
    _invalidate_tree_cache()
    return _skill_resp(skill)


@app.get("/skills/{skill_id}", response_model=SkillResponse)
async def get_skill(skill_id: int, db: Session = Depends(get_db)):
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    return _skill_resp(skill)


@app.delete("/skills/{skill_id}")
async def delete_skill(skill_id: int, db: Session = Depends(get_db)):
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    db.delete(skill)
    db.commit()
    _invalidate_tree_cache()
    return {"message": "Skill deleted"}


# ── Tree (cached) ─────────────────────────────────────────────────────────────────

_tree_cache: dict = {"data": None, "ts": 0.0}
_TREE_TTL = 300.0  # 5 minutes


def _invalidate_tree_cache():
    _tree_cache["data"] = None
    _tree_cache["ts"] = 0.0


@app.get("/tree")
async def get_category_tree(db: Session = Depends(get_db)):
    now = _time.monotonic()
    if _tree_cache["data"] is not None and now - _tree_cache["ts"] < _TREE_TTL:
        return _tree_cache["data"]

    # Single query with eager loading — avoids N+1
    cats = (
        db.query(Category)
        .filter(Category.parent_id.is_(None))
        .options(joinedload(Category.subcategories).joinedload(Subcategory.skills))
        .all()
    )
    tree = [
        {
            **_cat_resp(cat).dict(),
            "subcategories": [
                {**_sub_resp(s).dict(), "skills": [_skill_resp(sk).dict() for sk in s.skills]}
                for s in cat.subcategories
            ],
        }
        for cat in cats
    ]
    _tree_cache["data"] = tree
    _tree_cache["ts"] = now
    return tree


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
