/** Base URL for the CareOS API. Configure via VITE_BACKEND_URL. */
const PRODUCTION_BACKEND_URL = "https://careos-nmob.onrender.com";
const RETIRED_BACKEND_URLS = new Set(["https://careos-ljoq.onrender.com"]);

/** Resolve the API URL, ignoring a retired host left in a hosting dashboard. */
export const resolveBackendUrl = (configured, isDev = import.meta.env.DEV) => {
  const value = (configured || "").trim().replace(/\/+$/, "");
  if (!value) return isDev ? "http://localhost:4000" : PRODUCTION_BACKEND_URL;
  return RETIRED_BACKEND_URLS.has(value) ? PRODUCTION_BACKEND_URL : value;
};

export const backendUrl = resolveBackendUrl(import.meta.env.VITE_BACKEND_URL);

/** Prefer the API's friendly error message over axios' generic "Request failed". */
export const apiError = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || fallback;
