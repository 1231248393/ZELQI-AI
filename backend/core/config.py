import os
from pathlib import Path
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

APP_NAME = "ZELQI"
VERSION = "0.5.0"

AI_PROVIDER = os.getenv("AI_PROVIDER", "ollama").strip().lower()
AI_API_KEY = os.getenv("AI_API_KEY", "").strip()
AI_BASE_URL = os.getenv("AI_BASE_URL", "").strip()
AI_MODEL = os.getenv("AI_MODEL", "qwen3:1.7b" if os.getenv("AI_PROVIDER", "ollama").strip().lower() == "ollama" else "").strip()
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").strip().rstrip("/")


def _project_path(value: str) -> str:
    path = Path(value).expanduser()
    return str(path if path.is_absolute() else PROJECT_ROOT / path)


DATABASE_PATH = _project_path(os.getenv("DATABASE_PATH", "database/zelqi.db"))
UPLOAD_DIR = _project_path(os.getenv("UPLOAD_DIR", "storage/uploads"))
MAX_UPLOAD_MB = max(1, int(os.getenv("MAX_UPLOAD_MB", "20")))


def _csv_env(name: str, default: str) -> list[str]:
    value = os.getenv(name, default)
    return [item.strip().rstrip("/") for item in value.split(",") if item.strip()]


CORS_ORIGINS = _csv_env(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
)

# ---- authentication ----
ZELQI_AUTH_ENABLED = os.getenv("ZELQI_AUTH_ENABLED", "true").strip().lower() not in {"0", "false", "no"}
ZELQI_SESSION_IDLE_MINUTES = max(1, int(os.getenv("ZELQI_SESSION_IDLE_MINUTES", "30")))
ZELQI_SESSION_ABSOLUTE_HOURS = max(1, int(os.getenv("ZELQI_SESSION_ABSOLUTE_HOURS", "12")))
ZELQI_BOOTSTRAP_ADMIN_USER = os.getenv("ZELQI_BOOTSTRAP_ADMIN_USER", "").strip().lower()
ZELQI_BOOTSTRAP_ADMIN_PASSWORD = os.getenv("ZELQI_BOOTSTRAP_ADMIN_PASSWORD", "").strip()

# ---- mobile API access / abuse protection ----
# Static bearer token for the mobile client. When set, requests presenting it
# (Authorization: Bearer or X-API-Key) are authenticated as the dedicated
# "mobile" user. Leave empty to require session cookies only.
MOBILE_API_TOKEN = os.getenv("MOBILE_API_TOKEN", "").strip()
CHAT_RATE_LIMIT_PER_MINUTE = max(1, int(os.getenv("CHAT_RATE_LIMIT_PER_MINUTE", "20")))
CHAT_RATE_LIMIT_PER_HOUR = max(1, int(os.getenv("CHAT_RATE_LIMIT_PER_HOUR", "100")))
