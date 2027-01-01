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
