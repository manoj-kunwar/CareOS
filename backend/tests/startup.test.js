import { describe, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { validateEnv, envStatus } from "../config/env.js";
import { redactSecrets, describeMongoTarget } from "../utils/redact.js";
import { DEFAULT_RATE_LIMITS, resolveRateLimitConfig } from "../middlewares/rateLimit.js";
import { createApp } from "../app.js";

const validEnv = {
  MONGODB_URI: "mongodb+srv://careos_user:super-secret-pass@cluster0.abcd.mongodb.net/careos?retryWrites=true",
  JWT_SECRET: "a-very-long-random-jwt-secret-value-1234567890",
  ADMIN_EMAIL: "admin@careos.test",
  ADMIN_PASSWORD: "Str0ngAdminPass!",
  CLOUDINARY_NAME: "careos-cloud",
  CLOUDINARY_API_KEY: "123456789012345",
  CLOUDINARY_SECRET_KEY: "cloudinary-secret-value",
  ZEGO_APP_ID: "123456789",
  ZEGO_SERVER_SECRET: "0123456789abcdef0123456789abcdef",
};

describe("environment validation", () => {
  test("accepts a complete configuration without errors or warnings", () => {
    const result = validateEnv(validEnv);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.config.cloudinary, "configured");
    assert.equal(result.config.video, "configured");
  });

  test("reports missing required variables by name and never prints values", () => {
    const result = validateEnv({});
    for (const name of ["MONGODB_URI", "JWT_SECRET"]) {
      assert.ok(result.errors.some((message) => message.includes(name)), `${name} should be reported`);
    }
    assert.equal(
      result.errors.some((message) => message.includes("ADMIN_")),
      false,
      "admin bootstrap vars are optional now that admin auth is database-backed"
    );
    assert.equal(JSON.stringify(result).includes("super-secret-pass"), false);
  });

  test("rejects placeholder credentials, bad Mongo schemes and invalid ports", () => {
    const result = validateEnv({
      ...validEnv,
      JWT_SECRET: "replace-with-a-long-random-secret",
      MONGODB_URI: "postgres://user:pass@host/db",
      ADMIN_PASSWORD: "your-strong-password",
      PORT: "not-a-port",
    });
    assert.ok(result.errors.some((m) => /JWT_SECRET still contains a placeholder/.test(m)));
    assert.ok(result.errors.some((m) => /ADMIN_PASSWORD still contains a placeholder/.test(m)));
    assert.ok(result.errors.some((m) => /MONGODB_URI must start with mongodb/.test(m)));
    assert.ok(result.errors.some((m) => /PORT must be an integer/.test(m)));
  });

  test("warns about weak secrets and missing optional integrations without failing", () => {
    const result = validateEnv({
      MONGODB_URI: "mongodb://127.0.0.1:27017/careos",
      JWT_SECRET: "short",
      ADMIN_EMAIL: "not-an-email",
      ADMIN_PASSWORD: "Str0ngAdminPass!",
    });
    assert.deepEqual(result.errors, []);
    assert.ok(result.warnings.some((m) => /JWT_SECRET is shorter than 32/.test(m)));
    assert.ok(result.warnings.some((m) => /ADMIN_EMAIL/.test(m)));
    assert.ok(result.warnings.some((m) => /Cloudinary is not configured/.test(m)));
    assert.ok(result.warnings.some((m) => /ZEGO video is not configured/.test(m)));
    assert.equal(result.config.cloudinary, "not_configured");
    assert.equal(result.config.video, "not_configured");
  });

  test("warns when only one admin bootstrap variable is set, without blocking startup", () => {
    const emailOnly = validateEnv({ ...validEnv, ADMIN_PASSWORD: "" });
    assert.deepEqual(emailOnly.errors, []);
    assert.ok(emailOnly.warnings.some((m) => /ADMIN_EMAIL is set without ADMIN_PASSWORD/.test(m)));

    const passwordOnly = validateEnv({ ...validEnv, ADMIN_EMAIL: "" });
    assert.deepEqual(passwordOnly.errors, []);
    assert.ok(passwordOnly.warnings.some((m) => /ADMIN_PASSWORD is set without ADMIN_EMAIL/.test(m)));
  });

  test("flags partially configured optional integrations", () => {
    const result = validateEnv({ ...validEnv, CLOUDINARY_SECRET_KEY: "", ZEGO_SERVER_SECRET: "" });
    assert.ok(result.warnings.some((m) => /Cloudinary is partially configured \(missing: CLOUDINARY_SECRET_KEY\)/.test(m)));
    assert.ok(result.warnings.some((m) => /ZEGO video is partially configured \(missing: ZEGO_SERVER_SECRET\)/.test(m)));
  });

  test("envStatus lists variable names and set/missing only", () => {
    const status = envStatus(validEnv);
    assert.ok(status.some(({ name, status: state }) => name === "MONGODB_URI" && state === "set"));
    assert.ok(status.some(({ name, status: state }) => name === "CLIENT_URLS" && state === "missing"));
    const serialized = JSON.stringify(status);
    assert.equal(serialized.includes("super-secret-pass"), false);
    assert.equal(serialized.includes(validEnv.JWT_SECRET), false);
    assert.equal(serialized.includes(validEnv.ZEGO_SERVER_SECRET), false);
  });
});

describe("secret redaction for logs", () => {
  test("masks known secret values and Mongo credentials in arbitrary messages", () => {
    const env = { ...validEnv };
    const message = `connect ECONNREFUSED for ${validEnv.MONGODB_URI} with secret ${validEnv.JWT_SECRET} and ${validEnv.ZEGO_SERVER_SECRET}`;
    const redacted = redactSecrets(message, env);
    for (const secret of [validEnv.MONGODB_URI, validEnv.JWT_SECRET, validEnv.ZEGO_SERVER_SECRET, "super-secret-pass", "careos_user"]) {
      assert.equal(redacted.includes(secret), false, "secret leaked into log text");
    }
    assert.match(redacted, /mongodb\+srv:\/\/\[redacted\]@cluster0\.abcd\.mongodb\.net\/careos/);
    assert.match(redacted, /\[redacted\]/);
  });

  test("masks URL credentials even when they are not in env", () => {
    const redacted = redactSecrets("failed https://user:password123@example.com/path", {});
    assert.equal(redacted.includes("password123"), false);
    assert.match(redacted, /https:\/\/\[redacted\]@example\.com\/path/);
  });

  test("describeMongoTarget keeps host and database but drops credentials and options", () => {
    assert.equal(
      describeMongoTarget(validEnv.MONGODB_URI),
      "mongodb+srv://cluster0.abcd.mongodb.net/careos"
    );
    assert.equal(describeMongoTarget("not-a-uri"), "invalid connection string");
    assert.equal(describeMongoTarget("mongodb://[bad"), "unparseable connection string");
    assert.equal(describeMongoTarget(undefined), "not configured");
  });
});

describe("rate-limit configuration", () => {
  test("defaults are per-endpoint and permit normal usage", () => {
    assert.equal(DEFAULT_RATE_LIMITS.register.max, 10);
    assert.equal(DEFAULT_RATE_LIMITS.patientLogin.max, 20);
    assert.equal(DEFAULT_RATE_LIMITS.doctorLogin.max, 20);
    assert.equal(DEFAULT_RATE_LIMITS.adminLogin.max, 10);
    assert.equal(DEFAULT_RATE_LIMITS.contact.max, 5);
    assert.equal(DEFAULT_RATE_LIMITS.review.max, 10);
    assert.ok(DEFAULT_RATE_LIMITS.global.max >= 500, "global limit must stay generous");
    for (const settings of Object.values(DEFAULT_RATE_LIMITS)) {
      assert.ok(settings.windowMs >= 60_000);
    }
  });

  test("environment variables override individual limits and windows", () => {
    const config = resolveRateLimitConfig({
      RATE_LIMIT_ADMIN_LOGIN_MAX: "4",
      RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS: "120000",
      RATE_LIMIT_CONTACT_MAX: "invalid",
    });
    assert.deepEqual(config.adminLogin, { max: 4, windowMs: 120000 });
    assert.equal(config.contact.max, DEFAULT_RATE_LIMITS.contact.max, "invalid values fall back to defaults");
    assert.equal(config.patientLogin.max, DEFAULT_RATE_LIMITS.patientLogin.max);
  });
});

describe("health endpoint readiness semantics", () => {
  test("reports 200 ok with database latency when the dependency check passes", async () => {
    const app = createApp({
      healthCheck: async () => ({ status: "up", latencyMs: 7 }),
      limiters: createRateLimitersForTest(),
    });
    const response = await request(app).get("/api/health");
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.status, "ok");
    assert.deepEqual(response.body.checks.database, { status: "up", latencyMs: 7 });
    assert.equal(response.headers["x-content-type-options"], "nosniff");
  });

  test("reports 503 unavailable JSON when the database is down or the check throws", async () => {
    for (const healthCheck of [
      async () => ({ status: "down" }),
      async () => {
        throw new Error("boom");
      },
    ]) {
      const app = createApp({ healthCheck, limiters: createRateLimitersForTest() });
      const response = await request(app).get("/api/health");
      assert.equal(response.status, 503);
      assert.equal(response.body.success, false);
      assert.equal(response.body.status, "unavailable");
      assert.deepEqual(response.body.checks.database, { status: "down" });
      assert.equal(response.headers["content-type"].includes("application/json"), true);
    }
  });
});

function createRateLimitersForTest() {
  const limiter = (_req, _res, next) => next();
  return {
    global: limiter,
    register: limiter,
    patientLogin: limiter,
    doctorLogin: limiter,
    adminLogin: limiter,
    contact: limiter,
    review: limiter,
  };
}
