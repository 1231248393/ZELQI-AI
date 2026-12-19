const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

export async function request(path, options = {}) {
  const headers = { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...options.headers };
  const response = await fetch(API + path, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `API request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export async function uploadFile(file) {
  const body = new FormData();
  body.append("file", file);
  return request("/files/upload", { method: "POST", body });
}
