import httpx
from ai.providers.base import AIProvider
from backend.core.config import AI_API_KEY, AI_BASE_URL, AI_MODEL


class OpenAICompatibleProvider(AIProvider):
    async def generate(self, message: str, history=None, system_prompt=None) -> str:
        if not AI_API_KEY or not AI_BASE_URL or not AI_MODEL:
            raise RuntimeError(
                "AI provider configuration is incomplete. Set AI_API_KEY, AI_BASE_URL "
                "and AI_MODEL in the project .env file, then restart ZELQI."
            )

        base = AI_BASE_URL.rstrip("/")
        url = base if base.endswith("/chat/completions") else f"{base}/chat/completions"
        messages = [{"role": "system", "content": system_prompt or
                     "You are ZELQI, a helpful, accurate personal AI assistant."}]
        for item in (history or [])[-12:]:
            role = item.get("role")
            content = item.get("content")
            if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
                messages.append({"role": role, "content": content[:12000]})
        messages.append({"role": "user", "content": message})

        headers = {"Authorization": f"Bearer {AI_API_KEY}", "Content-Type": "application/json"}
        payload = {"model": AI_MODEL, "messages": messages, "temperature": 0.7}

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=15.0)) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
                data = response.json()
            content = data["choices"][0]["message"]["content"]
            if isinstance(content, list):
                content = "".join(
                    part.get("text", "") for part in content if isinstance(part, dict)
                )
            if not isinstance(content, str) or not content.strip():
                raise RuntimeError("The AI provider returned an empty response.")
            return content.strip()
        except httpx.HTTPStatusError as exc:
            detail = exc.response.text[:500]
            raise RuntimeError(
                f"AI provider returned HTTP {exc.response.status_code}: {detail}"
            ) from exc
        except (httpx.RequestError, KeyError, IndexError, ValueError) as exc:
            raise RuntimeError(f"Could not complete the AI request: {exc}") from exc
