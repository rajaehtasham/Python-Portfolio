import { getStoredTokens } from "../services/api";

/**
 * Build an authenticated WebSocket URL (e.g. `/ws/notifications/?token=...`).
 */
export function buildWebSocketUrl(path) {
  const { access } = getStoredTokens();
  if (!access) return null;

  const apiBase = import.meta.env.VITE_API_BASE_URL;
  let origin;
  if (apiBase && apiBase.startsWith("http")) {
    const parsed = new URL(apiBase);
    const proto = parsed.protocol === "https:" ? "wss:" : "ws:";
    origin = `${proto}//${parsed.host}`;
  } else {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    origin = `${proto}//${window.location.host}`;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalizedPath}?token=${encodeURIComponent(access)}`;
}
