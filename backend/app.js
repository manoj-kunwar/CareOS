import express from "express";
import corsMiddleware from "./middlewares/corsMiddleware.js";
import adminRouter from "./routes/adminRoute.js";
import doctorRouter from "./routes/doctorRoute.js";
import userRouter from "./routes/userRouter.js";
import contactRouter from "./routes/contactRoutes.js";
import videoRouter from "./routes/videoRoute.js";
import reviewRouter from "./routes/reviewsRoute.js";
import { notFound } from "./utils/http.js";

/** Express app without any database or network bootstrapping (used by tests and server.js). */
export const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.use(corsMiddleware);
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (req, res) => res.json({ success: true, message: "CareOS API is running" }));
  app.get("/api/health", (req, res) => res.json({ success: true, uptime: process.uptime() }));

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
    if (error?.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ success: false, message: "Image must be 5MB or smaller" });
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
