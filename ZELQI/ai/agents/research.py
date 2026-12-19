from ai.agents.base import BaseAgent

class ResearchAgent(BaseAgent):

    def __init__(self):
        super().__init__("Research Agent")

    def information(self):
        return {
            **super().information(),
            "description": "Research workflow foundation"
        }
