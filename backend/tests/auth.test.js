import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
  TEST_ENV,
  api,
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

const authHeader = (token) => ({ token });

describe("patient registration and login", () => {
  test("registers a patient and returns a JWT with a user role", async () => {
    const response = await api().post("/api/user/register").send({
      name: "  Asha Rai  ",
      email: "ASHA@Example.com",
      password: "Password123",
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.token);

    const decoded = jwt.verify(response.body.token, TEST_ENV.JWT_SECRET);
    assert.equal(decoded.role, "user");
  });

  test("rejects missing fields, malformed email and short passwords", async () => {
    const cases = [
      [{ email: "a@b.com", password: "Password123" }, /name, email and password/i],
      [{ name: "A", password: "Password123" }, /name, email and password/i],
      [{ name: "A", email: "a@b.com" }, /name, email and password/i],
      [{ name: "A", email: "not-an-email", password: "Password123" }, /valid email/i],
      [{ name: "A", email: "a@b.com", password: "short" }, /at least 8/i],
    ];
    for (const [body, pattern] of cases) {
      const response = await api().post("/api/user/register").send(body);
      assert.equal(response.status, 400);
      assert.equal(response.body.success, false);
      assert.match(response.body.message, pattern);
    }
  });

  test("prevents duplicate accounts regardless of email casing", async () => {
    const first = await api().post("/api/user/register").send({
      name: "First", email: "dupe@example.com", password: "Password123",
    });
    assert.equal(first.body.success, true);

    const second = await api().post("/api/user/register").send({
      name: "Second", email: "DUPE@example.com", password: "Password123",
    });
    assert.equal(second.status, 409);
    assert.match(second.body.message, /already exists/i);
  });

  test("rejects passwords longer than bcrypt's 72-byte limit", async () => {
    const response = await api().post("/api/user/register").send({
      name: "Long Password", email: "long@example.com", password: "a".repeat(73),
    });
    assert.equal(response.status, 400);
    assert.match(response.body.message, /72/);

    const multibyte = await api().post("/api/user/register").send({
      name: "Multi Byte", email: "bytes@example.com", password: "é".repeat(37),
    });
    assert.equal(multibyte.status, 400, "37 two-byte characters exceed 72 bytes");
  });

  test("concurrent registrations for the same email produce one account and one 409", async () => {
    const payload = { name: "Racer", email: "race@example.com", password: "Password123" };
    const results = await Promise.all([
      api().post("/api/user/register").send(payload),
      api().post("/api/user/register").send(payload),
    ]);
    assert.equal(results.filter((response) => response.status === 200).length, 1);
    const conflicts = results.filter((response) => response.status === 409);
    assert.equal(conflicts.length, 1);
    assert.match(conflicts[0].body.message, /already exists/i);
  });

  test("logs in with valid credentials and rejects bad passwords", async () => {
    const user = await registerUser({ email: "login@example.com" });

    const good = await api().post("/api/user/login").send({ email: "login@example.com", password: user.password });
    assert.equal(good.body.success, true);
    assert.ok(good.body.token);

    const bad = await api().post("/api/user/login").send({ email: "login@example.com", password: "WrongPassword" });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.success, false);
    assert.equal(bad.body.message, "Invalid email or password");

    const unknown = await api().post("/api/user/login").send({ email: "ghost@example.com", password: "Password123" });
    assert.equal(unknown.status, 401);
  });

  test("never returns the password hash from the profile endpoint", async () => {
    const user = await registerUser();
    const response = await api().get("/api/user/get-profile").set(authHeader(user.token));
    assert.equal(response.body.success, true);
    assert.equal(response.body.userData.email, user.email);
    assert.equal(response.body.userData.password, undefined);
  });
});

describe("authorization guards", () => {
  test("rejects missing, malformed and expired patient tokens", async () => {
    const missing = await api().get("/api/user/get-profile");
    assert.equal(missing.status, 401);

    const malformed = await api().get("/api/user/get-profile").set("token", "not-a-jwt");
    assert.equal(malformed.status, 401);

    const expired = jwt.sign({ id: "64b000000000000000000000", role: "user" }, TEST_ENV.JWT_SECRET, { expiresIn: -10 });
    const expiredResponse = await api().get("/api/user/get-profile").set("token", expired);
    assert.equal(expiredResponse.status, 401);
  });

  test("does not accept a doctor token as a patient token or vice versa", async () => {
    const { token: doctorToken } = await createDoctor();
    const user = await registerUser();

    const doctorAsPatient = await api().get("/api/user/get-profile").set("token", doctorToken);
    assert.equal(doctorAsPatient.status, 401);

    const userAsDoctor = await api().get("/api/doctor/dashboard").set("dtoken", user.token);
    assert.equal(userAsDoctor.status, 401);
  });

  test("only an admin token can reach admin routes", async () => {
    const { token: doctorToken } = await createDoctor();
    const user = await registerUser();

    assert.equal((await api().get("/api/admin/dashboard")).status, 401);
    assert.equal((await api().get("/api/admin/dashboard").set("atoken", user.token)).status, 403);
    assert.equal((await api().get("/api/admin/dashboard").set("atoken", doctorToken)).status, 403);

    const adminToken = await loginAdmin();
    const ok = await api().get("/api/admin/dashboard").set("atoken", adminToken);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);
  });

  test("admin login rejects wrong credentials", async () => {
    const response = await api()
      .post("/api/admin/login")
      .send({ email: TEST_ENV.ADMIN_EMAIL, password: "wrong" });
    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });

  test("admin login trims and lower-cases the email but still requires the exact password", async () => {
    const response = await api()
      .post("/api/admin/login")
      .send({ email: `  ${TEST_ENV.ADMIN_EMAIL.toUpperCase()} `, password: TEST_ENV.ADMIN_PASSWORD });
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const wrongPassword = await api()
      .post("/api/admin/login")
      .send({ email: TEST_ENV.ADMIN_EMAIL, password: `${TEST_ENV.ADMIN_PASSWORD} ` });
    assert.equal(wrongPassword.status, 401);
  });

  test("doctor login is generic about which credential failed", async () => {
    const { doctor } = await createDoctor();
    const wrongPassword = await api().post("/api/doctor/login").send({ email: doctor.email, password: "nope" });
    const unknownEmail = await api().post("/api/doctor/login").send({ email: "nobody@test.local", password: "nope" });
    assert.equal(wrongPassword.body.message, unknownEmail.body.message);
  });
});

describe("public doctor listing", () => {
  test("hides password, email and booked slots from anonymous visitors", async () => {
    await createDoctor();
    const response = await api().get("/api/doctor/list");
    assert.equal(response.body.success, true);
    assert.equal(response.body.doctors.length, 1);
    const [doctor] = response.body.doctors;
    assert.equal(doctor.password, undefined);
    assert.equal(doctor.email, undefined);
    assert.equal(doctor.slots_booked, undefined);
    assert.equal(doctor.name, "Dr. Test Doctor");
  });
});

describe("unknown routes and malformed bodies", () => {
  test("return JSON 404 and 400 responses rather than HTML", async () => {
    const missing = await api().get("/api/does-not-exist");
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);

    const malformed = await api()
      .post("/api/user/login")
      .set("Content-Type", "application/json")
      .send("{not json");
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.message, "Invalid JSON body");
  });
});
