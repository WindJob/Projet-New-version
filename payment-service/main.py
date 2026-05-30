"""
Payment Service — Forfaits, Abonnements, Paiements Mobile Money & Virement
Cameroun : MTN Mobile Money | Orange Money | Virement bancaire
"""
from fastapi import FastAPI, HTTPException, Depends, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, validator
from datetime import datetime
from typing import Optional, List, Union
import asyncio, pathlib, sys, json, os, uuid, hmac, hashlib
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from sqlalchemy.orm import Session

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.db_postgresql import engine, SessionLocal, Base, get_db
from shared.logging_config import get_logger
from shared.middleware import setup_app
from models import Plan, Subscription, Payment, Transaction, PaymentConfig, DEFAULT_CONFIGS
from campay_client import campay, detect_operator, format_phone_cm

logger = get_logger("payment-service")

APP_BASE_URL   = os.getenv("APP_BASE_URL",   "http://localhost:8000")
CAMPAY_WEBHOOK = f"{APP_BASE_URL}/api/payments/webhook/campay"

SEED_PLANS = [
    {"name": "Standard",
     "description": "Forfait gratuit de base",
     "price": 0.0, "currency": "XAF", "billing_cycle": "monthly",
     "features": json.dumps(["Profil basique", "5 propositions/mois", "Recherche limitée"])},
    {"name": "Pro",
     "description": "Pour les prestataires actifs",
     "price": 49000.0, "currency": "XAF", "billing_cycle": "monthly",
     "features": json.dumps(["30 propositions/mois", "Badge Pro vérifié",
                              "Analytics de base", "Priorité dans les recherches",
                              "Support prioritaire"])},
    {"name": "Elite",
     "description": "Pour maximiser votre visibilité",
     "price": 89000.0, "currency": "XAF", "billing_cycle": "monthly",
     "features": json.dumps(["60 propositions/mois", "Badge Elite ⭐", "Analytics avancées",
                              "Top des résultats", "Support 24/7"])},
    {"name": "Premium",
     "description": "Pour les experts du marché",
     "price": 149000.0, "currency": "XAF", "billing_cycle": "monthly",
     "features": json.dumps(["Propositions illimitées", "Position #1 dans les recherches",
                              "Badge Premium 🏆", "Analytics premium + exports",
                              "Support 24/7 + manager dédié",
                              "Accès anticipé nouvelles fonctionnalités"])},
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            db = SessionLocal()
            try:
                # Seed plans
                if db.query(Plan).count() == 0:
                    for p in SEED_PLANS:
                        db.add(Plan(**p))
                    db.commit()
                # Seed default payment configs
                existing_keys = {c.key for c in db.query(PaymentConfig).all()}
                for cfg in DEFAULT_CONFIGS:
                    if cfg["key"] not in existing_keys:
                        db.add(PaymentConfig(**cfg))
                db.commit()
            finally:
                db.close()
            logger.info("payment-service DB initialisée")
            break
        except Exception as e:
            logger.warning(f"DB retry {attempt+1}/5: {e}")
            if attempt < 4:
                await asyncio.sleep(3)
    yield


app = FastAPI(title="Payment Service", version="2.0.0", lifespan=lifespan)
setup_app(app, logger)

ALLOWED_ORIGINS = [o.strip() for o in os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000").split(",")]
app.add_middleware(
    CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


# ══════════════════════════════════════════════════════════════════════════════
# Schemas
# ══════════════════════════════════════════════════════════════════════════════

class SubscriptionCreate(BaseModel):
    user_id: str
    plan_id: int
    payment_method: str = "mtn"


class InitiatePaymentRequest(BaseModel):
    user_id:        str
    plan_id:        int
    payment_method: str          # mtn | orange | bank
    phone_number:   Optional[str] = None
    billing_cycle:  str = "monthly"

    @validator("payment_method")
    def validate_method(cls, v):
        if v not in ("mtn", "orange", "bank"):
            raise ValueError("payment_method must be mtn, orange or bank")
        return v


class PaymentCreate(BaseModel):
    user_id:         str
    subscription_id: int
    amount:          float
    currency:        str = "XAF"
    payment_method:  str = "mtn"


class PlanCreate(BaseModel):
    name:          str
    price:         float = 0.0
    description:   str = ""
    currency:      str = "XAF"
    billing_cycle: str = "monthly"
    duration_days: int = 30
    features:      Union[List[str], str] = ""


class ConfigUpsert(BaseModel):
    key:       str
    value:     str
    label:     Optional[str] = None
    is_secret: Optional[bool] = None


class ConfigBulkUpsert(BaseModel):
    configs: List[ConfigUpsert]


# ── Response schemas ─────────────────────────────────────────────────────────

class PlanResponse(BaseModel):
    id: int; name: str; description: str; price: float
    currency: str; billing_cycle: str; features: List[str]; is_active: bool

class SubscriptionResponse(BaseModel):
    id: int; user_id: str; plan_id: int; status: str
    start_date: str; end_date: str; created_at: str

class PaymentResponse(BaseModel):
    id: int; user_id: str; subscription_id: int; amount: float
    currency: str; payment_method: str; status: str
    campay_reference: Optional[str]; phone_number: Optional[str]
    operator: Optional[str]; transaction_id: Optional[str]
    failure_reason: Optional[str]; created_at: str

class InitiatePaymentResponse(BaseModel):
    payment_id:       int
    subscription_id:  int
    status:           str          # pending | processing | awaiting_transfer
    campay_reference: Optional[str] = None
    amount:           float
    currency:         str
    payment_method:   str
    operator:         Optional[str] = None
    # Bank transfer fields
    bank_details:     Optional[dict] = None
    transfer_ref:     Optional[str] = None
    message:          str = ""


# ══════════════════════════════════════════════════════════════════════════════
# Helpers
# ══════════════════════════════════════════════════════════════════════════════

def _plan_resp(p: Plan) -> PlanResponse:
    try:   features = json.loads(p.features) if p.features else []
    except: features = []
    return PlanResponse(id=p.id, name=p.name, description=p.description or "",
                        price=p.price, currency=p.currency,
                        billing_cycle=p.billing_cycle, features=features,
                        is_active=p.is_active)

def _sub_resp(s: Subscription) -> SubscriptionResponse:
    return SubscriptionResponse(
        id=s.id, user_id=str(s.user_id), plan_id=s.plan_id, status=s.status,
        start_date=s.start_date.isoformat(), end_date=s.end_date.isoformat(),
        created_at=s.created_at.isoformat())

def _pay_resp(p: Payment) -> PaymentResponse:
    return PaymentResponse(
        id=p.id, user_id=str(p.user_id), subscription_id=p.subscription_id,
        amount=p.amount, currency=p.currency, payment_method=p.payment_method,
        status=p.status, campay_reference=p.campay_reference,
        phone_number=p.phone_number, operator=p.operator,
        transaction_id=p.transaction_id, failure_reason=p.failure_reason,
        created_at=p.created_at.isoformat())

def _next_month(dt: datetime) -> datetime:
    return datetime(dt.year + (dt.month // 12), (dt.month % 12) + 1, dt.day)

def _end_date(plan: Plan, start: datetime) -> datetime:
    if plan.billing_cycle == "annual":
        return datetime(start.year + 1, start.month, start.day)
    return _next_month(start)

def _get_config(db: Session, key: str, default: str = "") -> str:
    cfg = db.query(PaymentConfig).filter(PaymentConfig.key == key).first()
    return cfg.value if cfg and cfg.value else default

def _get_all_configs(db: Session) -> dict:
    return {c.key: c for c in db.query(PaymentConfig).all()}


# ══════════════════════════════════════════════════════════════════════════════
# Health
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/health")
async def health(db: Session = Depends(get_db)):
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": True}
    except Exception:
        return {"status": "degraded", "database": False}


# ══════════════════════════════════════════════════════════════════════════════
# Plans
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/plans", response_model=List[PlanResponse])
async def list_plans(active_only: bool = True, db: Session = Depends(get_db)):
    q = db.query(Plan)
    if active_only:
        q = q.filter(Plan.is_active == True)
    return [_plan_resp(p) for p in q.all()]

@app.get("/plans/{plan_id}", response_model=PlanResponse)
async def get_plan(plan_id: int, db: Session = Depends(get_db)):
    plan = db.query(Plan).filter(Plan.id == plan_id).first()
    if not plan:
        raise HTTPException(404, "Plan not found")
    return _plan_resp(plan)

@app.post("/plans", response_model=PlanResponse)
async def create_plan(data: PlanCreate, db: Session = Depends(get_db)):
    if isinstance(data.features, list):
        fl = [f.strip() for f in data.features if f.strip()]
    else:
        fl = [f.strip() for f in data.features.split(',') if f.strip()] if data.features else []
    plan = Plan(name=data.name, description=data.description, price=data.price,
                currency=data.currency, billing_cycle=data.billing_cycle,
                features=json.dumps(fl), is_active=True)
    db.add(plan); db.commit(); db.refresh(plan)
    return _plan_resp(plan)

@app.put("/plans/{plan_id}", response_model=PlanResponse)
async def update_plan(plan_id: int, data: PlanCreate, db: Session = Depends(get_db)):
    plan = db.query(Plan).filter(Plan.id == plan_id).first()
    if not plan:
        raise HTTPException(404, "Plan not found")
    if isinstance(data.features, list):
        fl = [f.strip() for f in data.features if f.strip()]
    else:
        fl = [f.strip() for f in data.features.split(',') if f.strip()] if data.features else []
    plan.name = data.name; plan.description = data.description
    plan.price = data.price; plan.currency = data.currency
    plan.billing_cycle = data.billing_cycle; plan.features = json.dumps(fl)
    db.commit(); db.refresh(plan)
    return _plan_resp(plan)

@app.delete("/plans/{plan_id}")
async def delete_plan(plan_id: int, db: Session = Depends(get_db)):
    plan = db.query(Plan).filter(Plan.id == plan_id).first()
    if not plan:
        raise HTTPException(404, "Plan not found")
    plan.is_active = False; db.commit()
    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Payment Config (Admin)
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/config")
async def get_payment_config(db: Session = Depends(get_db)):
    """Retourne toute la config (admin only — secrets inclus)."""
    configs = db.query(PaymentConfig).all()
    return {
        c.key: {"value": c.value, "label": c.label, "is_secret": c.is_secret}
        for c in configs
    }

@app.get("/config/public")
async def get_public_config(db: Session = Depends(get_db)):
    """Retourne la config publique (comptes de réception, coordonnées bancaires)."""
    configs = db.query(PaymentConfig).filter(PaymentConfig.is_secret == False).all()
    return {c.key: c.value for c in configs}

@app.post("/config")
async def upsert_config(data: ConfigBulkUpsert, db: Session = Depends(get_db)):
    """Upsert un ou plusieurs paramètres de configuration."""
    existing = {c.key: c for c in db.query(PaymentConfig).all()}
    for item in data.configs:
        if item.key in existing:
            existing[item.key].value = item.value
            if item.label is not None:
                existing[item.key].label = item.label
            if item.is_secret is not None:
                existing[item.key].is_secret = item.is_secret
        else:
            db.add(PaymentConfig(
                key=item.key, value=item.value,
                label=item.label or item.key,
                is_secret=item.is_secret or False,
            ))
    db.commit()
    return {"ok": True, "updated": len(data.configs)}


# ══════════════════════════════════════════════════════════════════════════════
# Initiate Payment (MTN / Orange / Bank Transfer)
# ══════════════════════════════════════════════════════════════════════════════

@app.post("/initiate", response_model=InitiatePaymentResponse)
async def initiate_payment(
    data: InitiatePaymentRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    plan = db.query(Plan).filter(Plan.id == data.plan_id, Plan.is_active == True).first()
    if not plan:
        raise HTTPException(404, "Forfait introuvable")
    if plan.price == 0:
        raise HTTPException(400, "Ce forfait est gratuit — pas de paiement requis")

    # ── Annuler les abonnements actifs existants ─────────────────────────────
    for sub in db.query(Subscription).filter(
        Subscription.user_id == data.user_id,
        Subscription.status == "active",
    ).all():
        sub.status = "cancelled"
        sub.cancelled_at = datetime.utcnow()

    now = datetime.utcnow()
    sub = Subscription(
        user_id=data.user_id, plan_id=plan.id,
        status="pending",
        start_date=now,
        end_date=_end_date(plan, now),
    )
    db.add(sub); db.flush()

    ext_ref = f"MNW-{sub.id}-{int(now.timestamp())}"

    # ── Mobile Money ─────────────────────────────────────────────────────────
    if data.payment_method in ("mtn", "orange"):
        if not data.phone_number:
            raise HTTPException(400, "Numéro de téléphone requis pour Mobile Money")

        operator = detect_operator(data.phone_number)
        if operator == "unknown":
            raise HTTPException(400, "Numéro non reconnu. Utilisez un numéro MTN ou Orange Cameroun")
        if data.payment_method == "mtn" and operator != "mtn":
            raise HTTPException(400, "Ce numéro n'est pas un numéro MTN")
        if data.payment_method == "orange" and operator != "orange":
            raise HTTPException(400, "Ce numéro n'est pas un numéro Orange")

        pmt = Payment(
            user_id=data.user_id, subscription_id=sub.id,
            amount=plan.price, currency=plan.currency,
            payment_method=data.payment_method,
            phone_number=data.phone_number, operator=operator,
            status="processing",
        )
        db.add(pmt); db.flush()

        # Appel Campay
        try:
            campay_resp = await campay.collect(
                amount=int(plan.price),
                phone=data.phone_number,
                description=f"Forfait {plan.name} — MENWork",
                external_ref=ext_ref,
                webhook_url=CAMPAY_WEBHOOK,
            )
            campay_ref = campay_resp.get("reference", "")
            pmt.campay_reference = campay_ref
            pmt.transaction_id   = ext_ref
            db.commit()

            return InitiatePaymentResponse(
                payment_id=pmt.id, subscription_id=sub.id,
                status="processing", campay_reference=campay_ref,
                amount=plan.price, currency=plan.currency,
                payment_method=data.payment_method, operator=operator,
                message="Vérifiez votre téléphone et confirmez le paiement USSD.",
            )
        except Exception as e:
            logger.error(f"Campay collect error: {e}")
            pmt.status = "failed"
            pmt.failure_reason = str(e)
            sub.status = "cancelled"
            db.commit()
            raise HTTPException(502, f"Erreur opérateur Mobile Money : {e}")

    # ── Virement bancaire ─────────────────────────────────────────────────────
    transfer_ref = f"MNW-{data.user_id[:6].upper()}-{int(now.timestamp()) % 100000}"
    pmt = Payment(
        user_id=data.user_id, subscription_id=sub.id,
        amount=plan.price, currency=plan.currency,
        payment_method="bank", operator="bank",
        status="awaiting_transfer",
        transaction_id=transfer_ref,
    )
    db.add(pmt); db.commit()

    bank_details = {
        "bank_name":    _get_config(db, "bank_name",    "Ecobank Cameroun"),
        "account":      _get_config(db, "bank_account", "—"),
        "holder":       _get_config(db, "bank_holder",  "MENWork SAS"),
        "rib":          _get_config(db, "bank_rib",     "—"),
        "swift":        _get_config(db, "bank_swift",   "ECOCMCMX"),
        "branch":       _get_config(db, "bank_branch",  "—"),
        "amount":       int(plan.price),
        "currency":     plan.currency,
    }

    return InitiatePaymentResponse(
        payment_id=pmt.id, subscription_id=sub.id,
        status="awaiting_transfer",
        amount=plan.price, currency=plan.currency,
        payment_method="bank",
        bank_details=bank_details,
        transfer_ref=transfer_ref,
        message="Effectuez le virement avec la référence indiquée. Votre abonnement sera activé dans 24h après confirmation.",
    )


# ══════════════════════════════════════════════════════════════════════════════
# Check payment status (polling)
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/check/{campay_reference}")
async def check_payment_status(campay_reference: str, db: Session = Depends(get_db)):
    """Interroge Campay et met à jour le statut du paiement."""
    pmt = db.query(Payment).filter(
        Payment.campay_reference == campay_reference).first()
    if not pmt:
        raise HTTPException(404, "Paiement introuvable")

    # Si déjà résolu, retourner directement
    if pmt.status in ("completed", "failed"):
        return {"status": pmt.status, "payment_id": pmt.id,
                "campay_reference": campay_reference}

    # Interroger Campay
    try:
        resp = await campay.check_transaction(campay_reference)
        campay_status = resp.get("status", "PENDING").upper()

        if campay_status == "SUCCESSFUL":
            pmt.status       = "completed"
            pmt.completed_at = datetime.utcnow()
            sub = db.query(Subscription).filter(
                Subscription.id == pmt.subscription_id).first()
            if sub:
                sub.status = "active"
            db.commit()
        elif campay_status == "FAILED":
            pmt.status         = "failed"
            pmt.failure_reason = resp.get("message", "Paiement refusé par l'opérateur")
            sub = db.query(Subscription).filter(
                Subscription.id == pmt.subscription_id).first()
            if sub:
                sub.status = "cancelled"
            db.commit()

        return {
            "status":           pmt.status,
            "campay_status":    campay_status,
            "payment_id":       pmt.id,
            "campay_reference": campay_reference,
            "amount":           pmt.amount,
            "operator":         pmt.operator,
        }
    except Exception as e:
        logger.warning(f"Campay check error for {campay_reference}: {e}")
        return {"status": pmt.status, "payment_id": pmt.id,
                "campay_reference": campay_reference, "error": str(e)}


# ══════════════════════════════════════════════════════════════════════════════
# Campay Webhook
# ══════════════════════════════════════════════════════════════════════════════

@app.post("/webhook/campay")
async def campay_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Reçoit les notifications de paiement de Campay.
    Campay envoie: {reference, status, amount, currency, operator, ...}
    """
    body = await request.body()
    data = await request.json()

    # Vérification optionnelle de signature (si configuré)
    secret = _get_config(db, "campay_webhook_secret", "")
    if secret:
        sig = request.headers.get("X-Campay-Signature", "")
        expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            logger.warning("Campay webhook signature mismatch")
            raise HTTPException(401, "Invalid signature")

    campay_ref    = data.get("reference", "")
    campay_status = data.get("status", "").upper()

    logger.info(f"Campay webhook: ref={campay_ref} status={campay_status}")

    pmt = db.query(Payment).filter(
        Payment.campay_reference == campay_ref).first()
    if not pmt:
        logger.warning(f"Campay webhook: paiement introuvable pour ref={campay_ref}")
        return {"ok": True}

    if campay_status == "SUCCESSFUL" and pmt.status != "completed":
        pmt.status       = "completed"
        pmt.completed_at = datetime.utcnow()
        pmt.transaction_id = data.get("operator_reference") or pmt.transaction_id
        sub = db.query(Subscription).filter(
            Subscription.id == pmt.subscription_id).first()
        if sub:
            sub.status = "active"
        db.commit()
        logger.info(f"Paiement {pmt.id} confirmé via webhook Campay ✓")

    elif campay_status == "FAILED" and pmt.status not in ("completed", "failed"):
        pmt.status         = "failed"
        pmt.failure_reason = data.get("message", "Refusé par l'opérateur")
        sub = db.query(Subscription).filter(
            Subscription.id == pmt.subscription_id).first()
        if sub:
            sub.status = "cancelled"
        db.commit()
        logger.info(f"Paiement {pmt.id} échoué via webhook Campay ✗")

    return {"ok": True}


# ══════════════════════════════════════════════════════════════════════════════
# Subscriptions
# ══════════════════════════════════════════════════════════════════════════════

@app.post("/subscriptions", response_model=SubscriptionResponse)
async def create_subscription(data: SubscriptionCreate, db: Session = Depends(get_db)):
    """Route de compatibilité (forfait Standard gratuit)."""
    plan = db.query(Plan).filter(Plan.id == data.plan_id).first()
    if not plan:
        raise HTTPException(404, "Plan not found")
    for sub in db.query(Subscription).filter(
        Subscription.user_id == data.user_id, Subscription.status == "active"
    ).all():
        sub.status = "cancelled"; sub.cancelled_at = datetime.utcnow()
    now = datetime.utcnow()
    sub = Subscription(user_id=data.user_id, plan_id=plan.id,
                       status="active" if plan.price == 0 else "pending",
                       start_date=now, end_date=_end_date(plan, now))
    db.add(sub); db.flush()
    pmt_status = "completed" if plan.price == 0 else "pending"
    pmt = Payment(user_id=data.user_id, subscription_id=sub.id,
                  amount=plan.price, currency=plan.currency,
                  payment_method=data.payment_method, status=pmt_status)
    db.add(pmt); db.commit(); db.refresh(sub)
    return _sub_resp(sub)

@app.get("/subscriptions", response_model=List[SubscriptionResponse])
async def list_subscriptions(
    user_id: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    q = db.query(Subscription)
    if user_id:
        q = q.filter(Subscription.user_id == user_id)
    if status:
        q = q.filter(Subscription.status == status)
    return [_sub_resp(s) for s in q.order_by(Subscription.created_at.desc()).limit(limit).all()]

@app.get("/subscriptions/{subscription_id}", response_model=SubscriptionResponse)
async def get_subscription(subscription_id: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not sub:
        raise HTTPException(404, "Subscription not found")
    return _sub_resp(sub)

@app.put("/subscriptions/{subscription_id}/cancel")
async def cancel_subscription(subscription_id: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not sub:
        raise HTTPException(404, "Subscription not found")
    sub.status = "cancelled"; sub.cancelled_at = datetime.utcnow()
    db.commit()
    return {"message": "Subscription cancelled"}

@app.post("/subscriptions/{subscription_id}/renew")
async def renew_subscription(subscription_id: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not sub:
        raise HTTPException(404, "Subscription not found")
    sub.end_date = _next_month(sub.end_date); sub.status = "active"
    pmt = Payment(user_id=sub.user_id, subscription_id=sub.id,
                  amount=sub.plan.price, currency=sub.plan.currency,
                  payment_method="card", status="pending")
    db.add(pmt); db.commit()
    return {"message": "Subscription renewed", "new_end_date": sub.end_date.isoformat()}


# ══════════════════════════════════════════════════════════════════════════════
# Payments
# ══════════════════════════════════════════════════════════════════════════════

@app.post("/payments", response_model=PaymentResponse)
async def create_payment(data: PaymentCreate, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == data.subscription_id).first()
    if not sub:
        raise HTTPException(404, "Subscription not found")
    pmt = Payment(user_id=data.user_id, subscription_id=data.subscription_id,
                  amount=data.amount, currency=data.currency,
                  payment_method=data.payment_method, status="pending")
    db.add(pmt); db.commit(); db.refresh(pmt)
    return _pay_resp(pmt)

@app.get("/payments", response_model=List[PaymentResponse])
async def list_payments(
    user_id: Optional[str] = None,
    subscription_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Payment)
    if user_id:             q = q.filter(Payment.user_id == user_id)
    if subscription_id:     q = q.filter(Payment.subscription_id == subscription_id)
    if status:              q = q.filter(Payment.status == status)
    return [_pay_resp(p) for p in q.order_by(Payment.created_at.desc()).all()]

@app.get("/payments/{payment_id}", response_model=PaymentResponse)
async def get_payment(payment_id: int, db: Session = Depends(get_db)):
    pmt = db.query(Payment).filter(Payment.id == payment_id).first()
    if not pmt:
        raise HTTPException(404, "Payment not found")
    return _pay_resp(pmt)

@app.put("/payments/{payment_id}/complete")
async def complete_payment(payment_id: int, transaction_id: str,
                            db: Session = Depends(get_db)):
    pmt = db.query(Payment).filter(Payment.id == payment_id).first()
    if not pmt:
        raise HTTPException(404, "Payment not found")
    pmt.status = "completed"; pmt.transaction_id = transaction_id
    pmt.completed_at = datetime.utcnow()
    sub = db.query(Subscription).filter(
        Subscription.id == pmt.subscription_id).first()
    if sub:
        sub.status = "active"
    txn = Transaction(payment_id=pmt.id, transaction_id=transaction_id,
                      amount=pmt.amount, currency=pmt.currency, status="completed")
    db.add(txn); db.commit()
    return {"message": "Payment completed"}

@app.put("/payments/{payment_id}/confirm-transfer")
async def confirm_bank_transfer(payment_id: int, db: Session = Depends(get_db)):
    """Confirmation manuelle d'un virement bancaire (par l'admin)."""
    pmt = db.query(Payment).filter(Payment.id == payment_id).first()
    if not pmt:
        raise HTTPException(404, "Payment not found")
    if pmt.payment_method != "bank":
        raise HTTPException(400, "Ce paiement n'est pas un virement bancaire")
    pmt.status = "completed"; pmt.completed_at = datetime.utcnow()
    sub = db.query(Subscription).filter(
        Subscription.id == pmt.subscription_id).first()
    if sub:
        sub.status = "active"
    db.commit()
    return {"message": "Virement confirmé — abonnement activé"}

@app.put("/payments/{payment_id}/fail")
async def fail_payment(payment_id: int, reason: str, db: Session = Depends(get_db)):
    pmt = db.query(Payment).filter(Payment.id == payment_id).first()
    if not pmt:
        raise HTTPException(404, "Payment not found")
    pmt.status = "failed"; pmt.failure_reason = reason
    sub = db.query(Subscription).filter(
        Subscription.id == pmt.subscription_id).first()
    if sub:
        sub.status = "cancelled"
    db.commit()
    return {"message": "Payment failed", "reason": reason}


# ══════════════════════════════════════════════════════════════════════════════
# Stats
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/stats/revenue")
async def get_revenue_stats(db: Session = Depends(get_db)):
    completed  = db.query(Payment).filter(Payment.status == "completed").all()
    total      = sum(p.amount for p in completed)
    by_plan: dict = {}
    by_method: dict = {}
    for pmt in completed:
        sub = db.query(Subscription).filter(
            Subscription.id == pmt.subscription_id).first()
        if sub and sub.plan:
            name = sub.plan.name
            by_plan[name] = by_plan.get(name, 0) + pmt.amount
        m = pmt.payment_method or "other"
        by_method[m] = by_method.get(m, 0) + pmt.amount
    pending_count = db.query(Payment).filter(
        Payment.status.in_(["processing", "awaiting_transfer"])).count()
    return {
        "total_revenue":     round(total, 2),
        "total_transactions": len(completed),
        "pending_count":     pending_count,
        "revenue_by_plan":   {k: round(v, 2) for k, v in by_plan.items()},
        "revenue_by_method": {k: round(v, 2) for k, v in by_method.items()},
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8007)
