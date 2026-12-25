/** Small response helpers so controllers share one error shape. */

export const ok = (res, payload = {}) => res.json({ success: true, ...payload });

export const fail = (res, message = "Something went wrong", status = 400) =>
  res.status(status).json({ success: false, message });

export const unauthorized = (res, message = "Not Authorized. Login Again") =>
  fail(res, message, 401);

export const forbidden = (res, message = "You do not have permission to do that") =>
  fail(res, message, 403);

export const notFound = (res, message = "Not found") => fail(res, message, 404);

/**
 * Turn thrown errors into a safe client message. Duplicate-key and validation
 * errors get friendly copy; everything else falls back to a generic message in
 * production so internals are never leaked.
 */
export const errorMessage = (error, fallback = "Something went wrong") => {
  if (!error) return fallback;
  if (error.code === 11000) return "An account with these details already exists";
  if (error.name === "CastError") return "Invalid identifier";
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors || {})[0];
    return first?.message || "Invalid details";
  }
  if (process.env.NODE_ENV !== "production" && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
};
