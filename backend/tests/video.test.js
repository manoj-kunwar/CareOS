import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv } from "crypto";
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

const decrypt = (token) => {
  const raw = Buffer.from(token.slice(2), "base64");
  const ivLength = raw.readUInt16BE(8);
  const encryptedLength = raw.readUInt16BE(10);
  const iv = raw.subarray(12, 12 + ivLength).toString();
  const encrypted = raw.subarray(12 + ivLength, 12 + ivLength + encryptedLength);
  const decipher = createDecipheriv("aes-256-cbc", Buffer.from(TEST_ENV.ZEGO_SERVER_SECRET), Buffer.from(iv));
  return JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
};

const setupAppointment = async () => {
  const user = await registerUser();
  const { doctor, token: doctorToken, doctor: doctorDoc } = await createDoctor();
  await bookSlot(user.token, doctor._id);
  const { default: appointmentModel } = await import("../models/appointmentModel.js");
  const appointment = await appointmentModel.findOne({ docId: doctor._id });
  return { user, doctor: doctorDoc, doctorToken, appointment };
};

describe("video consultation tokens", () => {
  test("patient receives a signed room token and never the server secret", async () => {
    const { user, appointment } = await setupAppointment();
    const response = await api()
      .post("/api/video/token/user")
      .set("token", user.token)
      .send({ appointmentId: appointment._id });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.appId, Number(TEST_ENV.ZEGO_APP_ID));
    assert.equal(response.body.roomId, `appointment_${appointment._id}`);
    assert.match(response.body.userId, /^patient_[a-f0-9]{24}$/);
    assert.equal(response.body.userName, user.name);
    assert.equal(response.body.role, "patient");
    assert.ok(response.body.token.startsWith("04"));
    assert.equal(response.body.serverSecret, undefined, "server secret must never be sent to clients");
    assert.equal(JSON.stringify(response.body).includes(TEST_ENV.ZEGO_SERVER_SECRET), false);

    const decoded = decrypt(response.body.token);
    assert.equal(decoded.user_id, response.body.userId);
    assert.equal(decoded.app_id, Number(TEST_ENV.ZEGO_APP_ID));
    assert.equal(JSON.parse(decoded.payload).room_id, response.body.roomId);
    assert.deepEqual(JSON.parse(decoded.payload).privilege, { 1: 1, 2: 1 });
  });

  test("doctor receives a token for their own appointment", async () => {
    const { doctorToken, appointment } = await setupAppointment();
    const response = await api()
      .post("/api/video/token/doctor")
      .set("dtoken", doctorToken)
      .send({ appointmentId: appointment._id });

    assert.equal(response.body.success, true);
    assert.equal(response.body.role, "doctor");
    assert.match(response.body.userId, /^doctor_[a-f0-9]{24}$/);
    assert.equal(response.body.userName, "Dr. Test Doctor");
    assert.equal(response.body.serverSecret, undefined);
    assert.equal(decrypt(response.body.token).user_id, response.body.userId);
  });

  test("other patients and doctors cannot obtain tokens for an appointment", async () => {
    const { appointment } = await setupAppointment();
    const intruder = await registerUser();
    const { token: otherDoctorToken } = await createDoctor();

    const asPatient = await api()
      .post("/api/video/token/user")
      .set("token", intruder.token)
      .send({ appointmentId: appointment._id });
    assert.equal(asPatient.status, 403);

    const asDoctor = await api()
      .post("/api/video/token/doctor")
      .set("dtoken", otherDoctorToken)
      .send({ appointmentId: appointment._id });
    assert.equal(asDoctor.status, 403);
  });

  test("cancelled appointments and missing ids are rejected", async () => {
    const { user, appointment } = await setupAppointment();
    await api()
      .post("/api/user/cancel-appointment")
      .set("token", user.token)
      .send({ appointmentId: appointment._id });

    const cancelled = await api()
      .post("/api/video/token/user")
      .set("token", user.token)
      .send({ appointmentId: appointment._id });
    assert.equal(cancelled.status, 400);

    const missing = await api().post("/api/video/token/user").set("token", user.token).send({});
    assert.equal(missing.status, 400);
  });
});

describe("call history", () => {
  test("participants can log a call and read the history", async () => {
    const { user, doctorToken, appointment } = await setupAppointment();
    const startedAt = new Date(Date.now() - 300000).toISOString();
    const endedAt = new Date().toISOString();

    const log = await api()
      .post("/api/video/log")
      .set("dtoken", doctorToken)
      .send({ appointmentId: appointment._id, duration: 300, startedAt, endedAt, initiatedBy: "doctor" });
    assert.equal(log.body.success, true);

    const patientLog = await api()
      .post("/api/video/log")
      .set("token", user.token)
      .send({ appointmentId: appointment._id, duration: 120, startedAt, endedAt, initiatedBy: "patient" });
    assert.equal(patientLog.body.success, true);

    const history = await api().get(`/api/video/history/${appointment._id}`).set("token", user.token);
    assert.equal(history.body.success, true);
    assert.equal(history.body.callHistory.length, 2);
    assert.equal(history.body.callHistory[0].initiatedBy, "doctor");
    assert.equal(history.body.callHistory[0].duration, 300);

    const adminToken = await loginAdmin();
    const adminView = await api().get(`/api/video/history/${appointment._id}`).set("atoken", adminToken);
    assert.equal(adminView.status, 200);
  });

  test("rejects invalid or reversed timestamps and cancelled appointments", async () => {
    const { user, doctorToken, appointment } = await setupAppointment();
    const now = new Date();
    const earlier = new Date(now.getTime() - 60000).toISOString();

    const reversed = await api()
      .post("/api/video/log")
      .set("dtoken", doctorToken)
      .send({ appointmentId: appointment._id, duration: 10, startedAt: now.toISOString(), endedAt: earlier });
    assert.equal(reversed.status, 400);

    const invalid = await api()
      .post("/api/video/log")
      .set("dtoken", doctorToken)
      .send({ appointmentId: appointment._id, duration: 10, startedAt: "not-a-date", endedAt: now.toISOString() });
    assert.equal(invalid.status, 400);

    const missing = await api().post("/api/video/log").set("dtoken", doctorToken).send({ duration: 10 });
    assert.equal(missing.status, 400);

    await api()
      .post("/api/user/cancel-appointment")
      .set("token", user.token)
      .send({ appointmentId: appointment._id });
    const cancelled = await api()
      .post("/api/video/log")
      .set("dtoken", doctorToken)
      .send({ appointmentId: appointment._id, duration: 10 });
    assert.equal(cancelled.status, 400);
    assert.match(cancelled.body.message, /cancelled/i);
  });

  test("derives initiatedBy from the session and keeps only the latest 50 entries", async () => {
    const { user, doctorToken, appointment } = await setupAppointment();
    const now = new Date();
    const startedAt = new Date(now.getTime() - 1000).toISOString();
    const endedAt = now.toISOString();

    for (let i = 0; i < 55; i += 1) {
      const response = await api()
        .post("/api/video/log")
        .set("dtoken", doctorToken)
        .send({ appointmentId: appointment._id, duration: i, startedAt, endedAt, initiatedBy: "patient" });
      assert.equal(response.body.success, true);
    }

    // A patient request claiming "doctor" is recorded as "patient".
    const patientLog = await api()
      .post("/api/video/log")
      .set("token", user.token)
      .send({ appointmentId: appointment._id, duration: 5, startedAt, endedAt, initiatedBy: "doctor" });
    assert.equal(patientLog.body.success, true);

    const history = await api().get(`/api/video/history/${appointment._id}`).set("token", user.token);
    assert.equal(history.body.callHistory.length, 50);
    assert.equal(history.body.callHistory[0].initiatedBy, "doctor", "the doctor's requests are always doctor-initiated");
    assert.equal(history.body.callHistory.at(-1).initiatedBy, "patient");
    assert.equal(history.body.callHistory.at(-1).duration, 5);
  });

  test("outsiders and anonymous callers cannot read or write call history", async () => {
    const { appointment } = await setupAppointment();
    const intruder = await registerUser();

    const anonymous = await api()
      .post("/api/video/log")
      .send({ appointmentId: appointment._id, duration: 10, initiatedBy: "patient" });
    assert.equal(anonymous.status, 401);

    const foreignLog = await api()
      .post("/api/video/log")
      .set("token", intruder.token)
      .send({ appointmentId: appointment._id, duration: 10, initiatedBy: "patient" });
    assert.equal(foreignLog.status, 403);

    const foreignHistory = await api()
      .get(`/api/video/history/${appointment._id}`)
      .set("token", intruder.token);
    assert.equal(foreignHistory.status, 403);

    const anonymousHistory = await api().get(`/api/video/history/${appointment._id}`);
    assert.equal(anonymousHistory.status, 401);
  });
});
