# ZELQI AI Platform

ZELQI is a local-first AI workspace with a React/Vite web interface, FastAPI backend, SQLite chat and memory storage, and optional Electron/Expo shells.

## What's included in this repaired package

- One canonical project root (no duplicate nested `ZELQI/ZELQI` project).
- Clean source archive: no machine-specific virtual environment, `node_modules`, Expo cache, local database, uploaded files, IDE settings, or private `.env`.
- Windows PowerShell and PyCharm/Git Bash setup and startup scripts.
- Provider status clearly distinguishes demonstration mode from a configured live model.
- OpenAI-compatible provider (optional) and local Ollama provider with conversation context and saved-memory context.
- Local model discovery endpoint at `/api/ai/models`; local inference does not require a hosted AI API key.
- Runnable Research, Writing, and Coding agent API endpoints.
- Persistent chat history, clear-history endpoint, memory CRUD, and bounded file uploads.
- Runtime paths resolve relative to the project root, regardless of terminal working directory.

## Requirements

- Windows 10/11 or Ubuntu Linux
- Python 3.12+ (3.12 or 3.13 recommended)
- Node.js 20+ and npm

## Windows 11 — PowerShell

Extract the ZIP. Open PowerShell in the extracted `ZELQI` folder (the folder containing `backend`, `frontend`, `ai`, and `scripts`):

```powershell
Set-Location D:\ZELQI
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\setup-windows.ps1
.\scripts\run-zelqi.ps1
```

Open `http://127.0.0.1:5173`. Backend health: `http://127.0.0.1:8000/api/health`. API docs: `http://127.0.0.1:8000/docs`.

## PyCharm Terminal — Git Bash (Windows)

If the terminal prompt contains `MINGW64` or `UCRT64`, use Bash commands only. Do not enter PowerShell commands such as `Get-ChildItem`, `Set-ExecutionPolicy`, or `Test-Path` in Git Bash.

Run these commands from the ZELQI project root:

```bash
bash scripts/setup-gitbash.sh
bash scripts/run-zelqi.sh
```

The run script starts the API and Vite web app. Keep that terminal open; press `Ctrl+C` to stop. Alternatively, use two PyCharm Git Bash tabs:

```bash
bash scripts/run-backend-gitbash.sh
```

```bash
bash scripts/run-frontend-gitbash.sh
```

## Ubuntu Linux

From the extracted project root:

```bash
bash scripts/setup-gitbash.sh
bash scripts/run-zelqi.sh
```

## Run independent local AI (recommended for provider independence)

ZELQI supports Ollama as a local inference runtime. The model runs on your own machine; chat prompts are sent to the local Ollama service rather than ChatGPT/Gemini/Grok APIs. The application still uses third-party open-weight model files (for example Qwen) under their respective licences; this is not a foundation model trained by ZELQI.

1. Install Ollama for Windows or Linux from [ollama.com](https://ollama.com/).
2. In PyCharm Git Bash, run `bash scripts/enable-local-ai-gitbash.sh qwen3:1.7b`. This downloads the model and updates `.env`. Alternatively, download a model with `ollama pull qwen3:1.7b` and edit `.env` manually:

```dotenv
AI_PROVIDER=ollama
AI_MODEL=qwen3:1.7b
OLLAMA_BASE_URL=http://127.0.0.1:11434
```

4. Ensure Ollama is running, then restart ZELQI with `bash scripts/run-zelqi.sh` (Git Bash) or `.\scripts\run-zelqi.ps1` (PowerShell).
5. Check `http://127.0.0.1:8000/api/ai/status` and `http://127.0.0.1:8000/api/ai/models`.

On a 4 GB RTX 3050, start with a small quantized model such as Qwen 1.7B; larger models may need system-RAM offload and can be slow. Model size, quantization, context length and available RAM affect performance.

## Persistent local AI configuration

ZELQI now defaults to **local Ollama inference**. Install Ollama once, then run `bash scripts/run-zelqi.sh` from PyCharm Git Bash. The launcher migrates an older `.env` that still selects mock/demo mode, persists `AI_PROVIDER=ollama` and `AI_MODEL=qwen3:1.7b`, checks the local Ollama service, and downloads the model if it is missing. No hosted AI API key is needed.

Keep `.env` private. To deliberately use another provider, edit the project-root `.env` and configure the provider's required settings. The launcher will not silently fall back to mock responses.

## Project layout

```text
ZELQI/
├── ai/                 # Provider adapter, memory, agent definitions
├── backend/            # FastAPI app, API routes, configuration, SQLite
├── database/           # Created automatically at runtime
├── desktop/            # Electron shell
├── docs/               # Setup and architecture guides
├── frontend/           # React + Vite web application
├── mobile/             # Expo / React Native shell
├── scripts/            # Windows, Git Bash, and Linux scripts
├── shared/             # Shared configuration
├── storage/uploads/    # Uploaded files (created/used at runtime)
├── tests/              # API tests
├── tools/              # Tool registry
├── .env.example        # Safe configuration template
└── requirements.txt
```

## API routes

- `GET /api/health`
- `GET /api/ai/status`
- `POST /api/chat`
- `GET /api/chat/history`
- `DELETE /api/chat/history`
- `GET /api/agents`
- `POST /api/agents/{research|writing|coding}/run`
- `GET /api/tools`
- `GET|POST /api/memory`
- `DELETE /api/memory/{memory_id}`
- `POST /api/files/upload`

## Current limitations

- The tools page is a registry/catalog; the listed tools are not all executable tools yet.
- Uploads are stored on the local machine; uploaded document contents are not automatically injected into chat.
- This release uses one shared conversation timeline, not multiple independent chat threads.
- Web search, voice, autonomous background agents, and cross-device sync are not implemented.
- Local Ollama inference is supported, but it does not itself provide live web search, image generation, voice, or cloud synchronization.
- Desktop and mobile shells are separate launch targets and still require their own dependency installation.

See `docs/WINDOWS-SETUP.md`, `docs/GIT-BASH-SETUP.md`, `docs/CHANGELOG-REPAIRED.md`, and `docs/PRODUCT-BENCHMARK.md`.


## Local-first AI (persistent)

ZELQI defaults to local Ollama inference (`AI_PROVIDER=ollama`, `AI_MODEL=qwen3:1.7b`). The launcher migrates older `.env` files that still select `mock`, checks the Ollama service, downloads the configured model if it is missing, and starts the API and web app. Provider/model selection is stored in `.env` and persists across restarts. Install Ollama once from https://ollama.com/download.

Run from PyCharm Git Bash: `bash scripts/setup-gitbash.sh`, then `bash scripts/run-zelqi.sh`. No hosted AI API key is required for local inference. If Ollama is unavailable, the launcher shows an actionable error instead of silently falling back to demo responses.

## Team collaboration

For two or more contributors working concurrently, follow the [team collaboration guide](docs/COLLABORATION.md). Use individual branches and pull requests; do not commit directly to `main`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes should be made on feature branches and submitted through pull requests.

## Issues and feedback

Use [GitHub Issues](../../issues) to report bugs, propose features, and track work. Include reproduction steps, expected behaviour, actual behaviour, logs with secrets removed, and environment details when reporting a bug.

## License

No license has been selected yet. Until a license is added, all rights are reserved by the copyright holder; public visibility does not automatically grant permission to reuse the code.
