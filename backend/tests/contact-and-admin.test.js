import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import {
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

const aAuth = (token) => ({ atoken: token });

describe("contact messages", () => {
  const validMessage = {
    name: "Visitor",
    email: "visitor@example.com",
    subject: "Appointment Issue",
    message: "I need help moving my appointment.",
  };

  test("guest messages are accepted but not attached to any account", async () => {
    const response = await api().post("/api/contact/send").send(validMessage);
    assert.equal(response.body.success, true);

    const { default: Message } = await import("../models/Message.js");
    const stored = await Message.findOne({ email: "visitor@example.com" });
    assert.equal(stored.senderType, "guest");
    assert.equal(stored.userId, null);
  });

  test("signed-in patients have their messages threaded to their account", async () => {
    const user = await registerUser();
    const response = await api()
      .post("/api/contact/send")
      .set("token", user.token)
      .send({ ...validMessage, email: user.email, senderType: "admin" });
    assert.equal(response.body.success, true);

    const { default: Message } = await import("../models/Message.js");
    const stored = await Message.findById(response.body.id);
    assert.equal(stored.senderType, "user", "senderType is derived from the session, not the body");
    assert.ok(stored.userId);

    const own = await api().get(`/api/contact/user/${stored.userId}`).set("token", user.token);
    assert.equal(own.body.messages.length, 1);
    assert.equal(own.body.messages[0].subject, "Appointment Issue");

    const otherUser = await registerUser();
    const forbidden = await api().get(`/api/contact/user/${stored.userId}`).set("token", otherUser.token);
    assert.equal(forbidden.status, 403);
  });

  test("validates required fields and email format", async () => {
    assert.equal((await api().post("/api/contact/send").send({ ...validMessage, name: "" })).status, 400);
    assert.equal((await api().post("/api/contact/send").send({ ...validMessage, subject: " " })).status, 400);
    assert.equal((await api().post("/api/contact/send").send({ ...validMessage, message: "" })).status, 400);
    assert.equal((await api().post("/api/contact/send").send({ ...validMessage, email: "nope" })).status, 400);
  });

  test("the message inbox is private to admins", async () => {
    await api().post("/api/contact/send").send(validMessage);
    const user = await registerUser();

    assert.equal((await api().get("/api/contact/list")).status, 401);
    assert.equal((await api().get("/api/contact/list").set("token", user.token)).status, 401);

    const adminToken = await loginAdmin();
    const response = await api().get("/api/contact/list").set(aAuth(adminToken));
    assert.equal(response.body.success, true);
    assert.equal(response.body.messages.length, 1);
  });

  test("only the author or an admin can edit or delete a message", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const sent = await api()
      .post("/api/contact/send")
      .set("token", owner.token)
      .send({ ...validMessage, email: owner.email });
    const id = sent.body.id;

    const anonymousDelete = await api().delete(`/api/contact/delete/${id}`);
    assert.equal(anonymousDelete.status, 401);

    const foreignDelete = await api().delete(`/api/contact/delete/${id}`).set("token", intruder.token);
    assert.equal(foreignDelete.status, 403);

    const foreignUpdate = await api()
      .put(`/api/contact/update/${id}`)
      .set("token", intruder.token)
      .send({ subject: "Hijacked", message: "Changed" });
    assert.equal(foreignUpdate.status, 403);

    const ownUpdate = await api()
      .put(`/api/contact/update/${id}`)
      .set("token", owner.token)
      .send({ subject: "Updated subject", message: "Updated body" });
    assert.equal(ownUpdate.body.success, true);
    assert.equal(ownUpdate.body.data.subject, "Updated subject");

    const emptyUpdate = await api()
      .put(`/api/contact/update/${id}`)
      .set("token", owner.token)
      .send({ subject: "", message: "" });
    assert.equal(emptyUpdate.status, 400);

    const adminToken = await loginAdmin();
    const adminDelete = await api().delete(`/api/contact/delete/${id}`).set(aAuth(adminToken));
    assert.equal(adminDelete.body.success, true);

    const { default: Message } = await import("../models/Message.js");
    assert.equal(await Message.findById(id), null);
  });
});

describe("admin adds doctors", () => {
  const validDoctor = {
    name: "Dr. New Hire",
    email: "new.doctor@example.com",
    password: "DoctorPass123",
    speciality: "Dermatologist",
    degree: "MBBS, MD",
    experience: "4 Years",
    about: "Skin specialist",
    fees: "450",
    address: JSON.stringify({ line1: "Clinic Road", line2: "Pune" }),
  };

  const attachDoctor = (request, fields = validDoctor) => {
    let builder = request;
    Object.entries(fields).forEach(([key, value]) => {
      builder = builder.field(key, value);
    });
    return builder.attach("image", Buffer.from("fake-png-bytes"), {
      filename: "doctor.png",
      contentType: "image/png",
    });
  };

  test("creates a doctor with a valid admin session and returns the standard success shape", async () => {
    const adminToken = await loginAdmin();
    const originalUpload = cloudinary.uploader.upload;
    cloudinary.uploader.upload = async () => ({
      secure_url: "https://res.cloudinary.com/demo/image/upload/doctors/new-hire.jpg",
    });
    try {
      const response = await attachDoctor(
        api().post("/api/admin/add-doctor").set("atoken", adminToken)
      );
      assert.equal(response.status, 200);
      assert.equal(response.body.success, true, "response uses `success`, not the old `succcess` typo");
      assert.equal(response.body.message, "Doctor added");

      const { default: doctorModel } = await import("../models/doctorModel.js");
      const stored = await doctorModel.findOne({ email: "new.doctor@example.com" });
      assert.ok(stored);
      assert.equal(stored.fees, 450);
      assert.equal(stored.available, true);
      assert.notEqual(stored.password, "DoctorPass123", "password must be hashed");

      const duplicate = await attachDoctor(
        api().post("/api/admin/add-doctor").set("atoken", adminToken)
      );
      assert.equal(duplicate.status, 409);
      assert.equal(duplicate.body.success, false);
    } finally {
      cloudinary.uploader.upload = originalUpload;
      fs.rmSync(path.join(process.cwd(), "uploads"), { recursive: true, force: true });
    }
  });

  test("rejects invalid payloads and non-admin callers before uploading anything", async () => {
    const adminToken = await loginAdmin();
    const user = await registerUser();

    const noToken = await attachDoctor(api().post("/api/admin/add-doctor"));
    assert.equal(noToken.status, 401);

    const asPatient = await attachDoctor(api().post("/api/admin/add-doctor").set("atoken", user.token));
    assert.equal(asPatient.status, 403);

    const badEmail = await attachDoctor(
      api().post("/api/admin/add-doctor").set("atoken", adminToken),
      { ...validDoctor, email: "not-an-email" }
    );
    assert.equal(badEmail.status, 400);
    assert.match(badEmail.body.message, /valid email/i);

    const shortPassword = await attachDoctor(
      api().post("/api/admin/add-doctor").set("atoken", adminToken),
      { ...validDoctor, password: "short" }
    );
    assert.equal(shortPassword.status, 400);
    assert.match(shortPassword.body.message, /at least 8/i);

    const missing = await api()
      .post("/api/admin/add-doctor")
      .set("atoken", adminToken)
      .field("name", "Only a name");
    assert.equal(missing.status, 400);
  });

  test("wrong upload field names and disallowed file types return 400, not 500", async () => {
    const adminToken = await loginAdmin();

    const wrongField = await api()
      .post("/api/admin/add-doctor")
      .set("atoken", adminToken)
      .attach("photo", Buffer.from("fake-png-bytes"), { filename: "doctor.png", contentType: "image/png" });
    assert.equal(wrongField.status, 400);
    assert.equal(wrongField.body.success, false);

    const svg = await api()
      .post("/api/admin/add-doctor")
      .set("atoken", adminToken)
      .attach("image", Buffer.from("<svg/>"), { filename: "doctor.svg", contentType: "image/svg+xml" });
    assert.equal(svg.status, 400);
    assert.match(svg.body.message, /only jpg/i);
  });

  test("admin can toggle a doctor's availability", async () => {
    const { doctor } = await createDoctor();
    const adminToken = await loginAdmin();

    const first = await api()
      .post("/api/admin/change-availability")
      .set(aAuth(adminToken))
      .send({ docId: doctor._id });
    assert.equal(first.body.success, true);

    const { default: doctorModel } = await import("../models/doctorModel.js");
    assert.equal((await doctorModel.findById(doctor._id)).available, false);

    const missing = await api()
      .post("/api/admin/change-availability")
      .set(aAuth(adminToken))
      .send({ docId: "64b000000000000000000000" });
    assert.equal(missing.status, 404);
  });
});

describe("doctor profile updates", () => {
  test("omitting available preserves availability and untrusted image URLs are ignored", async () => {
    const { doctor, token: doctorToken } = await createDoctor();
    const base = {
      name: "Dr. Test Doctor",
      about: "Updated about text",
      degree: "MBBS, MD",
      speciality: "Cardiologist",
      experience: "8 Years",
      licenceNo: "LIC-2026-01",
      fees: "650",
      address: JSON.stringify({ line1: "2 New Road", line2: "Mumbai" }),
    };

    const omitted = await api()
      .post("/api/doctor/update-profile")
      .set("dtoken", doctorToken)
      .send({ ...base, image: "https://evil.example.com/doctor.png" });
    assert.equal(omitted.status, 200);
    assert.equal(omitted.body.profileData.available, true, "omitting available must not disable the doctor");
    assert.equal(omitted.body.profileData.fees, 650);
    assert.equal(omitted.body.profileData.image, doctor.image, "foreign image URLs are ignored");

    const disabled = await api()
      .post("/api/doctor/update-profile")
      .set("dtoken", doctorToken)
      .send({ ...base, available: false });
    assert.equal(disabled.body.profileData.available, false);

    const cloudinaryUrl = "https://res.cloudinary.com/demo/image/upload/doctors/updated.png";
    const updated = await api()
      .post("/api/doctor/update-profile")
      .set("dtoken", doctorToken)
      .send({ ...base, image: cloudinaryUrl });
    assert.equal(updated.body.profileData.image, cloudinaryUrl);
    assert.equal(updated.body.profileData.available, false, "availability is preserved when still omitted");
  });
});

describe("optional-auth identification", () => {
  test("an invalid patient token does not hide a valid doctor session", async () => {
    const { doctor, token: doctorToken } = await createDoctor();
    const sent = await api()
      .post("/api/contact/send")
      .set("token", "not-a-valid-jwt")
      .set("dtoken", doctorToken)
      .send({
        name: "Dr. Test Doctor",
        email: doctor.email,
        subject: "Question about a visit",
        message: "Hello, could we reschedule?",
      });
    assert.equal(sent.status, 200);
    assert.equal(sent.body.success, true);

    const { default: Message } = await import("../models/Message.js");
    const stored = await Message.findById(sent.body.id);
    assert.equal(stored.senderType, "doctor");
    assert.equal(String(stored.doctorId), String(doctor._id));
  });
});
