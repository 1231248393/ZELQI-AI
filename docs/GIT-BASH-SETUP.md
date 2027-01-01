# ZELQI in PyCharm Terminal (Git Bash)

Use this guide when PyCharm's terminal prompt shows `MINGW64` or `UCRT64`.

## 1. Open the correct folder

Open the extracted project root — the folder containing all of these:

- `backend/main.py`
- `frontend/package.json`
- `requirements.txt`
- `scripts/setup-gitbash.sh`

In Git Bash, verify the current folder:

```bash
pwd
ls
```

If `backend/` and `frontend/` are not listed, change to the actual project root, for example:

```bash
cd /d/ZELQI
```

## 2. Install once

```bash
bash scripts/setup-gitbash.sh
```

This creates `.env` (if missing), creates `.venv`, installs Python dependencies, and installs the frontend dependencies.

## 3. Start both services

```bash
bash scripts/run-zelqi.sh
```

Keep this terminal open. Visit `http://127.0.0.1:5173`. Press `Ctrl+C` to stop both services.

## 4. Or use two terminal tabs

Backend tab:

```bash
bash scripts/run-backend-gitbash.sh
```

Frontend tab:

```bash
bash scripts/run-frontend-gitbash.sh
```

## Important: Bash vs PowerShell

Do not type PowerShell commands in Git Bash. These are PowerShell-only:

- `Get-ChildItem`
- `Set-ExecutionPolicy`
- `Test-Path`
- `Set-Location`

Do not type Bash commands such as `ls`, `pwd`, or `bash scripts/...` in a PowerShell prompt unless Bash is explicitly invoked.

For PowerShell, follow `WINDOWS-SETUP.md` and run the `.ps1` scripts instead.

## Common errors

- `npm ERR! enoent ... package.json`: you are in the wrong folder. `cd` to the folder containing `frontend/package.json` and `backend/`.
- `bash: Get-ChildItem: command not found`: a PowerShell command was entered into Git Bash.
- `bash: Set-ExecutionPolicy: command not found`: use Git Bash setup/run scripts; do not run the PowerShell policy command here.
- `bash: ./scripts/run-zelqi.ps1: command not found`: `.ps1` is not a Bash script. Use `bash scripts/run-zelqi.sh`.
- `ModuleNotFoundError`: run `bash scripts/setup-gitbash.sh` from the project root.
- Port already in use: stop the older ZELQI backend/frontend terminal before starting another copy.

## AI mode

A fresh install uses local Ollama inference (`AI_PROVIDER=ollama`, `AI_MODEL=qwen3:1.7b`). Run `bash scripts/run-zelqi.sh`; the launcher migrates older mock/demo `.env` settings, checks Ollama, downloads the model if needed, and then starts the app. The provider/model configuration is persisted in the project-root `.env`.
