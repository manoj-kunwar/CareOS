import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
  TEST_ENV,
  api,
  bookSlot,
  createDoctor,
  loginAdmin,
  registerUser,
  resetDatabase,
  setup,
  teardown,
} from "./helpers.js";

before(setup);
after(teardown);
beforeEach(resetDatabase);

describe("security headers", () => {
  test("API responses include hardening headers and hide the server fingerprint", async () => {
    const response = await api().get("/api/health");
    assert.equal(response.status, 200);

    assert.equal(response.headers["x-content-type-options"], "nosniff");
    assert.equal(response.headers["x-frame-options"], "DENY");
    assert.equal(response.headers["referrer-policy"], "no-referrer");
    assert.match(response.headers["strict-transport-security"], /max-age=15552000/);
    assert.match(response.headers["strict-transport-security"], /includeSubDomains/);
    assert.equal(
      response.headers["permissions-policy"],
      "camera=(), microphone=(), geolocation=(), payment=()"
    );
    assert.match(response.headers["content-security-policy"], /default-src 'none'/);
    assert.match(response.headers["content-security-policy"], /frame-ancestors 'none'/);
    assert.equal(response.headers["x-powered-by"], undefined);
    assert.equal(response.headers["access-control-allow-origin"], undefined, "no CORS header without an Origin");
  });

  test("error and not-found responses carry the same security headers", async () => {
    const response = await api().get("/api/does-not-exist");
    assert.equal(response.status, 404);
    assert.equal(response.headers["x-content-type-options"], "nosniff");
    assert.equal(response.headers["x-frame-options"], "DENY");
    assert.ok(response.headers["content-security-policy"]);
    assert.equal(response.body.success, false);
  });
});

describe("CORS enforcement", () => {
  test("preflight from an allowed origin returns 204 with CORS headers", async () => {
    const response = await api()
      .options("/api/user/login")
      .set("Origin", "https://doctor-and-patient.vercel.app")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type,token");

    assert.equal(response.status, 204);
    assert.equal(response.headers["access-control-allow-origin"], "https://doctor-and-patient.vercel.app");
    assert.match(response.headers["access-control-allow-methods"], /POST/);
    assert.match(response.headers["access-control-allow-headers"], /token/);
    assert.equal(response.headers["x-content-type-options"], "nosniff");
  });

  test("admin origin is allowed for staff requests", async () => {
    const response = await api()
      .options("/api/admin/login")
      .set("Origin", "https://doctor-and-patient-admin.vercel.app")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type,atoken");
    assert.equal(response.status, 204);
    assert.equal(response.headers["access-control-allow-origin"], "https://doctor-and-patient-admin.vercel.app");
  });

  test("requests from an unknown origin are rejected with 403 JSON and no CORS grant", async () => {
    const response = await api()
      .post("/api/user/login")
      .set("Origin", "https://evil.example.com")
      .send({ email: "a@b.com", password: "Password123" });

    assert.equal(response.status, 403);
    assert.equal(response.body.success, false);
    assert.equal(response.body.message, "Origin not allowed");
    assert.equal(response.headers["access-control-allow-origin"], undefined);
    assert.equal(response.headers["x-content-type-options"], "nosniff");
  });

  test("a disallowed preflight is rejected as well", async () => {
    const response = await api()
      .options("/api/user/login")
      .set("Origin", "https://evil.example.com")
      .set("Access-Control-Request-Method", "POST");
    assert.equal(response.status, 403);
    assert.equal(response.headers["access-control-allow-origin"], undefined);
  });
});

describe("JWT and role regression checks", () => {
  const asUser = (token) => ({ token });
  const asDoctor = (token) => ({ dtoken: token });
  const asAdmin = (token) => ({ atoken: token });

  test("invalid, tampered and expired patient tokens are rejected with 401", async () => {
    const valid = await registerUser();
    const [header, payload, signature] = valid.token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...jwt.decode(valid.token), id: "64b000000000000000000009" })
    ).toString("base64url");

    const expired = jwt.sign({ id: "64b000000000000000000001", role: "user" }, TEST_ENV.JWT_SECRET, {
      expiresIn: -60,
    });
    const wrongSecret = jwt.sign({ id: "64b000000000000000000001", role: "user" }, "some-other-secret");
    const unsigned = jwt.sign({ id: "64b000000000000000000001", role: "user" }, "", { algorithm: "none" });

    const badTokens = [
      "not-a-jwt",
      `${header}.${payload}.`,
      `${header}.${tamperedPayload}.${signature}`,
      expired,
      wrongSecret,
      unsigned,
    ];

    for (const token of badTokens) {
      const response = await api().get("/api/user/get-profile").set(asUser(token));
      assert.equal(response.status, 401, `token should be rejected: ${token.slice(0, 24)}`);
      assert.equal(response.body.success, false);
    }
  });

  test("expired, tampered and wrong-role tokens are rejected on staff and doctor routes", async () => {
    const { token: doctorToken } = await createDoctor();
    const adminToken = await loginAdmin();

    const expiredAdmin = jwt.sign(
      { email: TEST_ENV.ADMIN_EMAIL, role: "admin" },
      TEST_ENV.JWT_SECRET,
      { expiresIn: -60 }
    );
    const expiredDoctor = jwt.sign({ id: "64b000000000000000000001", role: "doctor" }, TEST_ENV.JWT_SECRET, {
      expiresIn: -60,
    });
    const tamperedAdmin = adminToken.replace(/.$/, (c) => (c === "a" ? "b" : "a"));

    assert.equal((await api().get("/api/admin/dashboard").set(asAdmin(expiredAdmin))).status, 401);
    assert.equal((await api().get("/api/admin/dashboard").set(asAdmin(tamperedAdmin))).status, 401);
    // Doctor token presented as an admin token is a valid JWT but the wrong role.
    assert.equal((await api().get("/api/admin/dashboard").set(asAdmin(doctorToken))).status, 403);
    assert.equal((await api().get("/api/doctor/appointments").set(asDoctor(expiredDoctor))).status, 401);
    assert.equal((await api().get("/api/doctor/appointments").set(asDoctor(adminToken))).status, 401);
  });

  test("a patient token cannot access admin or doctor-only endpoints", async () => {
    const patient = await registerUser();
    const { token: doctorToken } = await createDoctor();
    const adminToken = await loginAdmin();

    // Patient token in every header slot: admin guard rejects the role (403),
    // doctor guard requires role "doctor" (401).
    const adminRoutes = [
      ["get", "/api/admin/dashboard"],
      ["post", "/api/admin/all-doctors"],
      ["get", "/api/admin/appointments"],
      ["get", "/api/contact/list"],
      ["get", "/api/reviews/admin/all"],
    ];
    for (const [method, path] of adminRoutes) {
      let response = await api()[method](path).set(asAdmin(patient.token));
      assert.equal(response.status, 403, `${method.toUpperCase()} ${path} (patient token as atoken)`);
      response = await api()[method](path).set("Authorization", `Bearer ${patient.token}`);
      assert.equal(response.status, 401, `${method.toUpperCase()} ${path} (patient bearer, no atoken)`);
      assert.equal(response.body.success, false);
    }

    const doctorRoutes = [
      ["get", "/api/doctor/appointments"],
      ["get", "/api/doctor/dashboard"],
      ["get", "/api/doctor/profile"],
    ];
    for (const [method, path] of doctorRoutes) {
      const response = await api()[method](path).set(asDoctor(patient.token));
      assert.equal(response.status, 401, `${method.toUpperCase()} ${path}`);
    }

    // The doctor's own token still works for comparison.
    const own = await api().get("/api/doctor/profile").set(asDoctor(doctorToken));
    assert.equal(own.status, 200);
    assert.ok(adminToken);
  });

  test("a doctor token cannot access patient-only endpoints", async () => {
    const { token: doctorToken } = await createDoctor();
    const own = await api().get("/api/doctor/profile").set(asDoctor(doctorToken));
    assert.equal(own.status, 200);

    const patientOnly = [
      ["get", "/api/user/get-profile"],
      ["get", "/api/user/appointments"],
      ["post", "/api/user/cancel-appointment"],
      ["post", "/api/user/book-appointment"],
      ["post", "/api/reviews/add"],
    ];
    for (const [method, path] of patientOnly) {
      // Doctor token in the patient token header.
      let response = await api()[method](path).set(asUser(doctorToken)).send({});
      assert.equal(response.status, 401, `${method.toUpperCase()} ${path} (dtoken value as token)`);
      // Doctor token as bearer token.
      response = await api()[method](path).set("Authorization", `Bearer ${doctorToken}`).send({});
      assert.equal(response.status, 401, `${method.toUpperCase()} ${path} (doctor bearer)`);
    }
  });

  test("a patient cannot read or modify another patient's appointment or video session", async () => {
    const owner = await registerUser({ email: "owner@test.local" });
    const intruder = await registerUser({ email: "intruder@test.local" });
    const { doctor, token: doctorToken } = await createDoctor();
    const booked = await bookSlot(owner.token, doctor._id, "25_12_2026", "10:00 AM");
    assert.equal(booked.status, 200);

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });
    assert.ok(appointment);

    // Another patient cannot see it in their list, cancel it or get a video token.
    const list = await api().get("/api/user/appointments").set(asUser(intruder.token));
    assert.equal(list.status, 200);
    assert.equal(list.body.appointments.length, 0);

    const cancel = await api()
      .post("/api/user/cancel-appointment")
      .set(asUser(intruder.token))
      .send({ appointmentId: String(appointment._id) });
    assert.equal(cancel.status, 403);
    assert.equal(cancel.body.success, false);

    const video = await api()
      .post("/api/video/token/user")
      .set(asUser(intruder.token))
      .send({ appointmentId: String(appointment._id) });
    assert.equal(video.status, 403);
    assert.equal(video.body.success, false);

    const doctorVideo = await api()
      .post("/api/video/token/doctor")
      .set(asDoctor(doctorToken))
      .send({ appointmentId: String(appointment._id) });
    assert.equal(doctorVideo.status, 200);

    // The owner can still cancel their own appointment (state was not altered by above).
    const ownCancel = await api()
      .post("/api/user/cancel-appointment")
      .set(asUser(owner.token))
      .send({ appointmentId: String(appointment._id) });
    assert.equal(ownCancel.status, 200);
  });

  test("anonymous and wrong-role callers cannot generate video tokens or read call history", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const { doctor } = await createDoctor();
    await bookSlot(owner.token, doctor._id, "25_12_2026", "11:00 AM");
    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    // No credentials at all.
    assert.equal((await api().post("/api/video/token/user").send({ appointmentId: String(appointment._id) })).status, 401);
    assert.equal((await api().post("/api/video/token/doctor").send({ appointmentId: String(appointment._id) })).status, 401);
    assert.equal((await api().get(`/api/video/history/${appointment._id}`)).status, 401);

    // Another patient cannot read the call history.
    assert.equal(
      (await api().get(`/api/video/history/${appointment._id}`).set(asUser(intruder.token))).status,
      403
    );

    // The owner can read it, and no server secret is exposed anywhere.
    const history = await api().get(`/api/video/history/${appointment._id}`).set(asUser(owner.token));
    assert.equal(history.status, 200);
    assert.equal(JSON.stringify(history.body).includes(TEST_ENV.ZEGO_SERVER_SECRET), false);
  });
});

describe("health readiness probe", () => {
  test("returns 200 JSON when MongoDB is reachable", async () => {
    const response = await api().get("/api/health");
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.status, "ok");
    assert.equal(response.body.checks.database.status, "up");
    assert.equal(typeof response.body.uptime, "number");
    assert.equal(JSON.stringify(response.body).includes(TEST_ENV.ZEGO_SERVER_SECRET), false);
    assert.equal(JSON.stringify(response.body).includes(TEST_ENV.JWT_SECRET), false);
  });
});
