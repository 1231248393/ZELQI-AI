class BaseAgent:

    def __init__(self, name):
        self.name = name

    def information(self):
        return {
            "name": self.name,
            "status": "registered"
        }
