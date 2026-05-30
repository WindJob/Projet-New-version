"""
API Gateway — Point d'entree unique pour la plateforme ProLink
"""
import os, asyncio, pathlib, sys, time
from collections import defaultdict
from typing import Optional

import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv

load_dotenv(pathlib.Path(__file__).parent.parent / '.env')

sys.path.insert(0, str(pathlib.Path(__file__).parent.parent))
from shared.logging_config import get_logger
from shared.middleware import setup_app

logger = get_logger("api-gateway")

# ── CORS ──────────────────────────────────────────────────────────────────────
ALLOWED_ORIGINS = [o.strip() for o in
    os.getenv("ALLOWED_ORIGINS",
              "http://localhost:3000,http://localhost:8000,http://127.0.0.1:3000").split(",")]

# ── Service registry ──────────────────────────────────────────────────────────
SERVICES: dict[str, str] = {
    "auth":          os.getenv("AUTH_SERVICE_URL",          "http://localhost:8001"),
    "users":         os.getenv("USER_SERVICE_URL",          "http://localhost:8002"),
    "categories":    os.getenv("CATEGORY_SERVICE_URL",      "http://localhost:8003"),
    "content":       os.getenv("CONTENT_SERVICE_URL",       "http://localhost:8004"),
    "messages":      os.getenv("MESSAGING_SERVICE_URL",     "http://localhost:8005"),
    "reviews":       os.getenv("REVIEW_SERVICE_URL",        "http://localhost:8006"),
    "payments":      os.getenv("PAYMENT_SERVICE_URL",       "http://localhost:8007"),
    "verification":  os.getenv("VERIFICATION_SERVICE_URL",  "http://localhost:8008"),
    "notifications": os.getenv("NOTIFICATION_SERVICE_URL",  "http://localhost:8010"),
    "missions":      os.getenv("MISSION_SERVICE_URL",       "http://localhost:8011"),
    "chatbot":       os.getenv("CHATBOT_SERVICE_URL",       "http://localhost:8019"),
}

# ── Circuit-breaker state (lightweight) ──────────────────────────────────────
# Tracks consecutive failures and open-until timestamp per service
_cb_failures: dict[str, int]   = defaultdict(int)
_cb_open_until: dict[str, float] = defaultdict(float)
CB_THRESHOLD  = 5    # failures before opening
CB_RESET_SEC  = 30   # seconds the breaker stays open

def _cb_record_failure(name: str) -> None:
    _cb_failures[name] += 1
    if _cb_failures[name] >= CB_THRESHOLD:
        _cb_open_until[name] = time.time() + CB_RESET_SEC
        logger.warning("Circuit breaker OPEN for service '%s'", name)

def _cb_record_success(name: str) -> None:
    if _cb_failures[name]:
        logger.info("Circuit breaker CLOSED for service '%s'", name)
    _cb_failures[name] = 0
    _cb_open_until[name] = 0.0

def _cb_is_open(name: str) -> bool:
    until = _cb_open_until.get(name, 0.0)
    if until and time.time() < until:
        return True
    if until and time.time() >= until:
        # Half-open: allow one probe
        _cb_open_until[name] = 0.0
        _cb_failures[name]   = 0
    return False


# ── Request forwarder ─────────────────────────────────────────────────────────

_SENSITIVE_HEADERS = {"host", "content-length", "transfer-encoding"}
_MAX_RETRIES = 1          # 1 retry on 502/503/504
_TIMEOUT_SEC = 30.0

# Persistent client — one TCP connection pool shared across all requests.
# Created at startup, closed at shutdown via lifespan.
_http_client: Optional[httpx.AsyncClient] = None

async def _forward(service_name: str, service_url: str,
                   request: Request, sub_path: str) -> JSONResponse:
    if _cb_is_open(service_name):
        raise HTTPException(status_code=503,
                            detail=f"Service '{service_name}' is temporarily unavailable")

    url = f"{service_url}/{sub_path}" if sub_path else service_url + "/"
    headers = {k: v for k, v in request.headers.items()
               if k.lower() not in _SENSITIVE_HEADERS}
    params  = dict(request.query_params)
    method  = request.method

    # Read body once (only for mutating methods)
    body_bytes: Optional[bytes] = None
    body_json:  Optional[dict]  = None
    if method in ("POST", "PUT", "PATCH"):
        try:
            body_json  = await request.json()
        except Exception:
            body_bytes = await request.body()

    last_exc: Optional[Exception] = None
    client = _http_client  # module-level persistent client
    for attempt in range(_MAX_RETRIES + 1):
        try:
            if body_json is not None:
                resp = await client.request(method, url, headers=headers,
                                            json=body_json, params=params)
            elif body_bytes is not None:
                resp = await client.request(method, url, headers=headers,
                                            content=body_bytes, params=params)
            else:
                resp = await client.request(method, url, headers=headers, params=params)

            if resp.status_code in (502, 503, 504) and attempt < _MAX_RETRIES:
                logger.warning("Service '%s' returned %s — retrying (%s/%s)",
                               service_name, resp.status_code, attempt + 1, _MAX_RETRIES)
                await asyncio.sleep(0.3 * (attempt + 1))
                continue

            _cb_record_success(service_name)
            try:
                return JSONResponse(content=resp.json(), status_code=resp.status_code)
            except Exception:
                return JSONResponse(content={"message": resp.text}, status_code=resp.status_code)

        except httpx.TimeoutException as exc:
            last_exc = exc
            logger.warning("Timeout forwarding to '%s' (attempt %s)", service_name, attempt + 1)
        except (httpx.HTTPError, OSError) as exc:
            last_exc = exc
            logger.warning("Error forwarding to '%s': %s (attempt %s)",
                           service_name, exc, attempt + 1)

        if attempt < _MAX_RETRIES:
            await asyncio.sleep(0.3 * (attempt + 1))

    _cb_record_failure(service_name)
    if isinstance(last_exc, httpx.TimeoutException):
        raise HTTPException(status_code=504, detail=f"Service '{service_name}' timed out")
    raise HTTPException(status_code=503, detail=f"Service '{service_name}' unavailable")


# ── App ───────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    global _http_client
    _http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(_TIMEOUT_SEC),
        limits=httpx.Limits(
            max_keepalive_connections=20,
            max_connections=100,
            keepalive_expiry=30,
        ),
    )
    logger.info("API Gateway httpx client pool ready")
    yield
    await _http_client.aclose()
    logger.info("API Gateway httpx client pool closed")


app = FastAPI(title="ProLink API Gateway", version="2.0.0", lifespan=lifespan)
setup_app(app, logger)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.api_route("/api/{service_path:path}",
               methods=["GET", "POST", "PUT", "DELETE", "PATCH"])
async def proxy(request: Request, service_path: str):
    parts        = service_path.split("/", 1)
    service_name = parts[0]
    sub_path     = parts[1] if len(parts) > 1 else ""

    service_url = SERVICES.get(service_name)
    if not service_url:
        raise HTTPException(status_code=404,
                            detail=f"Service '{service_name}' not found. "
                                   f"Available: {sorted(SERVICES)}")

    rid = getattr(request.state, "request_id", "-")
    logger.info("Proxying %s /api/%s → %s",
                request.method, service_path, service_url,
                extra={"request_id": rid})

    return await _forward(service_name, service_url, request, sub_path)


@app.get("/health")
async def health_check():
    async def _ping(name: str, url: str) -> tuple[str, dict]:
        try:
            r = await _http_client.get(f"{url}/health", timeout=3.0)
            ok = r.status_code == 200
            return name, {"status": "up" if ok else "degraded",
                          "cb_open": _cb_is_open(name)}
        except Exception as exc:
            return name, {"status": "down", "error": str(exc)[:80],
                          "cb_open": _cb_is_open(name)}

    results = await asyncio.gather(*[_ping(n, u) for n, u in SERVICES.items()])
    services = dict(results)
    all_up = all(v["status"] == "up" for v in services.values())
    some_up = any(v["status"] == "up" for v in services.values())
    overall = "healthy" if all_up else ("degraded" if some_up else "down")
    return {"status": overall, "services": services}


@app.get("/")
async def root():
    return {
        "service": "ProLink API Gateway",
        "version": "2.0.0",
        "endpoints": [f"/api/{k}" for k in sorted(SERVICES)],
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
