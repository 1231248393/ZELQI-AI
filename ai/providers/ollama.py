import httpx
import json

from ai.providers.base import AIProvider
from backend.core.config import AI_MODEL, OLLAMA_BASE_URL


class OllamaProvider(AIProvider):
    """Local inference through the Ollama HTTP API; no hosted AI API key is used."""

    async def generate(self, message: str, history=None, system_prompt=None) -> str:
        if not AI_MODEL:
            raise RuntimeError("Set AI_MODEL in the project .env file, for example qwen3:1.7b.")

        messages = [{
            "role": "system",
            "content": system_prompt or "You are ZELQI, a helpful, accurate personal AI assistant.",
        }]
        for item in (history or [])[-12:]:
            role, content = item.get("role"), item.get("content")
            if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
                messages.append({"role": role, "content": content[:12000]})
        messages.append({"role": "user", "content": message})

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(180.0, connect=5.0)) as client:
                response = await client.post(
                    f"{OLLAMA_BASE_URL}/api/chat",
                    json={"model": AI_MODEL, "messages": messages, "stream": False},
                )
                response.raise_for_status()
                data = response.json()
            content = data.get("message", {}).get("content", "")
            if not isinstance(content, str) or not content.strip():
                raise RuntimeError("The local model returned an empty response.")
            return content.strip()
        except httpx.ConnectError as exc:
            raise RuntimeError(
                "Cannot reach Ollama at " + OLLAMA_BASE_URL + ". Install/start Ollama, pull the model, and retry."
            ) from exc
        except httpx.HTTPStatusError as exc:
            raise RuntimeError(f"Ollama returned HTTP {exc.response.status_code}: {exc.response.text[:400]}") from exc
        except httpx.RequestError as exc:
            raise RuntimeError(f"Local AI request failed: {exc}") from exc

    async def generate_stream(self, message: str, history=None, system_prompt=None):
        if not AI_MODEL:
            raise RuntimeError("Set AI_MODEL in the project .env file, for example qwen3:1.7b.")

        messages = [{
            "role": "system",
            "content": system_prompt or "You are ZELQI, a helpful, accurate personal AI assistant.",
        }]
        for item in (history or [])[-12:]:
            role, content = item.get("role"), item.get("content")
            if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
                messages.append({"role": role, "content": content[:12000]})
        messages.append({"role": "user", "content": message})

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(180.0, connect=5.0)) as client:
                async with client.stream(
                    "POST",
                    f"{OLLAMA_BASE_URL}/api/chat",
                    json={"model": AI_MODEL, "messages": messages, "stream": True},
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line or not line.strip():
                            continue
                        try:
                            data = json.loads(line)
                        except ValueError:
                            continue
                        if data.get("error"):
                            raise RuntimeError("Ollama error: " + str(data["error"])[:400])
                        chunk = data.get("message", {}).get("content", "")
                        if isinstance(chunk, str) and chunk:
                            yield chunk
                        if data.get("done"):
                            return
        except httpx.ConnectError as exc:
            raise RuntimeError(
                "Cannot reach Ollama at " + OLLAMA_BASE_URL + ". Install/start Ollama, pull the model, and retry."
            ) from exc
        except httpx.HTTPStatusError as exc:
            raise RuntimeError(f"Ollama returned HTTP {exc.response.status_code}: {exc.response.text[:400]}") from exc
        except httpx.RequestError as exc:
            raise RuntimeError(f"Local AI request failed: {exc}") from exc
