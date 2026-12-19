# ZELQI AI Platform

Unified AI workspace for Web, Desktop and Mobile.

## Architecture

- Backend: Python + FastAPI
- Web: React + Vite
- Desktop: Electron
- Mobile: React Native + Expo
- Database: SQLite
- AI: Provider adapter architecture
- Agents: Research, Writing, Coding
- Memory: Persistent SQLite storage
- Tools: Central registry

## Backend setup

```bash
python -m pip install -r requirements.txt
cp .env.example .env
python -m uvicorn backend.main:app --reload
```

## Web setup

```bash
cd frontend
npm install
npm run dev
```

## Desktop setup

Start the backend and web server first.

```bash
cd desktop
npm install
npm start
```

## Mobile setup

```bash
cd mobile
npm install
npm start
```

## API

- /api/health
- /api/ai/status
- /api/chat
- /api/chat/history
- /api/agents
- /api/tools
- /api/memory
- /api/files/upload
- /docs

AI defaults to demonstration mode.
Configure a compatible provider in .env to enable real model responses.
