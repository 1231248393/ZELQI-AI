# Repaired package — change log

## Project packaging and startup
- Removed duplicate nested project copy and machine-specific runtime folders from the distribution archive.
- Excluded private `.env`, virtual environments, Node dependencies, Expo caches, local database contents, IDE metadata, and uploaded user files.
- Standardized the archive to one project root containing `backend/` and `frontend/`.
- Improved Git Bash setup/startup scripts and documented the PyCharm `MINGW64`/`UCRT64` workflow.
- Kept separate PowerShell scripts for Windows PowerShell.
- Anchored database and upload paths to the project root, so startup does not create data in an accidental working directory.

## Backend and AI
- Added explicit AI status fields: demo/live/configuration-required and whether provider credentials are configured.
- Improved OpenAI-compatible provider validation, timeout handling, HTTP error reporting, and response parsing.
- Added recent conversation context and saved-memory context to standard chat requests.
- Added runnable Research, Writing, and Coding agent endpoints.
- Added a clear-chat-history endpoint.
- Changed chat persistence so failed provider calls do not leave a saved user message without a response.
- Improved upload filename normalization and size-limit errors.

## Important boundaries
- Local Ollama inference is now the default; no hosted provider API key is required.
- Agent API execution is available, but autonomous/background agent workflows are not implemented.
- The tools page remains a catalog; not every listed tool is executable.
- File uploads are stored locally but are not automatically read and attached to chat prompts.
- This is not a multi-user or production-hardened deployment.

## v0.5.0 — Local AI foundation

- Added a native Ollama provider for private, local model inference.
- Added `/api/ai/models` to list models installed in the local Ollama runtime.
- Added local-model status in the workspace header.
- Added `scripts/enable-local-ai-gitbash.sh` to pull a model and configure `.env` from PyCharm Git Bash.
- Added public product-capability benchmark and an independence roadmap.
- Local Ollama is the default; remote OpenAI-compatible APIs remain optional.
- Validation: Python compile check passed; 7 API tests passed in the build environment. A full Windows/Ollama runtime test still needs to be performed on the target laptop.
