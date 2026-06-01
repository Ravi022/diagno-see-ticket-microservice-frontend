import { getToken } from "./auth";

// IMPORTANT:
// We proxy `/api/*` via Next.js rewrites (see `next.config.js`) to avoid CORS issues.
// This base must be same-origin for the browser.
export const API_BASE = "";

export async function apiFetch(path: string, init?: RequestInit) {
  const token = getToken();
  const headers = new Headers(init?.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init?.body) headers.set("Content-Type", "application/json");

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.message || `Request failed: ${res.status}`;
    // Gracefully handle technician-only access attempts in non-technician pages.
    if (res.status === 403 && typeof msg === "string" && msg.includes("Required role: technician")) {
      console.warn("[apiFetch] Access denied (technician-only):", msg, path);
      return null;
    }
    throw new Error(msg);
  }
  return data?.data ?? data;
}


