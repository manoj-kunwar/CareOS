/**
 * Helpers for logging configuration and errors without ever printing secrets.
 * Values are never returned — only presence, redacted connection targets and
 * error text with credentials stripped.
 */

// MongoDB URIs are handled by the credential-masking regex below so that hosts
// remain visible in diagnostics while usernames/passwords are always removed.
const SECRET_KEYS = [
  "JWT_SECRET",
  "ADMIN_PASSWORD",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_SECRET_KEY",
  "ZEGO_SERVER_SECRET",
];

/** Replace known secret values and `user:pass@` credentials with a placeholder. */
export const redactSecrets = (value, env = process.env) => {
  let text = String(value ?? "");
  for (const key of SECRET_KEYS) {
    const secret = env?.[key];
    if (secret && secret.length >= 4) {
      text = text.split(secret).join("[redacted]");
    }
  }
  text = text.replace(/(mongodb(?:\+srv)?:\/\/)([^@\s/]+)@/gi, "$1[redacted]@");
  text = text.replace(/(https?:\/\/)([^@\s/:]+):([^@\s/]+)@/gi, "$1[redacted]@");
  return text;
};

/** "mongodb+srv://cluster.example.net/careos" with any credentials removed. */
export const describeMongoTarget = (uri) => {
  if (!uri) return "not configured";
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) return "invalid connection string";
  try {
    const parsed = new URL(uri);
    if (!/^mongodb(\+srv)?:$/.test(parsed.protocol)) return "invalid connection string";
    const database = parsed.pathname.replace(/^\//, "") || "(default)";
    return `${parsed.protocol}//${parsed.host}/${database}`;
  } catch {
    return "unparseable connection string";
  }
};
