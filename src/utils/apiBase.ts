const DEFAULT_CLOUD_API_ORIGIN = "https://nath-point-brod.ai.studio";

const STATIC_HOST_SUFFIXES = ["nathpointbrod.fr", ".github.io", ".netlify.app", ".vercel.app"];

/**
 * Resolves the API endpoint URL.
 * - On Cloud Run / AI Studio / localhost: uses same-origin relative `/api/...`.
 * - On static hosts (GitHub Pages `www.nathpointbrod.fr`, `*.github.io`, etc.):
 *   routes `/api/...` requests to the live Cloud Run Express server where the
 *   Gemini API key stays safely server-side.
 */
export function getApiBaseUrl(): string {
  const configured =
    typeof import.meta !== "undefined" &&
    import.meta.env &&
    typeof import.meta.env.VITE_API_BASE_URL === "string"
      ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "")
      : "";
  if (configured) return configured;

  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    const isStaticHost = STATIC_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(suffix)
    );
    if (isStaticHost) {
      return DEFAULT_CLOUD_API_ORIGIN;
    }
  }
  return "";
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

/**
 * Calls a backend AI endpoint with automatic retry for Cloud Run cold starts
 * or brief mobile network hiccups (retries once on network failure / 502 / 503 / 504).
 */
export async function fetchAiWithRetry(
  path: string,
  init: RequestInit,
  timeoutMs = 35000
): Promise<Response> {
  const url = apiUrl(path);
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (attempt === 1 && (resp.status === 502 || resp.status === 503 || resp.status === 504)) {
        await new Promise((r) => setTimeout(r, 1400));
        continue;
      }
      return resp;
    } catch (err: unknown) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt === 1) {
        await new Promise((r) => setTimeout(r, 1400));
        continue;
      }
    }
  }

  if (lastErr instanceof Error && lastErr.name === "AbortError") {
    throw new Error("Le serveur IA a mis trop de temps à répondre (réveil en cours).");
  }
  throw new Error("Connexion momentanément coupée avec le serveur IA.");
}
