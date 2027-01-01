const DEFAULT_API = "http://127.0.0.1:8000/api";
const API = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API).replace(/\/$/, "");

export function getApiBaseUrl() {
  return API;
}

export async function request(path, options = {}) {
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API}${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers,
      signal: options.signal || AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new Error("The API server did not respond within 15 seconds.");
    }
    throw new Error(`Cannot connect to the ZELQI backend at ${API}. Start the backend and check its port.`);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const detail = payload.detail || payload.message || `HTTP ${response.status}`;
    throw new Error(String(detail));
  }

  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.text();
}

export async function uploadFile(file) {
  const body = new FormData();
  body.append("file", file);
  return request("/files/upload", { method: "POST", body });
}
