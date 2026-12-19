import os
from dotenv import load_dotenv

load_dotenv()

APP_NAME = "ZELQI"
VERSION = "0.2.0"

AI_PROVIDER = os.getenv("AI_PROVIDER", "mock")
AI_API_KEY = os.getenv("AI_API_KEY", "")
AI_BASE_URL = os.getenv("AI_BASE_URL", "")
AI_MODEL = os.getenv("AI_MODEL", "")

DATABASE_PATH = os.getenv("DATABASE_PATH", "database/zelqi.db")
UPLOAD_DIR = "storage/uploads"
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "20"))
