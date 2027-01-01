# ZELQI Backend Integration Contract (Android)

Backend base URL (LAN): http://<PC_IP>:8000 — do NOT use localhost on Android.
Local dev URL: http://127.0.0.1:8000 (only on the dev machine).

## Endpoints

- GET /api/health -> { status, application, version, database }
- GET /api/ai/status -> { provider, mode, status, configured, model, base_url, message, runtime?, model_available? }
- GET /api/ai/models -> { provider, models }
- POST /api/chat  body { message } -> { response, mode }
- POST /api/chat/stream  body { message } -> text/plain streamed chunks
- GET /api/chat/history -> [ { id, role, content, created_at, user_id? } ]
- DELETE /api/chat/history -> { status: "cleared" }
- GET /api/agents -> [ { id, name, description, status } ]
- POST /api/agents/{agent_id}/run  body { task } -> { agent, response, mode }
- GET /api/tools -> tools list
- GET /api/memory -> list
- POST /api/memory  body { content } -> { status }
- DELETE /api/memory/{id} -> { status }
- POST /api/files/upload  multipart file -> { filename, size, status }

## Auth
- POST /api/auth/register  body { username, password } (min password 6) -> { id, username, role }
- POST /api/auth/login  body { username, password } -> sets HttpOnly session_id cookie; { username, role }
- POST /api/auth/logout -> { logged_out: true }
- GET /api/auth/me -> { session_id, user_id, username, role } (401 if not authenticated)
- GET /api/auth/csrf -> { csrf_token }

## Auth requirements
- Sessions are cookie-based (session_id, HttpOnly, SameSite=Lax). Android must use a cookie jar and send credentials.
- Registration/login rate limited (429 when exceeded).
- Username lowercased server-side.

## Streaming format
- POST /api/chat/stream returns text/plain with raw text chunks (not SSE). Concatenate chunks for full response.

## Error responses
- { detail: "..." } with appropriate HTTP status (400/401/404/409/413/429/502/503).

## Android networking notes
- Backend must be reachable on the LAN IP of the dev machine (configure CORS_ORIGINS).
- Do not use localhost on the device.
- Backend default port 8000.