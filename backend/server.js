import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDb from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import { envStatus, validateEnv } from "./config/env.js";
import { ensureBootstrapAdmin } from "./utils/adminBootstrap.js";
import { describeMongoTarget } from "./utils/redact.js";
import { logger } from "./utils/logger.js";

const parsePort = (raw) => {
  if (raw === undefined || raw === "") return 4000;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${raw}" — expected an integer between 1 and 65535`);
  }
  return port;
};

let server;
let shuttingDown = false;

const shutdown = async (signal, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received — shutting down gracefully`);
  // Never let a hung keep-alive connection block Render's shutdown forever.
  const forceExit = setTimeout(() => process.exit(exitCode || 1), 10000);
  forceExit.unref();

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      logger.info("HTTP server closed");
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("MongoDB connection closed");
    }
    logger.info("Shutdown complete");
    process.exit(exitCode);
  } catch (error) {
    logger.error("Error during shutdown", error);
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", reason instanceof Error ? reason : new Error(String(reason)));
  shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", error);
  shutdown("uncaughtException", 1);
});

const startServer = async () => {
  const startedAt = Date.now();
  logger.info(
    `CareOS API starting (NODE_ENV=${process.env.NODE_ENV || "development"}, Node ${process.version}, pid ${process.pid})`
  );

  const port = parsePort(process.env.PORT);
  const validation = validateEnv(process.env);

  logger.info(
    `Environment: ${envStatus(process.env)
      .map(({ name, status }) => `${name}=${status}`)
      .join(" ")}`
  );

  for (const warning of validation.warnings) logger.warn(warning);

  if (validation.errors.length) {
    for (const error of validation.errors) logger.error(error);
    throw new Error(`Invalid configuration (${validation.errors.length} problem(s)) — fix the environment variables above`);
  }

  logger.info(
    `Optional integrations: cloudinary=${validation.config.cloudinary}, video=${validation.config.video}`
  );

  // Fatal if MongoDB is unreachable: without a database every API route fails,
  // so it is better to exit and let Render surface a failed deploy than to
  // answer requests with errors. connectDb already logs each attempt.
  await connectDb();

  const adminBootstrap = await ensureBootstrapAdmin(process.env);
  if (adminBootstrap.created) {
    logger.info("Admin bootstrap: created the first admin account from ADMIN_EMAIL/ADMIN_PASSWORD");
  } else if (adminBootstrap.reason === "admins_exist") {
    logger.info("Admin bootstrap: skipped — admin accounts already exist in MongoDB");
  } else {
    logger.info("Admin bootstrap: skipped — ADMIN_EMAIL/ADMIN_PASSWORD not set");
  }

  mongoose.connection.on("disconnected", () =>
    logger.warn("MongoDB disconnected — /api/health will report 503 until it reconnects")
  );
  mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));
  mongoose.connection.on("error", (error) => logger.error("MongoDB connection error", error));

  try {
    await connectCloudinary();
    logger.info("Cloudinary configured");
  } catch (error) {
    // Listings and bookings still work without media uploads; surface the reason clearly.
    logger.warn(`Cloudinary not configured — image uploads will fail: ${error.message}`);
  }

  if (validation.config.video === "configured") {
    logger.info(`ZEGO video configured (app id ${process.env.ZEGO_APP_ID})`);
  } else {
    logger.warn("ZEGO video not configured — video consultation endpoints will return 503");
  }

  await new Promise((resolve, reject) => {
    server = app.listen(port, "0.0.0.0", resolve);
    server.once("error", reject);
  });

  logger.info(`CareOS API listening on 0.0.0.0:${port} (startup ${Date.now() - startedAt}ms)`);
  logger.info(`MongoDB target: ${describeMongoTarget(process.env.MONGODB_URI)}`);
  logger.info(`Health check: http://127.0.0.1:${port}/api/health`);
};

startServer().catch((error) => {
  logger.error("Failed to start server", error);
  process.exit(1);
});

export { app };
