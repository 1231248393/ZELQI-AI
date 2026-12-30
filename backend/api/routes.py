from pathlib import Path, PurePosixPath
from typing import Optional
from fastapi import APIRouter, HTTPException, Request, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from ai.engine import AIEngine
from ai.memory.store import MemoryStore
from ai.agents.research import ResearchAgent
from ai.agents.writing import WritingAgent
from ai.agents.coding import CodingAgent
from tools.registry import TOOLS
from backend.core.config import APP_NAME, VERSION, UPLOAD_DIR, MAX_UPLOAD_MB, OLLAMA_BASE_URL
from backend.core.database import connect
from backend.core import auth

router = APIRouter()
engine = AIEngine()
memory = MemoryStore()

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20000)

class MemoryRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)

class AgentRequest(BaseModel):
    task: str = Field(min_length=1, max_length=12000)


AGENT_PROMPTS = {
    "research": "You are the ZELQI Research Agent. Research the user's question carefully, distinguish facts from uncertainty, organize findings, and identify useful sources when known.",
    "writing": "You are the ZELQI Writing Agent. Produce clear, polished writing suited to the user's requested audience, format, and tone.",
    "coding": "You are the ZELQI Coding Agent. Help with software engineering. Explain assumptions, provide correct and secure code, and include practical test or run steps.",
}


def recent_history(limit=12, user_id: Optional[int] = None):
    with connect() as db:
        if user_id is not None:
            rows = db.execute(
                "SELECT role, content FROM conversations WHERE user_id = ? ORDER BY id DESC LIMIT ?",
                (user_id, limit),
            ).fetchall()
        else:
            rows = db.execute(
                "SELECT role, content FROM conversations ORDER BY id DESC LIMIT ?",
                (limit,),
            ).fetchall()
    return [dict(row) for row in reversed(rows)]


def build_memory_context():
    saved = memory.list()
    if not saved:
        return ""
    items = [item["content"] for item in saved[:20]]
    return "Relevant user-saved memory (use only when relevant):\n" + "\n".join(
        f"- {item}" for item in items
    )


async def get_current_user(request: Request):
    """Optional authentication: returns session info when a valid session cookie exists."""
    session_id = request.cookies.get("session_id")
    return auth.validate_session(session_id)


@router.get("/health")
def health():
    try:
        with connect() as db:
            db.execute("SELECT 1").fetchone()
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}")
    return {
        "status": "healthy",
        "application": APP_NAME,
        "version": VERSION,
        "database": "connected",
    }


@router.get("/ai/status")
async def ai_status():
    payload = engine.status()
    if engine.provider_name == "ollama":
        try:
            import httpx
            async with httpx.AsyncClient(timeout=2.5) as client:
                response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
                response.raise_for_status()
                installed = [item.get("name", "") for item in response.json().get("models", [])]
            payload["runtime"] = "online"
            payload["model_available"] = any(name == payload["model"] or name.startswith(payload["model"] + ":") for name in installed)
            if not payload["model_available"]:
                payload["message"] = f"Ollama is online, but {payload['model']} is not downloaded yet. Run the ZELQI launcher to install it."
        except Exception:
            payload["runtime"] = "offline"
            payload["model_available"] = False
            payload["message"] = f"Ollama is not responding at {OLLAMA_BASE_URL}. Open Ollama or run the ZELQI launcher."
    return payload


@router.get("/ai/models")
async def ai_models():
    """List locally installed Ollama models when local inference is selected."""
    if engine.provider_name != "ollama":
        return {"provider": engine.provider_name, "models": [], "message": "Select AI_PROVIDER=ollama to list local models."}
    try:
        import httpx
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            data = response.json()
        return {"provider": "ollama", "models": data.get("models", [])}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Ollama is not reachable at {OLLAMA_BASE_URL}: {exc}")


@router.post("/chat")
async def chat(request: Request, chat_request: ChatRequest):
    current_user = await get_current_user(request)
    try:
        history = recent_history(user_id=current_user["user_id"] if current_user else None)
        memory_context = build_memory_context()
        system_prompt = "You are ZELQI, a helpful personal AI assistant."
        if memory_context:
            system_prompt += "\n\n" + memory_context
        answer = await engine.chat(chat_request.message, history=history, system_prompt=system_prompt)
        user_id = current_user["user_id"] if current_user else None
        with connect() as db:
            db.executemany(
                "INSERT INTO conversations (role, content, user_id) VALUES (?, ?, ?)",
                [("user", chat_request.message, user_id), ("assistant", answer, user_id)],
            )
        return {"response": answer, "mode": engine.status()["mode"]}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.post("/chat/stream")
async def chat_stream(request: Request, chat_request: ChatRequest):
    current_user = await get_current_user(request)
    async def event_stream():
        try:
            history = recent_history(user_id=current_user["user_id"] if current_user else None)
            memory_context = build_memory_context()
            system_prompt = "You are ZELQI, a helpful personal AI assistant."
            if memory_context:
                system_prompt += "\n\n" + memory_context
            collected = []
            async for chunk in engine.chat_stream(
                chat_request.message, history=history, system_prompt=system_prompt
            ):
                if chunk:
                    collected.append(chunk)
                    yield chunk
            answer = "".join(collected)
            user_id = current_user["user_id"] if current_user else None
            with connect() as db:
                db.executemany(
                    "INSERT INTO conversations (role, content, user_id) VALUES (?, ?, ?)",
                    [("user", chat_request.message, user_id), ("assistant", answer, user_id)],
                )
        except Exception as exc:
            yield f"\n[ERROR] {exc}"

    return StreamingResponse(event_stream(), media_type="text/plain")


@router.get("/chat/history")
async def chat_history(request: Request):
    current_user = await get_current_user(request)
    user_id = current_user["user_id"] if current_user else None
    with connect() as db:
        if user_id is not None:
            rows = db.execute(
                "SELECT * FROM conversations WHERE user_id = ? ORDER BY id",
                (user_id,),
            ).fetchall()
        else:
            rows = db.execute(
                "SELECT * FROM conversations ORDER BY id"
            ).fetchall()
    return [dict(row) for row in rows]


@router.delete("/chat/history")
async def clear_chat_history(request: Request):
    current_user = await get_current_user(request)
    user_id = current_user["user_id"] if current_user else None
    with connect() as db:
        if user_id is not None:
            db.execute("DELETE FROM conversations WHERE user_id = ?", (user_id,))
        else:
            db.execute("DELETE FROM conversations")
    return {"status": "cleared"}


@router.get("/agents")
def agents():
    return [
        {**ResearchAgent().information(), "id": "research", "status": "ready"},
        {**WritingAgent().information(), "id": "writing", "status": "ready"},
        {**CodingAgent().information(), "id": "coding", "status": "ready"},
    ]


@router.post("/agents/{agent_id}/run")
async def run_agent(agent_id: str, request: AgentRequest):
    prompt = AGENT_PROMPTS.get(agent_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Unknown agent.")
    try:
        answer = await engine.chat(
            request.task,
            history=[],
            system_prompt=prompt + "\n" + build_memory_context(),
        )
        with connect() as db:
            db.executemany(
                "INSERT INTO conversations (role, content) VALUES (?, ?)",
                [("user", f"[{agent_id} agent] {request.task}"), ("assistant", answer)],
            )
        return {"agent": agent_id, "response": answer, "mode": engine.status()["mode"]}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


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
    upload_root = Path(UPLOAD_DIR)
    upload_root.mkdir(parents=True, exist_ok=True)
    original_name = (file.filename or "upload").replace("\\", "/")
    name = PurePosixPath(original_name).name
    if not name or name in {".", ".."}:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    max_bytes = MAX_UPLOAD_MB * 1024 * 1024
    content = await file.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds the {MAX_UPLOAD_MB} MB limit.")
    destination = upload_root / name
    if destination.exists():
        raise HTTPException(status_code=409, detail="A file with that name already exists.")
    destination.write_bytes(content)
    return {"filename": name, "size": len(content), "status": "uploaded"}
