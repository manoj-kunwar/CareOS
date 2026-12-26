/**
 * Startup environment validation. Returns human-readable problems (variable
 * names only, never values) and a non-secret summary used for logs and health.
 */

export const REQUIRED_VARS = ["MONGODB_URI", "JWT_SECRET"];
// Optional: only used once to seed the first database-backed admin account.
export const ADMIN_BOOTSTRAP_VARS = ["ADMIN_EMAIL", "ADMIN_PASSWORD"];
export const CLOUDINARY_VARS = ["CLOUDINARY_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_SECRET_KEY"];
export const VIDEO_VARS = ["ZEGO_APP_ID", "ZEGO_SERVER_SECRET"];

const PLACEHOLDER = /^(replace-with|your[-_]|changeme|change-me)/i;

const read = (env, name) => String(env?.[name] ?? "").trim();

const looksLikePlaceholder = (value) =>
  !value || PLACEHOLDER.test(value) || /<[^>]+>/.test(value);

/** Validate configuration and describe optional integrations. */
export const validateEnv = (env = process.env) => {
  const errors = [];
  const warnings = [];

  for (const name of REQUIRED_VARS) {
    if (!read(env, name)) {
      errors.push(`${name} is required but is not set`);
    }
  }

  for (const name of [...REQUIRED_VARS, ...ADMIN_BOOTSTRAP_VARS, ...CLOUDINARY_VARS, ...VIDEO_VARS]) {
    const value = read(env, name);
    if (value && looksLikePlaceholder(value)) {
      errors.push(`${name} still contains a placeholder value`);
    }
  }

  const mongoUri = read(env, "MONGODB_URI");
  if (mongoUri && !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    errors.push("MONGODB_URI must start with mongodb:// or mongodb+srv://");
  }

  const port = read(env, "PORT");
  if (port && !(Number.isInteger(Number(port)) && Number(port) >= 1 && Number(port) <= 65535)) {
    errors.push("PORT must be an integer between 1 and 65535");
  }

  const jwtSecret = read(env, "JWT_SECRET");
  if (jwtSecret && !looksLikePlaceholder(jwtSecret) && jwtSecret.length < 32) {
    warnings.push("JWT_SECRET is shorter than 32 characters — use a longer random value");
  }

  const adminEmail = read(env, "ADMIN_EMAIL");
  const adminPassword = read(env, "ADMIN_PASSWORD");
  if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    warnings.push("ADMIN_EMAIL does not look like an email address");
  }
  if (adminEmail && !adminPassword) {
    warnings.push("ADMIN_EMAIL is set without ADMIN_PASSWORD — the first admin will not be seeded");
  }
  if (!adminEmail && adminPassword) {
    warnings.push("ADMIN_PASSWORD is set without ADMIN_EMAIL — the first admin will not be seeded");
  }
  if (adminPassword && Buffer.byteLength(adminPassword, "utf8") > 72) {
    errors.push("ADMIN_PASSWORD must be 72 bytes or fewer");
  }

  const cloudinarySet = CLOUDINARY_VARS.filter((name) => read(env, name) && !looksLikePlaceholder(read(env, name)));
  const cloudinaryMissing = CLOUDINARY_VARS.filter((name) => !cloudinarySet.includes(name));
  let cloudinary = "configured";
  if (cloudinarySet.length === 0) {
    cloudinary = "not_configured";
    warnings.push("Cloudinary is not configured — image uploads will fail");
  } else if (cloudinaryMissing.length) {
    cloudinary = "not_configured";
    warnings.push(`Cloudinary is partially configured (missing: ${cloudinaryMissing.join(", ")}) — image uploads will fail`);
  }

  const videoSet = VIDEO_VARS.filter((name) => read(env, name) && !looksLikePlaceholder(read(env, name)));
  const videoMissing = VIDEO_VARS.filter((name) => !videoSet.includes(name));
  let video = "configured";
  if (videoSet.length === 0) {
    video = "not_configured";
    warnings.push("ZEGO video is not configured — video consultations will return 503");
  } else if (videoMissing.length) {
    video = "not_configured";
    warnings.push(`ZEGO video is partially configured (missing: ${videoMissing.join(", ")}) — video consultations will return 503`);
  } else {
    if (!/^\d+$/.test(read(env, "ZEGO_APP_ID"))) {
      warnings.push("ZEGO_APP_ID should be numeric");
    }
    if (read(env, "ZEGO_SERVER_SECRET").length !== 32) {
      warnings.push("ZEGO_SERVER_SECRET should be exactly 32 characters");
    }
  }

  return {
    errors,
    warnings,
    config: { cloudinary, video, nodeEnv: read(env, "NODE_ENV") || "development" },
  };
};

/** Names of every known variable with set/missing status — safe to log. */
export const envStatus = (env = process.env) =>
  [
    ...REQUIRED_VARS,
    ...ADMIN_BOOTSTRAP_VARS,
    ...CLOUDINARY_VARS,
    ...VIDEO_VARS,
    "PORT",
    "CLIENT_URLS",
  ].map((name) => ({
    name,
    status: read(env, name) ? "set" : "missing",
  }));
