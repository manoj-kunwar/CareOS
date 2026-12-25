/** Base URL for the CareOS API. Configure via VITE_BACKEND_URL. */
export const backendUrl = (
  import.meta.env.VITE_BACKEND_URL || "http://localhost:4000"
).replace(/\/$/, "");

/** Prefer the API's friendly error message over axios' generic "Request failed". */
export const apiError = (error, fallback = "Something went wrong. Please try again.") =>
  error?.response?.data?.message || fallback;
