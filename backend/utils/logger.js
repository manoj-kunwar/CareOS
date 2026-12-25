import { redactSecrets } from "./redact.js";

const timestamp = () => new Date().toISOString();

const clean = (value) => {
  if (value instanceof Error) return redactSecrets(value.stack || value.message || String(value));
  if (typeof value === "string") return redactSecrets(value);
  return value;
};

/** Minimal timestamped logger. Every string passes through redactSecrets. */
export const logger = {
  info: (...args) => console.log(`[${timestamp()}] [info]`, ...args.map(clean)),
  warn: (...args) => console.warn(`[${timestamp()}] [warn]`, ...args.map(clean)),
  error: (...args) => console.error(`[${timestamp()}] [error]`, ...args.map(clean)),
};
