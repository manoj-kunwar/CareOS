import express from "express";
import corsMiddleware from "./middlewares/corsMiddleware.js";
import { apiSecurityHeaders } from "./middlewares/securityHeaders.js";
import { createRateLimiters } from "./middlewares/rateLimit.js";
import { databaseHealth } from "./config/mongodb.js";
import adminRouter from "./routes/adminRoute.js";
import doctorRouter from "./routes/doctorRoute.js";
import userRouter from "./routes/userRouter.js";
import contactRouter from "./routes/contactRoutes.js";
import videoRouter from "./routes/videoRoute.js";
import reviewRouter from "./routes/reviewsRoute.js";
import { notFound } from "./utils/http.js";

const integrationsConfigured = () => ({
  cloudinary:
    process.env.CLOUDINARY_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_SECRET_KEY
      ? "configured"
      : "not_configured",
  video: process.env.ZEGO_APP_ID && process.env.ZEGO_SERVER_SECRET ? "configured" : "not_configured",
});

/**
 * Express app without any database or network bootstrapping (used by tests and
 * server.js). `healthCheck` and `limiters` can be injected for tests.
 */
export const createApp = ({ healthCheck = databaseHealth, limiters = createRateLimiters() } = {}) => {
  const app = express();

  app.disable("x-powered-by");
  // Render terminates TLS at a single proxy in front of the service. Trusting
  // exactly one hop makes req.ip the real client IP for rate limiting without
  // letting clients spoof X-Forwarded-For through the proxy.
  app.set("trust proxy", 1);

  app.use(apiSecurityHeaders());
  app.use(corsMiddleware);
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (req, res) => res.json({ success: true, message: "CareOS API is running" }));

  // Readiness probe: only healthy when MongoDB actually answers. Load balancers
  // and uptime monitors should treat any non-200 response as unavailable.
  app.get("/api/health", async (req, res) => {
    let database;
    try {
      database = await healthCheck();
    } catch {
      database = { status: "down" };
    }
    const healthy = database?.status === "up";

    res.status(healthy ? 200 : 503).json({
      success: healthy,
      status: healthy ? "ok" : "unavailable",
      service: "careos-api",
      uptime: Number(process.uptime().toFixed(1)),
      timestamp: new Date().toISOString(),
      checks: {
        database: healthy
          ? { status: "up", latencyMs: database.latencyMs ?? null }
          : { status: "down" },
        ...integrationsConfigured(),
      },
    });
  });

  // Loose global limit for the API (health checks are excluded above).
  app.use("/api", limiters.global);

  // Per-endpoint limits for credential, abuse and spam-prone routes.
  app.use("/api/user/register", limiters.register);
  app.use("/api/user/login", limiters.patientLogin);
  app.use("/api/doctor/login", limiters.doctorLogin);
  app.use("/api/admin/register", limiters.register);
  app.use("/api/admin/login", limiters.adminLogin);
  app.use("/api/contact/send", limiters.contact);
  app.use("/api/reviews/add", limiters.review);

  app.use("/api/admin", adminRouter);
  app.use("/api/doctor", doctorRouter);
  app.use("/api/user", userRouter);
  app.use("/api/contact", contactRouter);
  app.use("/api/video", videoRouter);
  app.use("/api/reviews", reviewRouter);

  app.use((req, res) => notFound(res, "Route not found"));

  // Central error handler: malformed JSON bodies, multer errors, unexpected throws.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error?.type === "entity.parse.failed") {
      return res.status(400).json({ success: false, message: "Invalid JSON body" });
    }
    if (error?.name === "MulterError" || error?.code?.startsWith?.("LIMIT_")) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ success: false, message: "Image must be 5MB or smaller" });
      }
      // Wrong field name, too many files, etc. are client errors, not 500s.
      return res.status(400).json({ success: false, message: "Invalid file upload" });
    }
    if (error?.message?.includes("Not allowed by CORS")) {
      return res.status(403).json({ success: false, message: "Origin not allowed" });
    }
    if (error?.message?.startsWith("Only JPG")) {
      return res.status(400).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Unexpected server error" });
  });

  return app;
};

export default createApp();
