from ai.agents.base import BaseAgent

class WritingAgent(BaseAgent):

    def __init__(self):
        super().__init__("Writing Agent")

    def information(self):
        return {
            **super().information(),
            "description": "Writing workflow foundation"
        }
