from ai.agents.base import BaseAgent

class CodingAgent(BaseAgent):

    def __init__(self):
        super().__init__("Coding Agent")

    def information(self):
        return {
            **super().information(),
            "description": "Coding assistance workflow foundation"
        }
