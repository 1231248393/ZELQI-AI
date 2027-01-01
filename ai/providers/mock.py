from ai.providers.base import AIProvider


class MockProvider(AIProvider):
    async def generate(self, message: str, history=None, system_prompt=None) -> str:
        return (
            "ZELQI is currently in demonstration mode, so this is not a response "
            "from a language model. Add your provider settings to the private .env "
            "file and restart the backend to enable real AI responses.\n\n"
            f"Your message: {message}"
        )

    async def generate_stream(self, message: str, history=None, system_prompt=None):
        answer = await self.generate(message, history=history, system_prompt=system_prompt)
        yield answer
