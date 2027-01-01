"""Authentication routes: register, login, logout, session, CSRF."""

import time
from collections import defaultdict
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

from backend.core import auth
from backend.core import config as settings

router = APIRouter(prefix="/auth", tags=["auth"])

_attempts: dict[str, list[float]] = defaultdict(list)


def _check_rate(key: str, limit: int = 5, window_seconds: int = 60) -> None:
    now = time.time()
    window = _attempts[key]
    filtered = [t for t in window if now - t < window_seconds]
    _attempts[key] = filtered
    if len(filtered) >= limit:
        raise HTTPException(status_code=429, detail="Too many attempts. Try again later.")
    filtered.append(now)
    _attempts[key] = filtered


class RegisterRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


@router.get("/csrf")
def csrf_token(response: Response) -> dict:
    token = secrets_token()
    response.set_cookie("csrf_token", token, httponly=False, samesite="lax", path="/")
    return {"csrf_token": token}


@router.post("/register")
def register(request: RegisterRequest, req: Request):
    client_host = req.client.host if req.client else "unknown"
    _check_rate(f"register:{client_host}")
    existing = auth.get_user(request.username)
    if existing:
        raise HTTPException(status_code=409, detail="Username already registered.")
    user_id = auth.create_user(request.username, request.password, role="user")
    return {"id": user_id, "username": request.username, "role": "user"}


@router.post("/login")
def login(request: LoginRequest, req: Request, response: Response):
    client_host = req.client.host if req.client else "unknown"
    _check_rate(f"login:{client_host}:{request.username}")
    user = auth.get_user(request.username)
    if not user or not auth.verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    session_id = auth.create_session(user["id"])
    response.set_cookie(
        "session_id",
        session_id,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=settings.ZELQI_SESSION_IDLE_MINUTES * 60,
    )
    return {"username": user["username"], "role": user["role"]}


@router.post("/logout")
def logout(req: Request, response: Response):
    session_id = req.cookies.get("session_id")
    auth.revoke_session(session_id)
    response.delete_cookie("session_id", path="/")
    csrf = req.cookies.get("csrf_token")
    if csrf:
        response.delete_cookie("csrf_token", path="/")
    return {"logged_out": True}


@router.get("/me")
def me(req: Request) -> dict:
    session_id = req.cookies.get("session_id")
    info = auth.validate_session(session_id)
    if not info:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return info


def secrets_token() -> str:
    import secrets

    return secrets.token_urlsafe(24)
