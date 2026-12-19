# ZELQI UI update — installation notes

This update refreshes the React/Vite web workspace and the Expo mobile screen while keeping the existing FastAPI routes and application architecture.

## What changed

- Responsive AI workspace with a collapsible desktop sidebar and mobile slide-out navigation.
- Chat composer, message history view, starter prompts, loading state, and backend connection indicator.
- Light/dark appearance toggle (saved in browser local storage).
- Agents and tools pages populated from the existing `/api/agents` and `/api/tools` endpoints.
- Memory list, save, and delete screens using the existing `/api/memory` routes.
- File upload screen using the existing `/api/files/upload` endpoint.
- Updated Expo mobile interface with a navigation drawer and responsive chat layout.
- Desktop Electron continues to load the web app at `http://127.0.0.1:5173`.

## Windows installation

1. Stop the running ZELQI backend, Vite frontend, and Electron app.
2. Extract this ZIP.
3. Back up your existing `ZELQI` folder first.
4. Copy the updated `frontend` and `mobile` folders into your existing project, replacing those two folders.
5. Keep your existing `.env`, database files, and `storage/uploads` contents. They are intentionally not overwritten by this UI update.
6. In a terminal at the project root, install backend requirements if needed and start the API:

   ```powershell
   python -m pip install -r requirements.txt
   python -m uvicorn backend.main:app --reload
   ```

7. In a second terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

8. Open `http://127.0.0.1:5173`.

## Ubuntu installation

```bash
cd ZELQI
python3 -m pip install -r requirements.txt
python3 -m uvicorn backend.main:app --reload
```

In another terminal:

```bash
cd ZELQI/frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Desktop and mobile

- Electron desktop: start the backend and web frontend, then run `cd desktop && npm install && npm start`.
- Expo mobile: `cd mobile && npm install && npx expo start`.
- The mobile app currently targets the Android emulator through `10.0.2.2`. For a physical phone, change the `API` constant in `mobile/App.js` to your computer's LAN IP address and ensure both devices are on the same network.

## Current backend limitations (not added by this UI change)

- The backend stores one global chronological conversation history; it does not yet provide separate chat threads, rename/archive, or per-thread deletion.
- Uploaded files are stored on the server, but their contents are not yet passed into chat or indexed for retrieval.
- Model selection, web search, voice, and agent execution are not exposed as working API operations yet. The UI does not pretend these controls are functional.
- The app uses the existing local API URL by default. Set `VITE_API_BASE_URL` at frontend build time if you deploy the API elsewhere.

## Notes

The archive intentionally excludes `.env`, virtual environments, `node_modules`, build output, and local database files. Keep your existing `.env` and data. Install JavaScript dependencies with `npm install` on your computer after copying the updated folders.
