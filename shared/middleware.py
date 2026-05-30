"""
Shared FastAPI middleware and exception handlers for all ProLink microservices.

Usage in any service:
    from shared.middleware import setup_app
    setup_app(app, logger)
"""
import uuid
import time
import logging
from typing import Callable, Any

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.types import ASGIApp


# ── Request-ID middleware ──────────────────────────────────────────────────────

class RequestIDMiddleware(BaseHTTPMiddleware):
    """Attaches X-Request-ID to every request and echoes it in the response."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        rid = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = rid
        response = await call_next(request)
        response.headers["X-Request-ID"] = rid
        return response


# ── Access-log middleware ──────────────────────────────────────────────────────

class AccessLogMiddleware(BaseHTTPMiddleware):
    """Logs method, path, status and duration for every request."""

    def __init__(self, app: ASGIApp, logger: logging.Logger):
        super().__init__(app)
        self._log = logger

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        t0 = time.perf_counter()
        response = await call_next(request)
        ms = round((time.perf_counter() - t0) * 1000, 1)
        rid = getattr(request.state, "request_id", "-")
        self._log.info(
            f"{request.method} {request.url.path} {response.status_code} {ms}ms",
            extra={
                "request_id": rid,
                "method":     request.method,
                "path":       str(request.url.path),
                "status":     response.status_code,
                "duration_ms": ms,
            },
        )
        return response


# ── Error response helper ──────────────────────────────────────────────────────

def _err(status: int, message: str, detail: Any = None, request_id: str = None) -> JSONResponse:
    body: dict = {"error": True, "status_code": status, "message": message}
    if detail is not None:
        body["detail"] = detail
    if request_id:
        body["request_id"] = request_id
    return JSONResponse(status_code=status, content=body)


# ── setup_app — call once per service ─────────────────────────────────────────

def setup_app(app: FastAPI, logger: logging.Logger) -> None:
    """
    Applies all standard middleware and exception handlers to the FastAPI app.
    Call immediately after creating the app instance.
    """
    # Order matters: outer middleware runs first on request, last on response.
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(AccessLogMiddleware, logger=logger)
    app.add_middleware(RequestIDMiddleware)

    # ── Exception handlers ─────────────────────────────────────

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        rid = getattr(request.state, "request_id", None)
        if exc.status_code >= 500:
            logger.error("HTTP %s — %s", exc.status_code, exc.detail,
                         extra={"request_id": rid})
        return _err(exc.status_code, str(exc.detail), request_id=rid)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        rid = getattr(request.state, "request_id", None)
        errors = [
            {"field": ".".join(str(l) for l in e["loc"]), "msg": e["msg"]}
            for e in exc.errors()
        ]
        logger.warning("Validation error %s", errors, extra={"request_id": rid})
        return _err(422, "Validation error", detail=errors, request_id=rid)

    @app.exception_handler(Exception)
    async def _generic(request: Request, exc: Exception) -> JSONResponse:
        rid = getattr(request.state, "request_id", None)
        logger.exception("Unhandled exception", extra={"request_id": rid})
        return _err(500, "Internal server error", request_id=rid)
