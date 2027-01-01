# ZELQI Architecture

The platform uses a shared FastAPI backend.

Web, Desktop and Mobile are separate clients.

AI providers are isolated behind an adapter interface.
Agents are independent modules.
Memory is persisted using SQLite.
Tools are registered centrally.

Future integrations can add more providers, models,
automation workflows, retrieval systems and connectors.
