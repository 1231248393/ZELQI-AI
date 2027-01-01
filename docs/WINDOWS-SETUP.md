# ZELQI — Windows 10/11 setup

## Project root

Extract the archive and open the folder containing `backend/`, `frontend/`, `ai/`, `requirements.txt`, and `scripts/`. Do not run commands from a parent folder or from `backend/`.

## 1. Install once (PowerShell)

Open **PowerShell** in the project root:

```powershell
Set-Location D:\ZELQI
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\setup-windows.ps1
```

The script creates `.env` only when absent, creates `.venv`, installs Python requirements, and installs frontend packages. Existing `.env` is preserved.

## 2. Start both services

```powershell
.\scripts\run-zelqi.ps1
```

Two PowerShell windows open. Visit:

- Web: `http://127.0.0.1:5173`
- API health: `http://127.0.0.1:8000/api/health`
- API docs: `http://127.0.0.1:8000/docs`

## 3. Start services separately

Backend (from project root):

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend (second PowerShell window):

```powershell
Set-Location D:\ZELQI\frontend
npm run dev
```

## 4. PyCharm terminal

If PyCharm's terminal says `MINGW64` or `UCRT64`, it is Git Bash, not PowerShell. Use:

```bash
bash scripts/setup-gitbash.sh
bash scripts/run-zelqi.sh
```

Do not run `.ps1` scripts or PowerShell commands in Git Bash. See `GIT-BASH-SETUP.md`.

## Troubleshooting

- `ENOENT ... package.json`: terminal is not in the project root. Check `pwd`/`ls` in Git Bash or `Get-Location`/`Get-ChildItem` in PowerShell.
- `Get-ChildItem: command not found`: PowerShell command entered in Bash.
- `Set-ExecutionPolicy: command not found`: PowerShell command entered in Bash.
- `npm run dev` at project root: the web package is in `frontend/`; use `npm --prefix frontend run dev` from root, or `npm run dev` after changing into `frontend/`.
- `No module named backend` or `No module named ai`: run Uvicorn from the project root, not from `backend/`.
- Port already in use: stop previous ZELQI processes before starting again.

## Secrets and local data

The ZIP deliberately excludes `.env`, `.venv`, `node_modules`, local SQLite data, and uploaded files. Setup creates a safe `.env` template and a new database on first launch. Never share or commit your private `.env` file.
