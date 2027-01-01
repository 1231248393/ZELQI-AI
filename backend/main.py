from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import router
from backend.api.auth_routes import router as auth_router
from backend.core.config import CORS_ORIGINS, VERSION
from backend.core import config as settings
from backend.core.database import initialize_database
from backend.core import auth as auth_core


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    auth_core.initialize_auth_tables()
    if settings.ZELQI_BOOTSTRAP_ADMIN_USER and settings.ZELQI_BOOTSTRAP_ADMIN_PASSWORD:
        auth_core.bootstrap_admin(
            settings.ZELQI_BOOTSTRAP_ADMIN_USER,
            settings.ZELQI_BOOTSTRAP_ADMIN_PASSWORD,
        )
    yield


app = FastAPI(
    title="ZELQI AI Platform",
    version=VERSION,
    description="Unified AI platform for Web, Desktop and Mobile",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")
app.include_router(auth_router, prefix="/api")


@app.get("/")
def root():
    return {
        "name": "ZELQI",
        "version": VERSION,
        "status": "running",
        "health": "/api/health",
        "documentation": "/docs",
    }
