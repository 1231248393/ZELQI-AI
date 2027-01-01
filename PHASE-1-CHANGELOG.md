# ZELQI Phase 1 — Backend Stability

## Included
- Database-aware `GET /api/health` response with application version and database status.
- CORS origins configurable through `CORS_ORIGINS`.
- Configurable upload directory and safe minimum upload-size setting.
- Frontend API client with a 15-second timeout and clearer network/HTTP errors.
- Frontend backend-status check repeats every 15 seconds, so the status can recover after the API starts.
- Windows PowerShell endpoint diagnostic script at `scripts/check-backend.ps1`.
- Updated setup notes and environment examples.

## Not included / next development stage
- Separate chat threads, conversation IDs, rename/archive.
- Authentication and multi-user isolation.
- File listing, preview and download endpoints.
- Agent execution and tool execution workflows.
- Real AI provider credentials. The default is local Ollama (`AI_PROVIDER=ollama`).

## Safety / packaging
- The original `.env` file and its secrets are intentionally not included. Create a local `.env` from `.env.example`.
- Generated dependencies, virtual environments, caches, databases and nested duplicate project copies are excluded. Install dependencies on the target computer.
