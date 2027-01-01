import time
from collections import defaultdict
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
from backend.core import config as settings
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


def build_memory_context(user_id: int):
    saved = memory.list(user_id)
    if not saved:
        return ""
    items = [item["content"] for item in saved[:20]]
    return "Relevant user-saved memory (use only when relevant):\n" + "\n".join(
        f"- {item}" for item in items
    )


def _bearer_or_api_key(request: Request) -> str | None:
    header = request.headers.get("authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return request.headers.get("x-api-key") or None


async def get_current_user(request: Request) -> Optional[dict]:
    """Return the authenticated user from a session cookie or the mobile API token."""
    user = auth.validate_session(request.cookies.get("session_id"))
    if user:
        return user
    return auth.authenticate_mobile_token(_bearer_or_api_key(request))


async def require_user(request: Request) -> dict:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return user


_chat_attempts: dict[str, list[float]] = defaultdict(list)


def _check_chat_rate(request: Request, user_id: int) -> None:
    now = time.time()
    ip = request.client.host if request.client else "unknown"
    limits = (
        (f"chat:min:{ip}:{user_id}", settings.CHAT_RATE_LIMIT_PER_MINUTE, 60),
        (f"chat:hour:{ip}:{user_id}", settings.CHAT_RATE_LIMIT_PER_HOUR, 3600),
    )
    for key, limit, window in limits:
        attempts = [t for t in _chat_attempts[key] if now - t < window]
        if len(attempts) >= limit:
            retry_after = max(1, int(window - (now - attempts[0])))
            raise HTTPException(
                status_code=429,
                detail="Too many chat requests. Try again later.",
                headers={"Retry-After": str(retry_after)},
            )
        _chat_attempts[key] = attempts + [now]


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
    current_user = await require_user(request)
    _check_chat_rate(request, current_user["user_id"])
    try:
        history = recent_history(user_id=current_user["user_id"])
        memory_context = build_memory_context(current_user["user_id"])
        system_prompt = "You are ZELQI, a helpful personal AI assistant."
        if memory_context:
            system_prompt += "\n\n" + memory_context
        answer = await engine.chat(chat_request.message, history=history, system_prompt=system_prompt)
        user_id = current_user["user_id"]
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
    current_user = await require_user(request)
    _check_chat_rate(request, current_user["user_id"])
    user_id = current_user["user_id"]

    async def event_stream():
        try:
            history = recent_history(user_id=user_id)
            memory_context = build_memory_context(user_id)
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
    current_user = await require_user(request)
    user_id = current_user["user_id"]
    with connect() as db:
        rows = db.execute(
            "SELECT * FROM conversations WHERE user_id = ? ORDER BY id",
            (user_id,),
        ).fetchall()
    return [dict(row) for row in rows]


@router.delete("/chat/history")
async def clear_chat_history(request: Request):
    current_user = await require_user(request)
    with connect() as db:
        db.execute("DELETE FROM conversations WHERE user_id = ?", (current_user["user_id"],))
    return {"status": "cleared"}


@router.get("/agents")
def agents():
    return [
        {**ResearchAgent().information(), "id": "research", "status": "ready"},
        {**WritingAgent().information(), "id": "writing", "status": "ready"},
        {**CodingAgent().information(), "id": "coding", "status": "ready"},
    ]


@router.post("/agents/{agent_id}/run")
async def run_agent(agent_id: str, agent_request: AgentRequest, http_request: Request):
    current_user = await require_user(http_request)
    _check_chat_rate(http_request, current_user["user_id"])
    prompt = AGENT_PROMPTS.get(agent_id)
    if not prompt:
        raise HTTPException(status_code=404, detail="Unknown agent.")
    try:
        answer = await engine.chat(
            agent_request.task,
            history=[],
            system_prompt=prompt + "\n" + build_memory_context(current_user["user_id"]),
        )
        user_id = current_user["user_id"]
        with connect() as db:
            db.executemany(
                "INSERT INTO conversations (role, content, user_id) VALUES (?, ?, ?)",
                [
                    ("user", f"[{agent_id} agent] {agent_request.task}", user_id),
                    ("assistant", answer, user_id),
                ],
            )
        return {"agent": agent_id, "response": answer, "mode": engine.status()["mode"]}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))


@router.get("/tools")
def list_tools():
    return TOOLS


@router.get("/memory")
async def get_memory(http_request: Request):
    current_user = await require_user(http_request)
    return memory.list(current_user["user_id"])


@router.post("/memory")
async def save_memory(memory_request: MemoryRequest, http_request: Request):
    current_user = await require_user(http_request)
    memory.save(memory_request.content, current_user["user_id"])
    return {"status": "saved"}


@router.delete("/memory/{memory_id}")
async def delete_memory(memory_id: int, http_request: Request):
    current_user = await require_user(http_request)
    if not memory.delete(memory_id, current_user["user_id"]):
        raise HTTPException(status_code=404, detail="Memory not found")
    return {"status": "deleted"}


@router.post("/files/upload")
async def upload_file(http_request: Request, file: UploadFile = File(...)):
    await require_user(http_request)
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
