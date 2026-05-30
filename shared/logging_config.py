"""
Shared logging configuration for all ProLink microservices.
Provides structured JSON logs with file rotation.
"""
import logging
import logging.handlers
import json
import os
import sys
from datetime import datetime, timezone


class _JSONFormatter(logging.Formatter):
    """Emits one JSON object per log line."""

    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "ts":      datetime.now(timezone.utc).isoformat(),
            "level":   record.levelname,
            "logger":  record.name,
            "msg":     record.getMessage(),
        }
        if record.exc_info:
            entry["exc"] = self.formatException(record.exc_info)
        # Any extra keys set on the record (e.g. request_id, path, status)
        for key in ("request_id", "method", "path", "status", "duration_ms"):
            if hasattr(record, key):
                entry[key] = getattr(record, key)
        return json.dumps(entry, ensure_ascii=False)


def get_logger(name: str) -> logging.Logger:
    """
    Returns a configured logger.
    - Console: INFO and above (human-readable JSON)
    - File: DEBUG and above, rotating 10 MB x 5 files
    Call once at module level: logger = get_logger(__name__)
    """
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger          # already configured — avoid duplicate handlers

    logger.setLevel(logging.DEBUG)
    logger.propagate = False

    fmt = _JSONFormatter()

    # ── Console ────────────────────────────────────────────────
    sh = logging.StreamHandler(sys.stdout)
    sh.setLevel(logging.INFO)
    sh.setFormatter(fmt)
    sh.stream.reconfigure(encoding="utf-8", errors="replace")  # Windows-safe
    logger.addHandler(sh)

    # ── Rotating file ──────────────────────────────────────────
    logs_dir = os.path.join(os.path.dirname(__file__), "..", "logs")
    os.makedirs(logs_dir, exist_ok=True)
    safe_name = name.replace(".", "-").replace(" ", "_")
    fh = logging.handlers.RotatingFileHandler(
        os.path.join(logs_dir, f"{safe_name}.log"),
        maxBytes=10 * 1024 * 1024,
        backupCount=5,
        encoding="utf-8",
    )
    fh.setLevel(logging.DEBUG)
    fh.setFormatter(fmt)
    logger.addHandler(fh)

    return logger
