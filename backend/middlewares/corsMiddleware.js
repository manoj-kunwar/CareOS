import cors from "cors";

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://doctor-and-patient.vercel.app",
  "https://doctor-and-patient-admin.vercel.app",
];

/**
 * Comma-separated CLIENT_URLS env var (or CORS_ORIGINS) extends/overrides the
 * defaults. Requests with no Origin (curl, server-to-server) are allowed.
 */
export const allowedOrigins = () =>
  (process.env.CLIENT_URLS || process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .concat(DEFAULT_ORIGINS);

const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins().includes(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "token", "atoken", "dtoken"],
});

export default corsMiddleware;
