import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import {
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

const auth = (token) => ({ token });
const dAuth = (token) => ({ dtoken: token });
const aAuth = (token) => ({ atoken: token });

describe("booking appointments", () => {
  test("books a slot, stores the appointment and marks the slot as taken", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();

    const response = await bookSlot(user.token, doctor._id);
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.message, "Appointment booked");

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const updatedDoctor = await doctorModel.findById(doctor._id);
    assert.deepEqual(updatedDoctor.slots_booked["25_12_2026"], ["10:00 AM"]);

    const list = await api().get("/api/user/appointments").set(auth(user.token));
    assert.equal(list.body.appointments.length, 1);
    assert.equal(list.body.appointments[0].amount, 500);
    assert.equal(list.body.appointments[0].slotTime, "10:00 AM");
  });

  test("prevents double-booking the same slot, including concurrent requests", async () => {
    const user = await registerUser();
    const otherUser = await registerUser();
    const { doctor } = await createDoctor();

    assert.equal((await bookSlot(user.token, doctor._id)).body.success, true);
    const duplicate = await bookSlot(otherUser.token, doctor._id);
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.success, false);

    const results = await Promise.all([
      bookSlot(user.token, doctor._id, "26_12_2026", "11:00 AM"),
      bookSlot(otherUser.token, doctor._id, "26_12_2026", "11:00 AM"),
    ]);
    const successes = results.filter((response) => response.body.success);
    assert.equal(successes.length, 1, "exactly one concurrent booking wins");
  });

  test("rejects unavailable doctors, unknown doctors and malformed slots", async () => {
    const user = await registerUser();
    const { doctor: unavailable } = await createDoctor({ available: false });
    const { doctor } = await createDoctor();

    const busy = await bookSlot(user.token, unavailable._id);
    assert.equal(busy.status, 400);
    assert.match(busy.body.message, /not accepting appointments/i);

    const unknown = await bookSlot(user.token, "64b000000000000000000000");
    assert.equal(unknown.status, 404);

    const badDate = await bookSlot(user.token, doctor._id, "2026-12-25", "10:00 AM");
    assert.equal(badDate.status, 400);
    const badTime = await bookSlot(user.token, doctor._id, "25_12_2026", "10am");
    assert.equal(badTime.status, 400);
    const badId = await bookSlot(user.token, "not-an-id");
    assert.equal(badId.status, 400);
  });

  test("requires authentication", async () => {
    const { doctor } = await createDoctor();
    const response = await api()
      .post("/api/user/book-appointment")
      .send({ docId: doctor._id, slotDate: "25_12_2026", slotTime: "10:00 AM" });
    assert.equal(response.status, 401);
  });

  test("stores canonical slot times and treats legacy spellings as the same slot", async () => {
    const user = await registerUser();
    const otherUser = await registerUser();
    const { doctor } = await createDoctor();
    const { default: doctorModel } = await import("../models/doctorModel.js");

    const variant = await bookSlot(user.token, doctor._id, "25_12_2026", "10:00 am");
    assert.equal(variant.status, 200);
    assert.deepEqual(
      (await doctorModel.findById(doctor._id)).slots_booked["25_12_2026"],
      ["10:00 AM"],
      "the stored time is canonical"
    );
    const list = await api().get("/api/user/appointments").set(auth(user.token));
    assert.equal(list.body.appointments[0].slotTime, "10:00 AM");

    const sameTime = await bookSlot(otherUser.token, doctor._id, "25_12_2026", "10:00 AM");
    assert.equal(sameTime.status, 409);

    // A booking stored by an older client as "07:30 PM" still blocks "7:30 PM".
    await doctorModel.findByIdAndUpdate(doctor._id, {
      $push: { "slots_booked.25_12_2026": "07:30 PM" },
    });
    const legacyConflict = await bookSlot(otherUser.token, doctor._id, "25_12_2026", "7:30 PM");
    assert.equal(legacyConflict.status, 409);
  });

  test("rejects impossible calendar dates and invalid clock times", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    const invalid = [
      ["31_02_2026", "10:00 AM"],
      ["99_99_2026", "10:00 AM"],
      ["25_13_2026", "10:00 AM"],
      ["25_12_2026", "13:00 PM"],
      ["25_12_2026", "0:30 AM"],
      ["25_12_2026", "10:60 AM"],
      ["25_12_2026", "14:00"],
    ];
    for (const [slotDate, slotTime] of invalid) {
      const response = await bookSlot(user.token, doctor._id, slotDate, slotTime);
      assert.equal(response.status, 400, `${slotDate} ${slotTime} must be rejected`);
    }
  });

  test("releases the slot when the patient account no longer exists", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    const { default: userModel } = await import("../models/userModel.js");
    const { default: doctorModel } = await import("../models/doctorModel.js");

    await userModel.deleteOne({ email: user.email });
    const response = await bookSlot(user.token, doctor._id);
    assert.equal(response.status, 404);
    const stored = await doctorModel.findById(doctor._id);
    assert.deepEqual(stored.slots_booked, {}, "no slot may remain reserved after the failed booking");
  });

  test("annotates appointments with whether the patient has reviewed the doctor", async () => {
    const user = await registerUser();
    const { doctor, token: doctorToken } = await createDoctor();
    await bookSlot(user.token, doctor._id);
    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });
    await api()
      .post("/api/doctor/complete-appointment")
      .set(dAuth(doctorToken))
      .send({ appointmentId: appointment._id });

    const before = await api().get("/api/user/appointments").set(auth(user.token));
    assert.equal(before.body.appointments[0].isCompleted, true);
    assert.equal(before.body.appointments[0].reviewed, false);

    const review = await api()
      .post("/api/reviews/add")
      .set(auth(user.token))
      .send({ doctorId: doctor._id, rating: 5, comment: "Excellent care" });
    assert.equal(review.status, 200);

    const after = await api().get("/api/user/appointments").set(auth(user.token));
    assert.equal(after.body.appointments[0].reviewed, true);
  });
});

describe("cancelling appointments", () => {
  test("patient can cancel once; the slot is released and the doctor can be booked again", async () => {
    const user = await registerUser();
    const { doctor, token: doctorToken } = await createDoctor();
    await bookSlot(user.token, doctor._id);

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const cancelled = await api()
      .post("/api/user/cancel-appointment")
      .set(auth(user.token))
      .send({ appointmentId: appointment._id });
    assert.equal(cancelled.body.success, true);

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const afterCancel = await doctorModel.findById(doctor._id);
    assert.equal(afterCancel.slots_booked["25_12_2026"], undefined, "empty day is removed");

    const again = await api()
      .post("/api/user/cancel-appointment")
      .set(auth(user.token))
      .send({ appointmentId: appointment._id });
    assert.equal(again.status, 400);
    assert.match(again.body.message, /already cancelled/i);

    // The freed slot can be booked by someone else.
    const otherUser = await registerUser();
    assert.equal((await bookSlot(otherUser.token, doctor._id)).body.success, true);

    // A doctor's dashboard should not count the cancelled booking as revenue.
    const dashboard = await api().get("/api/doctor/dashboard").set(dAuth(doctorToken));
    assert.equal(dashboard.body.dashData.earnings, 0);
    assert.equal(dashboard.body.dashData.appointments, 2);
  });

  test("another patient cannot cancel someone else's appointment", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const { doctor } = await createDoctor();
    await bookSlot(owner.token, doctor._id);

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const response = await api()
      .post("/api/user/cancel-appointment")
      .set(auth(intruder.token))
      .send({ appointmentId: appointment._id });
    assert.equal(response.status, 403);
    assert.equal((await appointmentModel.findById(appointment._id)).cancelled, false);
  });

  test("cancelling releases legacy-formatted stored times without touching other slots", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    await bookSlot(user.token, doctor._id, "25_12_2026", "7:30 PM");
    const { default: doctorModel } = await import("../models/doctorModel.js");
    // Simulate a legacy zero-padded entry alongside another patient's booking.
    await doctorModel.findByIdAndUpdate(doctor._id, {
      $set: { "slots_booked.25_12_2026": ["07:30 PM", "9:00 AM"] },
    });
    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const cancelled = await api()
      .post("/api/user/cancel-appointment")
      .set(auth(user.token))
      .send({ appointmentId: appointment._id });
    assert.equal(cancelled.body.success, true);

    const stored = await doctorModel.findById(doctor._id);
    assert.deepEqual(stored.slots_booked["25_12_2026"], ["9:00 AM"]);
  });

  test("cancelling never drops a slot booked concurrently for another time", async () => {
    const user = await registerUser();
    const otherUser = await registerUser();
    const { doctor } = await createDoctor();
    await bookSlot(user.token, doctor._id, "25_12_2026", "10:00 AM");
    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const [, booking] = await Promise.all([
      api()
        .post("/api/user/cancel-appointment")
        .set(auth(user.token))
        .send({ appointmentId: appointment._id }),
      bookSlot(otherUser.token, doctor._id, "25_12_2026", "10:30 AM"),
    ]);
    assert.equal(booking.body.success, true);

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const stored = await doctorModel.findById(doctor._id);
    assert.deepEqual(stored.slots_booked["25_12_2026"], ["10:30 AM"]);
  });

  test("completed appointments cannot be cancelled by the patient", async () => {
    const user = await registerUser();
    const { doctor, token: doctorToken } = await createDoctor();
    await bookSlot(user.token, doctor._id);

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const complete = await api()
      .post("/api/doctor/complete-appointment")
      .set(dAuth(doctorToken))
      .send({ appointmentId: appointment._id });
    assert.equal(complete.body.success, true);

    const cancel = await api()
      .post("/api/user/cancel-appointment")
      .set(auth(user.token))
      .send({ appointmentId: appointment._id });
    assert.equal(cancel.status, 400);
    assert.match(cancel.body.message, /completed/i);
  });
});

describe("doctor appointment management", () => {
  test("a doctor can complete or cancel only their own appointments", async () => {
    const user = await registerUser();
    const { doctor, token: ownerToken } = await createDoctor();
    const { token: otherDoctorToken } = await createDoctor();
    await bookSlot(user.token, doctor._id);

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const appointment = await appointmentModel.findOne({ docId: doctor._id });

    const foreignCancel = await api()
      .post("/api/doctor/cancel-appointment")
      .set(dAuth(otherDoctorToken))
      .send({ appointmentId: appointment._id });
    assert.equal(foreignCancel.status, 404);

    const cancel = await api()
      .post("/api/doctor/cancel-appointment")
      .set(dAuth(ownerToken))
      .send({ appointmentId: appointment._id });
    assert.equal(cancel.body.success, true);

    const stored = await appointmentModel.findById(appointment._id);
    assert.equal(stored.cancelled, true, "cancel must persist the `cancelled` flag, not `isCancelled`");

    const completeAfterCancel = await api()
      .post("/api/doctor/complete-appointment")
      .set(dAuth(ownerToken))
      .send({ appointmentId: appointment._id });
    assert.equal(completeAfterCancel.status, 400);
  });

  test("doctor dashboard reports earnings from completed visits only", async () => {
    const user = await registerUser();
    const secondUser = await registerUser();
    const { doctor, token } = await createDoctor();
    await bookSlot(user.token, doctor._id, "25_12_2026", "10:00 AM");
    await bookSlot(secondUser.token, doctor._id, "25_12_2026", "10:30 AM");
    await bookSlot(secondUser.token, doctor._id, "25_12_2026", "11:00 AM");

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const [first, second, third] = await appointmentModel.find({ docId: doctor._id }).sort({ slotTime: 1 });

    await api().post("/api/doctor/complete-appointment").set(dAuth(token)).send({ appointmentId: first._id });
    await api().post("/api/doctor/cancel-appointment").set(dAuth(token)).send({ appointmentId: second._id });

    const dashboard = await api().get("/api/doctor/dashboard").set(dAuth(token));
    const data = dashboard.body.dashData;
    assert.equal(data.earnings, 500);
    assert.equal(data.appointments, 3);
    assert.equal(data.completed, 1);
    assert.equal(data.upcoming, 1);
    assert.equal(data.patients, 2);
    assert.equal(data.latestAppointments.length, 3);
    assert.equal(data.monthly.length, 6);
    assert.ok(third);
  });

  test("admin can cancel and complete any appointment", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    await bookSlot(user.token, doctor._id, "25_12_2026", "10:00 AM");
    await bookSlot(user.token, doctor._id, "25_12_2026", "10:30 AM");

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const [first, second] = await appointmentModel.find({ docId: doctor._id }).sort({ slotTime: 1 });
    const adminToken = await loginAdmin();

    const complete = await api()
      .post("/api/admin/complete-appointment")
      .set(aAuth(adminToken))
      .send({ appointmentId: first._id });
    assert.equal(complete.status, 200);
    assert.equal(complete.body.success, true);

    const cancel = await api()
      .post("/api/admin/cancel-appointment")
      .set(aAuth(adminToken))
      .send({ appointmentId: second._id });
    assert.equal(cancel.body.success, true);

    const storedFirst = await appointmentModel.findById(first._id);
    const storedSecond = await appointmentModel.findById(second._id);
    assert.equal(storedFirst.isCompleted, true);
    assert.equal(storedSecond.cancelled, true);
  });
});

describe("admin dashboard", () => {
  test("returns totals, revenue and a six-month series", async () => {
    const user = await registerUser();
    const secondUser = await registerUser();
    const { doctor, token: doctorToken } = await createDoctor();
    await bookSlot(user.token, doctor._id, "25_12_2026", "10:00 AM");
    await bookSlot(secondUser.token, doctor._id, "25_12_2026", "10:30 AM");

    const { default: appointmentModel } = await import("../models/appointmentModel.js");
    const [first, second] = await appointmentModel.find({ docId: doctor._id }).sort({ slotTime: 1 });
    await api().post("/api/doctor/complete-appointment").set(dAuth(doctorToken)).send({ appointmentId: first._id });
    await api().post("/api/doctor/cancel-appointment").set(dAuth(doctorToken)).send({ appointmentId: second._id });

    const adminToken = await loginAdmin();
    const response = await api().get("/api/admin/dashboard").set(aAuth(adminToken));
    const data = response.body.dashData;

    assert.equal(data.doctors, 1);
    assert.equal(data.patients, 2);
    assert.equal(data.appointments, 2);
    assert.equal(data.completed, 1);
    assert.equal(data.cancelled, 1);
    assert.equal(data.upcoming, 0);
    assert.equal(data.revenue, 500);
    assert.equal(data.monthly.length, 6);
    assert.equal(data.latestAppointments.length, 2);
  });
});

describe("patient profile updates", () => {
  test("updates name, phone, address and demographics", async () => {
    const user = await registerUser();
    const response = await api()
      .post("/api/user/update-profile")
      .set(auth(user.token))
      .send({
        name: "Updated Name",
        phone: "+91 98765 43210",
        address: JSON.stringify({ line1: "12 MG Road", line2: "Delhi" }),
        dob: "1995-05-10",
        gender: "Female",
      });
    assert.equal(response.body.success, true);
    assert.equal(response.body.userData.name, "Updated Name");
    assert.equal(response.body.userData.address.line2, "Delhi");
    assert.equal(response.body.userData.password, undefined);
  });

  test("rejects missing fields, invalid phone numbers and malformed addresses", async () => {
    const user = await registerUser();
    const base = {
      name: "Name", phone: "+91 98765 43210", address: JSON.stringify({ line1: "a", line2: "b" }),
      dob: "1995-05-10", gender: "Female",
    };

    const missing = await api().post("/api/user/update-profile").set(auth(user.token)).send({ ...base, name: "" });
    assert.equal(missing.status, 400);

    const badPhone = await api().post("/api/user/update-profile").set(auth(user.token)).send({ ...base, phone: "abc" });
    assert.equal(badPhone.status, 400);
    assert.match(badPhone.body.message, /valid phone/i);

    const badAddress = await api().post("/api/user/update-profile").set(auth(user.token)).send({ ...base, address: "{broken" });
    assert.equal(badAddress.status, 400);
    assert.match(badAddress.body.message, /invalid address/i);
  });

  test("rejects impossible or future dates of birth and unknown genders", async () => {
    const user = await registerUser();
    const base = {
      name: "Name", phone: "+91 98765 43210", address: JSON.stringify({ line1: "a", line2: "b" }),
      dob: "1995-05-10", gender: "Female",
    };
    const invalid = [
      { dob: "10-05-1995" },
      { dob: "1995-02-31" },
      { dob: "2999-01-01" },
      { dob: "1850-01-01" },
      { gender: "Robot" },
      { name: "x".repeat(81) },
    ];
    for (const patch of invalid) {
      const response = await api().post("/api/user/update-profile").set(auth(user.token)).send({ ...base, ...patch });
      assert.equal(response.status, 400, JSON.stringify(patch));
      assert.equal(response.body.success, false);
    }
  });

  test("returns 404 when the patient account no longer exists", async () => {
    const user = await registerUser();
    const { default: userModel } = await import("../models/userModel.js");
    await userModel.deleteOne({ email: user.email });

    const response = await api().post("/api/user/update-profile").set(auth(user.token)).send({
      name: "Name", phone: "+91 98765 43210", address: JSON.stringify({ line1: "a", line2: "b" }),
      dob: "1995-05-10", gender: "Female",
    });
    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });
});
