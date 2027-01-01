from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import router
from backend.core.config import CORS_ORIGINS, VERSION
from backend.core.database import initialize_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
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


@app.get("/")
def root():
    return {
        "name": "ZELQI",
        "version": VERSION,
        "status": "running",
        "health": "/api/health",
        "documentation": "/docs",
    }
