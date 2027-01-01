"""Authentication core: users, sessions, Argon2id password hashing."""

import secrets
import sqlite3
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from backend.core import config as settings

DB_PATH = Path(settings.DATABASE_PATH)
ph = PasswordHasher()

_rate_attempts = defaultdict(list)


def connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(DB_PATH), timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_auth_tables() -> None:
    connection = connect()
    try:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at TEXT NOT NULL,
                revoked INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id)
            );
            CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
            """
        )
        columns = {row[1] for row in connection.execute("PRAGMA table_info(conversations)").fetchall()}
        if "user_id" not in columns:
            try:
                connection.execute("ALTER TABLE conversations ADD COLUMN user_id INTEGER")
            except sqlite3.OperationalError:
                pass
        connection.execute("CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id)")
        connection.commit()
    finally:
        connection.close()


def hash_password(password: str) -> str:
    return ph.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    try:
        ph.verify(hashed, password)
        return True
    except VerifyMismatchError:
        return False


def create_user(username: str, password: str, role: str = "user") -> int:
    connection = connect()
    try:
        cursor = connection.execute(
            "INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)",
            (username.lower(), hash_password(password), role, datetime.now(timezone.utc).isoformat()),
        )
        uid = cursor.lastrowid
        connection.commit()
        return uid
    finally:
        connection.close()


def get_user(username: str):
    connection = connect()
    try:
        row = connection.execute("SELECT * FROM users WHERE username = ?", (username.lower(),)).fetchone()
        return dict(row) if row else None
    finally:
        connection.close()


def create_session(user_id: int, idle_minutes: int | None = None) -> str:
    sid = secrets.token_urlsafe(32)
    idle = idle_minutes if idle_minutes is not None else settings.ZELQI_SESSION_IDLE_MINUTES
    expires = (datetime.now(timezone.utc) + timedelta(minutes=idle)).isoformat()
    connection = connect()
    try:
        connection.execute(
            "INSERT INTO sessions (id, user_id, expires_at, revoked, created_at) VALUES (?, ?, ?, 0, ?)",
            (sid, user_id, expires, datetime.now(timezone.utc).isoformat()),
        )
        connection.commit()
        return sid
    finally:
        connection.close()


def validate_session(session_id: str | None):
    if not session_id:
        return None
    connection = connect()
    try:
        row = connection.execute(
            "SELECT s.id, s.user_id, u.username, u.role, s.expires_at, s.revoked "
            "FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?",
            (session_id,),
        ).fetchone()
    finally:
        connection.close()
    if not row or row["revoked"]:
        return None
    if datetime.fromisoformat(row["expires_at"]) < datetime.now(timezone.utc):
        return None
    return {
        "session_id": row["id"],
        "user_id": row["user_id"],
        "username": row["username"],
        "role": row["role"],
    }


def revoke_session(session_id: str | None) -> None:
    if not session_id:
        return
    connection = connect()
    try:
        connection.execute("UPDATE sessions SET revoked = 1 WHERE id = ?", (session_id,))
        connection.commit()
    finally:
        connection.close()


def rate_limited(key: str, limit: int = 5, window_seconds: int = 60) -> bool:
    now = time.time()
    window = _rate_attempts[key]
    _rate_attempts[key] = [t for t in window if now - t < window_seconds]
    if len(_rate_attempts[key]) >= limit:
        return True
    _rate_attempts[key].append(now)
    return False


def bootstrap_admin(username: str, password: str) -> int | None:
    if not username or not password:
        return None
    if get_user(username):
        return get_user(username)["id"]
    return create_user(username, password, role="admin")


def get_or_create_mobile_user() -> dict:
    """Dedicated account used when a request presents MOBILE_API_TOKEN."""
    user = get_user("mobile")
    if user:
        return user
    create_user("mobile", secrets.token_urlsafe(32), role="user")
    return get_user("mobile")


def authenticate_mobile_token(token: str | None) -> dict | None:
    if not token or not settings.MOBILE_API_TOKEN:
        return None
    if not secrets.compare_digest(token, settings.MOBILE_API_TOKEN):
        return None
    user = get_or_create_mobile_user()
    return {
        "user_id": user["id"],
        "username": user["username"],
        "role": user["role"],
    }
