from backend.core.database import connect

class MemoryStore:

    def save(self, content: str, user_id: int):
        with connect() as db:
            db.execute(
                "INSERT INTO memories (content, user_id) VALUES (?, ?)",
                (content, user_id),
            )

    def list(self, user_id: int):
        with connect() as db:
            rows = db.execute(
                "SELECT id, content, created_at FROM memories WHERE user_id = ? ORDER BY id DESC",
                (user_id,),
            ).fetchall()
            return [dict(row) for row in rows]

    def delete(self, memory_id: int, user_id: int):
        with connect() as db:
            cursor = db.execute(
                "DELETE FROM memories WHERE id = ? AND user_id = ?",
                (memory_id, user_id),
            )
            return cursor.rowcount > 0
