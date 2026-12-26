import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import bcrypt from "bcrypt";

let mongo;
let app;

export const TEST_ENV = {
  JWT_SECRET: "careos-test-secret-do-not-use-in-production",
  ADMIN_EMAIL: "admin@careos.test",
  ADMIN_PASSWORD: "AdminPass123!",
  ZEGO_APP_ID: "123456789",
  ZEGO_SERVER_SECRET: "0123456789abcdef0123456789abcdef", // exactly 32 chars
};

const RATE_LIMIT_SCOPES = ["GLOBAL", "REGISTER", "PATIENT_LOGIN", "DOCTOR_LOGIN", "ADMIN_LOGIN", "CONTACT", "REVIEW"];

/**
 * Rate limits stay effectively disabled for functional suites so they do not
 * trip when exercising many requests. A test file can set its own low
 * RATE_LIMIT_* values before calling setup() — existing values are preserved.
 */
const applyTestRateLimitDefaults = () => {
  for (const scope of RATE_LIMIT_SCOPES) {
    for (const suffix of ["MAX", "WINDOW_MS"]) {
      const name = `RATE_LIMIT_${scope}_${suffix}`;
      if (process.env[name] === undefined) process.env[name] = "1000000";
    }
  }
};

/** Boot an isolated in-memory database and load the Express app. */
export const setup = async () => {
  Object.assign(process.env, TEST_ENV, { NODE_ENV: "test" });
  applyTestRateLimitDefaults();
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = (await import("../app.js")).default;
  return app;
};

export const teardown = async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect();
  await mongo?.stop();
};

export const resetDatabase = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

export const api = () => request(app);

let counter = 0;
const unique = () => `${Date.now()}_${++counter}`;

export const registerUser = async (overrides = {}) => {
  const id = unique();
  const payload = {
    name: "Test Patient",
    email: `patient_${id}@test.local`,
    password: "Password123",
    ...overrides,
  };
  const response = await api().post("/api/user/register").send(payload);
  return { ...payload, token: response.body.token, response };
};

export const createDoctor = async (overrides = {}) => {
  const { default: doctorModel } = await import("../models/doctorModel.js");
  const id = unique();
  const doctor = await doctorModel.create({
    name: "Dr. Test Doctor",
    email: `doctor_${id}@test.local`,
    password: await bcrypt.hash("DoctorPass123", 10),
    image: "https://res.cloudinary.com/demo/image/upload/doctor.jpg",
    speciality: "Cardiologist",
    degree: "MBBS, MD",
    experience: "5 Years",
    about: "Test doctor",
    available: true,
    fees: 500,
    address: { line1: "1 Test Street", line2: "Testville" },
    date: Date.now(),
    slots_booked: {},
    ...overrides,
  });
  const response = await api()
    .post("/api/doctor/login")
    .send({ email: doctor.email, password: "DoctorPass123" });
  return { doctor, token: response.body.token };
};

export const seedBootstrapAdmin = async () => {
  const { ensureBootstrapAdmin } = await import("../utils/adminBootstrap.js");
  return ensureBootstrapAdmin(process.env);
};

export const loginAdmin = async () => {
  // Admin login is database-backed; tests lazily seed the configured bootstrap admin.
  await seedBootstrapAdmin();
  const response = await api()
    .post("/api/admin/login")
    .send({ email: TEST_ENV.ADMIN_EMAIL, password: TEST_ENV.ADMIN_PASSWORD });
  return response.body.token;
};

export const bookSlot = async (userToken, docId, slotDate = "25_12_2026", slotTime = "10:00 AM") => {
  const response = await api()
    .post("/api/user/book-appointment")
    .set("token", userToken)
    .send({ docId, slotDate, slotTime });
  return response;
};
