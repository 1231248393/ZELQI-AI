from backend.core.config import AI_PROVIDER
from ai.providers.mock import MockProvider
from ai.providers.openai_compatible import OpenAICompatibleProvider

class AIEngine:

    def __init__(self):
        if AI_PROVIDER == "mock":
            self.provider = MockProvider()
        elif AI_PROVIDER == "openai-compatible":
            self.provider = OpenAICompatibleProvider()
        else:
            raise ValueError(f"Unsupported provider: {AI_PROVIDER}")

    async def chat(self, message: str):
        return await self.provider.generate(message)

    def status(self):
        return {
            "provider": AI_PROVIDER,
            "status": "ready"
        }
