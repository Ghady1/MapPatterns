from pathlib import Path
import os


BASE_DIR = Path(__file__).resolve().parents[1]
STATIC_DIR = Path(os.environ.get("MAP_PATTERNS_STATIC_DIR", BASE_DIR / "static"))
SESSION_ROOT = STATIC_DIR / "sessions"


def _cors_origins() -> list[str]:
    raw = os.environ.get("MAP_PATTERNS_CORS_ORIGINS", "*")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


CORS_ORIGINS = _cors_origins()

MAX_UPLOAD_SIZE = 15 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg"}
ALLOWED_SUFFIXES = {".png", ".jpg", ".jpeg"}

MIN_COLORS = 2
MAX_COLORS = 14
AUTO_MIN_COLORS = 2
AUTO_MAX_COLORS = 12
CLUSTER_SAMPLE_SIZE = 60000
RANDOM_STATE = 42


def ensure_storage() -> None:
    SESSION_ROOT.mkdir(parents=True, exist_ok=True)
