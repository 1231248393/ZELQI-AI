import httpx
from ai.providers.base import AIProvider
from backend.core.config import AI_API_KEY, AI_BASE_URL, AI_MODEL

class OpenAICompatibleProvider(AIProvider):

    async def generate(self, message: str) -> str:
        if not AI_API_KEY or not AI_BASE_URL or not AI_MODEL:
            raise RuntimeError("AI provider configuration is incomplete.")

        url = AI_BASE_URL.rstrip("/") + "/chat/completions"

        headers = {
            "Authorization": f"Bearer {AI_API_KEY}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": AI_MODEL,
            "messages": [{"role": "user", "content": message}]
        }

        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                url, headers=headers, json=payload
            )
            response.raise_for_status()
            data = response.json()

        return data["choices"][0]["message"]["content"]
