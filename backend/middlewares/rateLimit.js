import { rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/**
 * IP-based rate limits for sensitive endpoints. They are intentionally scoped
 * per route (not one shared bucket) so heavy use of one endpoint, e.g.
 * registration, does not lock a user out of login or browsing.
 *
 * Override a limit or window with RATE_LIMIT_<NAME>_MAX / RATE_LIMIT_<NAME>_WINDOW_MS,
 * e.g. RATE_LIMIT_ADMIN_LOGIN_MAX=5.
 *
 * Storage: express-rate-limit's in-memory store is per process, which matches
 * the single Render instance used by CareOS. If the service is ever scaled to
 * multiple instances, pass a shared store (for example rate-limit-redis) to
 * each limiter so limits are enforced across instances.
 */
export const DEFAULT_RATE_LIMITS = {
  global: { max: 1000, windowMs: 15 * MINUTE },
  register: { max: 10, windowMs: HOUR },
  patientLogin: { max: 20, windowMs: 15 * MINUTE },
  doctorLogin: { max: 20, windowMs: 15 * MINUTE },
  adminLogin: { max: 10, windowMs: 15 * MINUTE },
  contact: { max: 5, windowMs: 15 * MINUTE },
  review: { max: 10, windowMs: HOUR },
};

const RATE_LIMIT_MESSAGE = "Too many requests. Please try again later.";

const numberFromEnv = (env, name, fallback) => {
  const raw = String(env?.[name] ?? "").trim();
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
};

/** Resolve the effective settings for every limiter from defaults + env. */
export const resolveRateLimitConfig = (env = process.env) => {
  const config = {};
  for (const [name, defaults] of Object.entries(DEFAULT_RATE_LIMITS)) {
    const prefix = `RATE_LIMIT_${name.replace(/([A-Z])/g, "_$1").toUpperCase()}`;
    config[name] = {
      max: numberFromEnv(env, `${prefix}_MAX`, defaults.max),
      windowMs: numberFromEnv(env, `${prefix}_WINDOW_MS`, defaults.windowMs),
    };
  }
  return config;
};

/** One limiter instance: standard headers, JSON 429 body and Retry-After. */
export const createLimiter = ({ max, windowMs, message = RATE_LIMIT_MESSAGE }) =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message,
    handler: (req, res, _next, options) => {
      const resetTime = req.rateLimit?.resetTime;
      const remainingMs =
        resetTime instanceof Date ? resetTime.getTime() - Date.now() : options.windowMs;
      const retryAfter = Math.max(1, Math.ceil(remainingMs / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      res.status(options.statusCode).json({
        success: false,
        message: options.message,
        retryAfter,
      });
    },
  });

/** Build an independent limiter for every protected endpoint. */
export const createRateLimiters = (env = process.env) => {
  const config = resolveRateLimitConfig(env);
  return Object.fromEntries(
    Object.entries(config).map(([name, settings]) => [name, createLimiter(settings)])
  );
};
