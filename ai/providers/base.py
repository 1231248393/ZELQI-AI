from abc import ABC, abstractmethod


class AIProvider(ABC):
    @abstractmethod
    async def generate(self, message: str, history=None, system_prompt=None) -> str:
        raise NotImplementedError
