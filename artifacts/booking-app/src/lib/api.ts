/**
 * Base URL for API requests.
 *
 * Web (Replit dev/prod): VITE_API_URL is empty → relative "/api/..." URLs
 * work because frontend and backend share the same domain via the reverse proxy.
 *
 * Capacitor (iOS / Android): set VITE_API_URL to the deployed API origin
 * (e.g. https://diwan-stays.replit.app) at build time so native WebViews
 * can reach the Express server over HTTPS.
 */
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export async function apiFetch<T = unknown>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error((err as { error?: string }).error || "Request failed");
  }
  return res.json() as Promise<T>;
}
