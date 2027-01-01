from backend.core.database import connect

class MemoryStore:

    def save(self, content: str):
        with connect() as db:
            db.execute(
                "INSERT INTO memories (content) VALUES (?)",
                (content,)
            )

    def list(self):
        with connect() as db:
            rows = db.execute(
                "SELECT id, content, created_at FROM memories ORDER BY id DESC"
            ).fetchall()
            return [dict(row) for row in rows]

    def delete(self, memory_id: int):
        with connect() as db:
            cursor = db.execute(
                "DELETE FROM memories WHERE id = ?",
                (memory_id,)
            )
            return cursor.rowcount > 0
