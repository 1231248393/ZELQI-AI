from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel, Field

from ai.engine import AIEngine
from ai.memory.store import MemoryStore
from ai.agents.research import ResearchAgent
from ai.agents.writing import WritingAgent
from ai.agents.coding import CodingAgent
from tools.registry import TOOLS
from backend.core.config import UPLOAD_DIR, MAX_UPLOAD_MB
from backend.core.database import connect

router = APIRouter()
engine = AIEngine()
memory = MemoryStore()

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20000)

class MemoryRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)

@router.get("/health")
def health():
    return {"status": "healthy", "application": "ZELQI"}

@router.get("/ai/status")
def ai_status():
    return engine.status()

@router.post("/chat")
async def chat(request: ChatRequest):
    try:
        with connect() as db:
            db.execute(
                "INSERT INTO conversations (role, content) VALUES (?, ?)",
                ("user", request.message)
            )

        answer = await engine.chat(request.message)

        with connect() as db:
            db.execute(
                "INSERT INTO conversations (role, content) VALUES (?, ?)",
                ("assistant", answer)
            )

        return {"response": answer}

    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))

@router.get("/chat/history")
def chat_history():
    with connect() as db:
        rows = db.execute(
            "SELECT * FROM conversations ORDER BY id"
        ).fetchall()
        return [dict(row) for row in rows]

@router.get("/agents")
def agents():
    return [
        ResearchAgent().information(),
        WritingAgent().information(),
        CodingAgent().information()
    ]

@router.get("/tools")
def list_tools():
    return TOOLS

@router.get("/memory")
def get_memory():
    return memory.list()

@router.post("/memory")
def save_memory(request: MemoryRequest):
    memory.save(request.content)
    return {"status": "saved"}

@router.delete("/memory/{memory_id}")
def delete_memory(memory_id: int):
    if not memory.delete(memory_id):
        raise HTTPException(status_code=404, detail="Memory not found")
    return {"status": "deleted"}

@router.post("/files/upload")
async def upload_file(file: UploadFile = File(...)):
    Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)

    name = Path(file.filename or "upload").name
    if not name:
        raise HTTPException(status_code=400, detail="Invalid filename")

    content = await file.read(MAX_UPLOAD_MB * 1024 * 1024 + 1)

    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")

    destination = Path(UPLOAD_DIR) / name
    if destination.exists():
        raise HTTPException(status_code=409, detail="File already exists")

    destination.write_bytes(content)

    return {
        "filename": name,
        "size": len(content),
        "status": "uploaded"
    }
