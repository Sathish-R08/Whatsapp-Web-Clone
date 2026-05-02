/** API client wiring — env-tunable without code changes across deploys. */

const trimmed = typeof import.meta.env.VITE_API_URL === "string"
  ? import.meta.env.VITE_API_URL.trim()
  : "";

export const apiBaseUrl =
  trimmed !== ""
    ? trimmed.replace(/\/+$/, "")
    : "http://localhost:5000";

const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
export const apiTimeoutMs =
  Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 30000;
