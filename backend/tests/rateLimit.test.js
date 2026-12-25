import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
  TEST_ENV,
  api,
  resetDatabase,
  setup,
  teardown,
} from "./helpers.js";

// Low limits for this suite only; every test uses its own client IP so buckets
// never leak between tests. Windows are one minute.
Object.assign(process.env, {
  RATE_LIMIT_REGISTER_MAX: "3",
  RATE_LIMIT_REGISTER_WINDOW_MS: "60000",
  RATE_LIMIT_PATIENT_LOGIN_MAX: "3",
  RATE_LIMIT_PATIENT_LOGIN_WINDOW_MS: "60000",
  RATE_LIMIT_DOCTOR_LOGIN_MAX: "2",
  RATE_LIMIT_DOCTOR_LOGIN_WINDOW_MS: "60000",
  RATE_LIMIT_ADMIN_LOGIN_MAX: "2",
  RATE_LIMIT_ADMIN_LOGIN_WINDOW_MS: "60000",
  RATE_LIMIT_CONTACT_MAX: "2",
  RATE_LIMIT_CONTACT_WINDOW_MS: "60000",
  RATE_LIMIT_REVIEW_MAX: "2",
  RATE_LIMIT_REVIEW_WINDOW_MS: "60000",
});

before(setup);
after(teardown);
beforeEach(resetDatabase);

const fromIp = (ip) => ({ "X-Forwarded-For": ip });

const assertRateLimited = (response, { minRetryAfter = 1, maxRetryAfter = 60 } = {}) => {
  assert.equal(response.status, 429);
  assert.match(response.headers["content-type"], /application\/json/);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, "Too many requests. Please try again later.");
  assert.equal(typeof response.body.retryAfter, "number");

  const retryAfter = Number(response.headers["retry-after"]);
  assert.ok(Number.isInteger(retryAfter), "Retry-After must be an integer number of seconds");
  assert.ok(retryAfter >= minRetryAfter && retryAfter <= maxRetryAfter, `Retry-After ${retryAfter}s out of range`);
  assert.equal(response.body.retryAfter, retryAfter);

  // Standard rate-limit headers (draft-8) are present on limited responses.
  assert.ok(response.headers["ratelimit-policy"], "RateLimit-Policy header is missing");
  assert.ok(response.headers["ratelimit"], "RateLimit header is missing");
};

describe("rate limiting — patient login", () => {
  test("allows requests up to the limit and rejects the next one with 429", async () => {
    const ip = "198.51.100.10";
    const attempt = () =>
      api().post("/api/user/login").set(fromIp(ip)).send({ email: "nobody@example.com", password: "WrongPass123" });

    for (let i = 0; i < 3; i += 1) {
      const response = await attempt();
      assert.equal(response.status, 401, `attempt ${i + 1} should be within the limit`);
      assert.equal(response.body.success, false);
    }

    const limited = await attempt();
    assertRateLimited(limited);
  });

  test("a rate-limited IP is blocked even when it later sends valid-looking data", async () => {
    const ip = "198.51.100.11";
    const attempt = (body) => api().post("/api/user/login").set(fromIp(ip)).send(body);

    for (let i = 0; i < 3; i += 1) {
      assert.equal((await attempt({ email: "nobody@example.com", password: "wrong" })).status, 401);
    }
    const blocked = await attempt({ email: "real@example.com", password: "Password123" });
    assertRateLimited(blocked);
  });

  test("limits are tracked per client IP", async () => {
    const ipA = "198.51.100.12";
    const ipB = "198.51.100.13";
    const attemptFrom = (ip) =>
      api().post("/api/user/login").set(fromIp(ip)).send({ email: "nobody@example.com", password: "wrong" });

    for (let i = 0; i < 3; i += 1) assert.equal((await attemptFrom(ipA)).status, 401);
    assertRateLimited(await attemptFrom(ipA));

    const otherIp = await attemptFrom(ipB);
    assert.equal(otherIp.status, 401, "a different client IP must have its own bucket");
    assert.equal(otherIp.headers["retry-after"], undefined);
  });
});

describe("rate limiting — registration", () => {
  test("counts invalid attempts and blocks a valid registration once exceeded", async () => {
    const ip = "198.51.100.20";
    const invalid = { name: "A", email: "not-an-email", password: "short" };
    for (let i = 0; i < 3; i += 1) {
      const response = await api().post("/api/user/register").set(fromIp(ip)).send(invalid);
      assert.equal(response.status, 400);
    }

    const blocked = await api().post("/api/user/register").set(fromIp(ip)).send({
      name: "Real Patient",
      email: "real.patient@example.com",
      password: "Password123",
    });
    assertRateLimited(blocked);
  });

  test("valid registrations within the limit still succeed", async () => {
    const ip = "198.51.100.21";
    for (let i = 0; i < 3; i += 1) {
      const response = await api().post("/api/user/register").set(fromIp(ip)).send({
        name: `Patient ${i}`,
        email: `patient.${i}@example.com`,
        password: "Password123",
      });
      assert.equal(response.status, 200);
      assert.ok(response.body.token);
    }
    const blocked = await api().post("/api/user/register").set(fromIp(ip)).send({
      name: "Patient 4",
      email: "patient.4@example.com",
      password: "Password123",
    });
    assertRateLimited(blocked);
  });
});

describe("rate limiting — staff and spam endpoints", () => {
  test("admin login limit is independent from doctor login for the same IP", async () => {
    const ip = "198.51.100.30";
    const wrongAdmin = () =>
      api().post("/api/admin/login").set(fromIp(ip)).send({ email: TEST_ENV.ADMIN_EMAIL, password: "wrong" });
    const wrongDoctor = () =>
      api().post("/api/doctor/login").set(fromIp(ip)).send({ email: "nobody@example.com", password: "wrong" });

    for (let i = 0; i < 2; i += 1) assert.equal((await wrongAdmin()).status, 401);
    assertRateLimited(await wrongAdmin());

    // Doctor login has its own bucket (limit 2) and is unaffected by admin.
    for (let i = 0; i < 2; i += 1) {
      const response = await wrongDoctor();
      assert.equal(response.status, 401);
    }
    assertRateLimited(await wrongDoctor());

    // Patient login and registration remain available on the same IP.
    const patient = await api()
      .post("/api/user/login")
      .set(fromIp(ip))
      .send({ email: "nobody@example.com", password: "wrong" });
    assert.equal(patient.status, 401);

    const register = await api()
      .post("/api/user/register")
      .set(fromIp(ip))
      .send({ name: "A", email: "bad", password: "short" });
    assert.equal(register.status, 400);
  });

  test("contact submissions are limited independently", async () => {
    const ip = "198.51.100.40";
    const send = () =>
      api().post("/api/contact/send").set(fromIp(ip)).send({
        name: "Visitor",
        email: "visitor@example.com",
        subject: "Hello",
        message: "Testing the contact form rate limit.",
      });

    assert.equal((await send()).status, 200);
    assert.equal((await send()).status, 200);
    assertRateLimited(await send());
  });

  test("review submissions are limited even for authenticated patients", async () => {
    const ip = "198.51.100.50";
    const token = jwt.sign({ id: "64b000000000000000000001", role: "user" }, TEST_ENV.JWT_SECRET, {
      expiresIn: "1h",
    });
    const send = () =>
      api().post("/api/reviews/add").set(fromIp(ip)).set("token", token).send({});

    for (let i = 0; i < 2; i += 1) {
      const response = await send();
      assert.equal(response.status, 400, "invalid review payloads still count toward the limit");
    }
    assertRateLimited(await send());
  });
});
