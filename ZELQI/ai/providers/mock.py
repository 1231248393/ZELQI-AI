from ai.providers.base import AIProvider

class MockProvider(AIProvider):

    async def generate(self, message: str) -> str:
        return (
            "ZELQI AI is running in demonstration mode. "
            f"You entered: {message}. "
            "Configure an AI provider and API key to enable real model responses."
        )
