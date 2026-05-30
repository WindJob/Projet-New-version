"""
Verification AI Service - IA de verification des documents (MongoDB)
"""
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
import asyncio, pathlib, sys, json, random, os, uuid
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))

# ── File validation constants ──────────────────────────────────────────────────
_MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB

_ALLOWED_MIME = {"application/pdf", "image/jpeg", "image/png"}
_MAGIC = {
    b"%PDF":         "application/pdf",
    b"\xff\xd8\xff": "image/jpeg",
    b"\x89PNG":      "image/png",
}


def _check_file(content: bytes, filename: str) -> None:
    if len(content) > _MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail=f"Fichier trop volumineux (max 10 MB) : {filename}")
    for magic, mime in _MAGIC.items():
        if content.startswith(magic):
            return
    raise HTTPException(
        status_code=415,
        detail=f"Format non accepté pour {filename}. Formats autorisés : PDF, JPEG, PNG",
    )
from shared.logging_config import get_logger
from shared.middleware import setup_app
logger = get_logger("verification-ai-service")

CATEGORY_SERVICE_URL = os.getenv("CATEGORY_SERVICE_URL", "http://localhost:8003")

from models import verification_docs_col


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            await verification_docs_col.create_index("user_id")
            await verification_docs_col.create_index("verification_status")
            logger.info("verification-ai-service MongoDB pret")
            break
        except Exception as e:
            logger.warning(f"verification-ai-service MongoDB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Verification AI Service", version="1.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]

app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────────

class DocumentUpload(BaseModel):
    user_id: str
    document_type: str
    document_name: str
    file_url: Optional[str] = None


def _fmt(dt) -> Optional[str]:
    if isinstance(dt, datetime):
        return dt.isoformat()
    return str(dt) if dt else None


def _doc_out(doc: dict) -> dict:
    return {
        "id": doc["_id"],
        "user_id": doc["user_id"],
        "document_type": doc["document_type"],
        "document_name": doc["document_name"],
        "verification_status": doc.get("verification_status", "pending"),
        "uploaded_at": _fmt(doc.get("uploaded_at")) or "",
        "verified_at": _fmt(doc.get("verified_at")),
        "rejection_reason": doc.get("rejection_reason"),
    }


# ── Category helpers ──────────────────────────────────────────────────────────────

async def _fetch_category_cni_only(category_id: str) -> bool:
    try:
        import httpx
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{CATEGORY_SERVICE_URL}/categories/{category_id}")
            if r.status_code == 200:
                return r.json().get("cni_only", False)
    except Exception:
        pass
    return False


async def _fetch_subcategory_requires_cert(subcategory_id: str) -> bool:
    try:
        import httpx
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{CATEGORY_SERVICE_URL}/subcategories/{subcategory_id}")
            if r.status_code == 200:
                return r.json().get("requires_certificate", True)
    except Exception:
        pass
    return True


# ── OCR / AI simulation ───────────────────────────────────────────────────────────

def _simulate_ocr(doc_type: str) -> dict:
    if doc_type == "diploma":
        return {"document_type": "Diplome", "holder_name": "Jean Dupont",
                "institution": "Universite de Paris", "degree": "Master Informatique",
                "graduation_date": "2020-06-15", "honors": "Mention Bien"}
    if doc_type == "certificate":
        return {"document_type": "Certificat Professionnel", "holder_name": "Jean Dupont",
                "certification_body": "OPQF", "certification_number": "CERT-2021-12345",
                "issue_date": "2021-03-10", "expiry_date": "2026-03-10",
                "skills": ["Plomberie", "Installation sanitaire"]}
    if doc_type == "id_card":
        return {"document_type": "Carte Nationale d'Identite", "full_name": "DUPONT Jean",
                "date_of_birth": "1990-05-20", "nationality": "Francaise",
                "card_number": "123456789ABC", "issue_date": "2018-01-15",
                "expiry_date": "2028-01-15"}
    if doc_type == "professional_card":
        return {"document_type": "Carte Professionnelle", "holder_name": "Jean Dupont",
                "profession": "Plombier", "registration_number": "PRO-2019-98765",
                "issue_date": "2019-09-01", "expiry_date": "2026-09-01"}
    return {"error": "Unknown document type"}


def _simulate_ai(doc_type: str, ocr_data: dict) -> tuple:
    checks = [
        "Document authenticity verification",
        "Text coherence analysis",
        "Security features detection",
        "Format validation",
        "Data consistency check",
    ]
    if "error" in ocr_data:
        return 0.0, "Unable to extract data from document", checks
    if doc_type == "id_card" and "expiry_date" in ocr_data:
        expiry = datetime.fromisoformat(ocr_data["expiry_date"])
        if expiry < datetime.utcnow():
            return 0.3, "Document expired", checks
    score = random.uniform(0.85, 0.99)
    return score, None, checks


def _match_category(category_name: str, cert_skills: list) -> bool:
    return True


# ── Health ────────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    try:
        from models import verification_docs_col
        await verification_docs_col.database.command("ping")
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ── Documents ─────────────────────────────────────────────────────────────────────

@app.post("/documents")
async def upload_document(data: DocumentUpload):
    now = datetime.utcnow()
    doc = {
        "_id": str(uuid.uuid4()),
        "user_id": data.user_id,
        "document_type": data.document_type,
        "document_name": data.document_name,
        "file_url": data.file_url,
        "verification_status": "pending",
        "ocr_data": None,
        "confidence_score": None,
        "rejection_reason": None,
        "uploaded_at": now,
        "verified_at": None,
    }
    await verification_docs_col.insert_one(doc)
    return _doc_out(doc)


@app.post("/documents/{document_id}/upload")
async def upload_document_file(document_id: str, file: UploadFile = File(...)):
    doc = await verification_docs_col.find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    content = await file.read()
    _check_file(content, file.filename or "upload")
    file_url = f"/storage/documents/{document_id}/{file.filename}"
    await verification_docs_col.update_one({"_id": document_id}, {"$set": {"file_url": file_url}})
    return {"message": "File uploaded successfully", "file_url": file_url, "file_size": len(content)}


@app.get("/documents")
async def list_documents(user_id: Optional[str] = None, status: Optional[str] = None):
    filt = {}
    if user_id:
        filt["user_id"] = user_id
    if status:
        filt["verification_status"] = status
    cursor = verification_docs_col.find(filt)
    docs = await cursor.to_list(length=1000)
    return [_doc_out(d) for d in docs]


@app.get("/documents/{document_id}")
async def get_document(document_id: str):
    doc = await verification_docs_col.find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return _doc_out(doc)


@app.post("/documents/{document_id}/verify")
async def verify_document(document_id: str):
    doc = await verification_docs_col.find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    ocr_data = _simulate_ocr(doc["document_type"])
    confidence, rejection_reason, checks = _simulate_ai(doc["document_type"], ocr_data)
    is_valid = confidence >= 0.75
    now = datetime.utcnow()

    await verification_docs_col.update_one({"_id": document_id}, {"$set": {
        "verification_status": "verified" if is_valid else "rejected",
        "verified_at": now,
        "confidence_score": confidence,
        "rejection_reason": rejection_reason,
        "ocr_data": json.dumps(ocr_data),
    }})

    return {
        "document_id": document_id,
        "is_valid": is_valid,
        "confidence_score": confidence,
        "extracted_data": ocr_data,
        "checks_performed": checks,
        "verification_date": now.isoformat(),
    }


@app.get("/documents/{document_id}/verification-status")
async def get_verification_status(document_id: str):
    doc = await verification_docs_col.find_one({"_id": document_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "document_id": document_id,
        "status": doc.get("verification_status"),
        "uploaded_at": _fmt(doc.get("uploaded_at")),
        "verified_at": _fmt(doc.get("verified_at")),
        "rejection_reason": doc.get("rejection_reason"),
    }


@app.get("/users/{user_id}/verification-summary")
async def get_user_verification_summary(user_id: str):
    cursor = verification_docs_col.find({"user_id": user_id})
    docs = await cursor.to_list(length=1000)
    verified = sum(1 for d in docs if d.get("verification_status") == "verified")
    pending  = sum(1 for d in docs if d.get("verification_status") == "pending")
    rejected = sum(1 for d in docs if d.get("verification_status") == "rejected")
    return {
        "user_id": user_id,
        "total_documents": len(docs),
        "verified_documents": verified,
        "pending_documents": pending,
        "rejected_documents": rejected,
        "is_fully_verified": verified > 0 and pending == 0 and rejected == 0,
        "documents": [_doc_out(d) for d in docs],
    }


@app.post("/check-required-documents")
async def check_required_documents(
    user_id: str,
    subcategory_id: Optional[str] = None,
    category_id: Optional[str] = None,
):
    cni_only = False
    if category_id:
        cni_only = await _fetch_category_cni_only(category_id)

    requires_certificate = False
    if not cni_only and subcategory_id:
        requires_certificate = await _fetch_subcategory_requires_cert(subcategory_id)

    cursor = verification_docs_col.find({"user_id": user_id})
    docs = await cursor.to_list(length=1000)

    id_verified = any(
        d.get("document_type") == "id_card" and d.get("verification_status") == "verified"
        for d in docs
    )
    if not id_verified:
        return {"all_documents_verified": False, "cni_only": cni_only,
                "missing_documents": ["carte d'identite"],
                "message": "La carte d'identite est requise pour tous les metiers"}

    if requires_certificate:
        cert_verified = any(
            d.get("document_type") in ["diploma", "certificate", "professional_card"]
            and d.get("verification_status") == "verified"
            for d in docs
        )
        if not cert_verified:
            return {"all_documents_verified": False, "cni_only": cni_only,
                    "missing_documents": ["attestation de competence ou diplome"],
                    "message": "Ce metier necessite une attestation de competence verifiee"}

    return {
        "all_documents_verified": True,
        "missing_documents": [],
        "cni_only": cni_only,
        "message": "Tous les documents requis sont verifies",
    }


@app.post("/verify-provider-registration")
async def verify_provider_registration(
    user_id: str = Form(...),
    category_name: str = Form(...),
    category_id: Optional[str] = Form(None),
    cni_file: UploadFile = File(...),
    certificate_file: Optional[UploadFile] = File(None),
):
    errors = []
    results = {}
    now = datetime.utcnow()

    cni_only = await _fetch_category_cni_only(category_id) if category_id else False

    # ── CNI ────────────────────────────────────────────────────────────────────
    cni_bytes = await cni_file.read()
    _check_file(cni_bytes, cni_file.filename or "cni")
    cni_id = str(uuid.uuid4())
    cni_ocr = _simulate_ocr("id_card")
    cni_conf, cni_rejection, _ = _simulate_ai("id_card", cni_ocr)
    cni_valid = cni_conf >= 0.75 and not cni_rejection and len(cni_bytes) > 0

    cni_doc = {
        "_id": cni_id,
        "user_id": user_id,
        "document_type": "id_card",
        "document_name": cni_file.filename or "cni",
        "file_url": f"/storage/{user_id}/cni",
        "verification_status": "verified" if cni_valid else "rejected",
        "ocr_data": json.dumps(cni_ocr),
        "confidence_score": cni_conf,
        "rejection_reason": cni_rejection,
        "uploaded_at": now,
        "verified_at": now,
    }
    await verification_docs_col.insert_one(cni_doc)

    results["cni"] = {
        "doc_id": cni_id,
        "is_valid": cni_valid,
        "confidence": round(cni_conf * 100),
        "holder_name": cni_ocr.get("full_name"),
    }
    if not cni_valid:
        errors.append(cni_rejection or "CNI invalide ou fichier non reconnu")

    # ── Certificate (skipped for CNI-only categories) ──────────────────────────
    if cni_only:
        results["certificate"] = {"skipped": True,
                                  "reason": "Categorie CNI uniquement - aucun diplome requis"}
    elif certificate_file is not None:
        cert_bytes = await certificate_file.read()
        _check_file(cert_bytes, certificate_file.filename or "certificat")
        cert_id = str(uuid.uuid4())
        cert_ocr = _simulate_ocr("certificate")
        cert_conf, cert_rejection, _ = _simulate_ai("certificate", cert_ocr)
        cert_skills = cert_ocr.get("skills", [])
        cat_match = _match_category(category_name, cert_skills)
        final_conf = cert_conf if cat_match else cert_conf * 0.5
        cert_valid = final_conf >= 0.70 and not cert_rejection and len(cert_bytes) > 0

        cert_doc = {
            "_id": cert_id,
            "user_id": user_id,
            "document_type": "certificate",
            "document_name": certificate_file.filename or "certificat",
            "file_url": f"/storage/{user_id}/cert",
            "verification_status": "verified" if cert_valid else "rejected",
            "ocr_data": json.dumps(cert_ocr),
            "confidence_score": final_conf,
            "rejection_reason": cert_rejection or (
                None if cat_match else f"Certificat ne correspond pas a la categorie {category_name}"
            ),
            "uploaded_at": now,
            "verified_at": now,
        }
        await verification_docs_col.insert_one(cert_doc)

        results["certificate"] = {
            "doc_id": cert_id,
            "is_valid": cert_valid,
            "confidence": round(final_conf * 100),
            "category_match": cat_match,
        }
        if not cert_valid:
            errors.append(
                cert_rejection or f"Certificat invalide ou ne correspond pas a la categorie {category_name}"
            )
    else:
        errors.append("Un diplome ou certificat professionnel est requis pour cette categorie")

    approved = len(errors) == 0
    return {
        "approved": approved,
        "cni_only": cni_only,
        "errors": errors,
        "results": results,
        "message": (
            "Verification reussie. Votre compte prestataire a ete approuve."
            if approved
            else "Verification echouee. Veuillez corriger les erreurs."
        ),
        "verification_date": now.isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8008)
