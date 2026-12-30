from backend.core.config import AI_PROVIDER, AI_API_KEY, AI_BASE_URL, AI_MODEL
from ai.providers.mock import MockProvider
from ai.providers.openai_compatible import OpenAICompatibleProvider
from ai.providers.ollama import OllamaProvider
from backend.core.config import OLLAMA_BASE_URL


class AIEngine:
    """Selects a configured provider and keeps demo mode explicit."""

    def __init__(self):
        self.provider_name = AI_PROVIDER
        if AI_PROVIDER == "mock":
            self.provider = MockProvider()
        elif AI_PROVIDER in {"openai-compatible", "openai"}:
            self.provider = OpenAICompatibleProvider()
        elif AI_PROVIDER == "ollama":
            self.provider = OllamaProvider()
        else:
            raise ValueError(
                f"Unsupported AI_PROVIDER '{AI_PROVIDER}'. Use 'mock', 'ollama' or 'openai-compatible'."
            )

    async def chat(self, message: str, history=None, system_prompt=None):
        return await self.provider.generate(
            message,
            history=history or [],
            system_prompt=system_prompt,
        )

    async def chat_stream(self, message: str, history=None, system_prompt=None):
        if hasattr(self.provider, "generate_stream"):
            async for chunk in self.provider.generate_stream(
                message, history=history or [], system_prompt=system_prompt
            ):
                yield chunk
        else:
            answer = await self.chat(message, history=history, system_prompt=system_prompt)
            yield answer

    def status(self):
        if self.provider_name == "ollama":
            return {
                "provider": "ollama",
                "mode": "local",
                "status": "local-runtime",
                "configured": bool(AI_MODEL),
                "model": AI_MODEL or "Choose a model in .env",
                "base_url": OLLAMA_BASE_URL,
                "message": f"Local AI is selected ({AI_MODEL}). Start Ollama and make sure this model is installed. No hosted AI API key is used." if AI_MODEL else "Set AI_MODEL in .env and install/pull a local Ollama model.",
            }
        if self.provider_name == "mock":
            return {
                "provider": "mock",
                "mode": "demonstration",
                "status": "demo",
                "configured": False,
                "model": "Demo response",
                "message": "Demo mode is active. Set AI_PROVIDER, AI_BASE_URL, AI_MODEL and AI_API_KEY in .env for real model responses.",
            }
        configured = bool(AI_API_KEY and AI_BASE_URL and AI_MODEL)
        return {
            "provider": self.provider_name,
            "mode": "live" if configured else "configuration-required",
            "status": "ready" if configured else "not_configured",
            "configured": configured,
            "model": AI_MODEL or "Not configured",
            "message": "AI provider is configured." if configured else "Provider selected, but one or more required settings are missing from .env.",
        }
