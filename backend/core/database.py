import sqlite3
from pathlib import Path
from backend.core.config import DATABASE_PATH

def connect():
    Path(DATABASE_PATH).parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection

def initialize_database():
    with connect() as db:
        db.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            user_id INTEGER
        )
        """)
        # Migrate databases created before the optional user_id column existed.
        columns = {row[1] for row in db.execute("PRAGMA table_info(conversations)")}
        if "user_id" not in columns:
            db.execute("ALTER TABLE conversations ADD COLUMN user_id INTEGER")
        db.execute(
            "CREATE INDEX IF NOT EXISTS idx_conversations_user_id "
            "ON conversations (user_id)"
        )
        db.execute("""
        CREATE TABLE IF NOT EXISTS memories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            user_id INTEGER
        )
        """)
        memory_columns = {row[1] for row in db.execute("PRAGMA table_info(memories)")}
        if "user_id" not in memory_columns:
            db.execute("ALTER TABLE memories ADD COLUMN user_id INTEGER")
        db.execute(
            "CREATE INDEX IF NOT EXISTS idx_memories_user_id "
            "ON memories (user_id)"
        )
