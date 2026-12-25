import helmet from "helmet";

/**
 * Security headers for the JSON API.
 *
 * - Helmet sets X-Content-Type-Options, X-Frame-Options (DENY), HSTS,
 *   Referrer-Policy, COOP, and a strict CSP for API responses.
 * - The API never serves HTML, so the CSP is locked down to `default-src 'none'`.
 * - Permissions-Policy disables powerful browser features the API never needs.
 */
export const apiSecurityHeaders = () => [
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    // API responses are JSON; allow the Vercel origins to read them via CORS.
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
    hsts: { maxAge: 15552000, includeSubDomains: true, preload: false },
    referrerPolicy: { policy: "no-referrer" },
  }),
  (req, res, next) => {
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    next();
  },
];
