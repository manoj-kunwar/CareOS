import mongoose from "mongoose";
import { describeMongoTarget } from "../utils/redact.js";
import { logger } from "../utils/logger.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Connect to MongoDB, retrying transient failures (Atlas maintenance, cold
 * starts). Throws with a clear message once all attempts fail; callers decide
 * whether that is fatal (it is for server.js).
 */
export const connectDb = async ({
  uri = process.env.MONGODB_URI,
  retries = 3,
  retryDelayMs = 5000,
  serverSelectionTimeoutMS = 10000,
} = {}) => {
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");
  }

  mongoose.set("strictQuery", true);
  const target = describeMongoTarget(uri);
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const startedAt = Date.now();
    try {
      logger.info(`Connecting to MongoDB at ${target} (attempt ${attempt}/${retries})`);
      await mongoose.connect(uri, { serverSelectionTimeoutMS });
      logger.info(`MongoDB connected in ${Date.now() - startedAt}ms`);
      return mongoose.connection;
    } catch (error) {
      lastError = error;
      logger.warn(`MongoDB connection attempt ${attempt}/${retries} failed: ${error.message}`);
      if (attempt < retries) await delay(retryDelayMs * attempt);
    }
  }

  throw new Error(
    `Could not connect to MongoDB at ${target} after ${retries} attempts: ${lastError?.message || "unknown error"}`
  );
};

/**
 * Readiness probe used by GET /api/health. Reports "down" when Mongoose is not
 * connected or the database does not answer a ping in time. Never throws.
 */
export const databaseHealth = async ({ timeoutMs = 2500 } = {}) => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { status: "down" };
  }

  const startedAt = Date.now();
  let timer;
  try {
    await Promise.race([
      mongoose.connection.db.admin().command({ ping: 1 }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("MongoDB ping timed out")), timeoutMs);
      }),
    ]);
    return { status: "up", latencyMs: Date.now() - startedAt };
  } catch {
    return { status: "down" };
  } finally {
    clearTimeout(timer);
  }
};

export default connectDb;
