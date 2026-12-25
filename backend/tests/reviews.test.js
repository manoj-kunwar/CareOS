import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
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

const auth = (token) => ({ token });
const aAuth = (token) => ({ atoken: token });

const addReview = (token, doctorId, body = {}) =>
  api().post("/api/reviews/add").set(auth(token)).send({
    doctorId,
    rating: 5,
    comment: "Very thorough and kind.",
    patientName: "Asha",
    ...body,
  });

describe("patient reviews", () => {
  test("adds a review and recalculates the doctor's average rating", async () => {
    const user = await registerUser();
    const secondUser = await registerUser();
    const { doctor } = await createDoctor();

    const first = await addReview(user.token, doctor._id, { rating: 5 });
    assert.equal(first.status, 200);
    assert.equal(first.body.success, true);
    assert.equal(first.body.review.rating, 5);

    await addReview(secondUser.token, doctor._id, { rating: 2, comment: "Long wait time." });

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const updated = await doctorModel.findById(doctor._id);
    assert.equal(updated.averageRating, 3.5);
    assert.equal(updated.totalReviews, 2);

    const list = await api().get(`/api/reviews/${doctor._id}`);
    assert.equal(list.body.reviews.length, 2);
    const exposed = await api().get("/api/doctor/list");
    assert.equal(exposed.body.doctors[0].averageRating, 3.5);
    assert.equal(exposed.body.doctors[0].totalReviews, 2);
  });

  test("a patient cannot review the same doctor twice", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    assert.equal((await addReview(user.token, doctor._id)).body.success, true);

    const duplicate = await addReview(user.token, doctor._id, { rating: 1 });
    assert.equal(duplicate.status, 409);
    assert.match(duplicate.body.message, /already reviewed/i);
  });

  test("publishes the signed-in patient's name even when the body supplies another", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();

    const created = await addReview(user.token, doctor._id, { patientName: "Someone Else" });
    assert.equal(created.status, 200);
    assert.equal(created.body.review.patientName, user.name);

    const publicList = await api().get(`/api/reviews/${doctor._id}`);
    assert.equal(publicList.body.reviews[0].patientName, user.name);
    assert.notEqual(publicList.body.reviews[0].patientName, "Someone Else");
  });

  test("simultaneous submissions create exactly one review per patient and doctor", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();

    const results = await Promise.all([
      addReview(user.token, doctor._id, { rating: 5 }),
      addReview(user.token, doctor._id, { rating: 3, comment: "Second attempt" }),
    ]);
    assert.equal(results.filter((response) => response.status === 200).length, 1);
    const conflicts = results.filter((response) => response.status === 409);
    assert.equal(conflicts.length, 1);
    assert.match(conflicts[0].body.message, /already reviewed/i);

    const publicList = await api().get(`/api/reviews/${doctor._id}`);
    assert.equal(publicList.body.reviews.length, 1);

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const updated = await doctorModel.findById(doctor._id);
    assert.equal(updated.totalReviews, 1);
  });

  test("validates rating, comment, doctor id and requires a session", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();

    assert.equal((await addReview(user.token, doctor._id, { rating: 0 })).status, 400);
    assert.equal((await addReview(user.token, doctor._id, { rating: 6 })).status, 400);
    assert.equal((await addReview(user.token, doctor._id, { rating: 3.5 })).status, 400);
    assert.equal((await addReview(user.token, doctor._id, { comment: "   " })).status, 400);
    assert.equal((await addReview(user.token, doctor._id, { comment: "x".repeat(1001) })).status, 400);
    assert.equal((await addReview(user.token, "not-an-id")).status, 400);
    assert.equal((await addReview(user.token, "64b000000000000000000000")).status, 404);

    const anonymous = await api().post("/api/reviews/add").send({
      doctorId: doctor._id, rating: 5, comment: "No token",
    });
    assert.equal(anonymous.status, 401);
  });

  test("owners can edit and delete; other patients cannot", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const { doctor } = await createDoctor();
    const created = await addReview(owner.token, doctor._id, { rating: 1, comment: "Initially unhappy" });
    const reviewId = created.body.review._id;

    const forbiddenEdit = await api()
      .put(`/api/reviews/${reviewId}`)
      .set(auth(intruder.token))
      .send({ rating: 5, comment: "Hijacked" });
    assert.equal(forbiddenEdit.status, 403);

    const edit = await api()
      .put(`/api/reviews/${reviewId}`)
      .set(auth(owner.token))
      .send({ rating: 4, comment: "Much better after follow-up" });
    assert.equal(edit.body.success, true);
    assert.equal(edit.body.review.rating, 4);
    assert.equal(edit.body.review.comment, "Much better after follow-up");

    const invalidEdit = await api()
      .put(`/api/reviews/${reviewId}`)
      .set(auth(owner.token))
      .send({ rating: 9, comment: "" });
    assert.equal(invalidEdit.status, 400);

    const forbiddenDelete = await api().delete(`/api/reviews/${reviewId}`).set(auth(intruder.token));
    assert.equal(forbiddenDelete.status, 403);

    const deletion = await api().delete(`/api/reviews/${reviewId}`).set(auth(owner.token));
    assert.equal(deletion.body.success, true);

    const { default: doctorModel } = await import("../models/doctorModel.js");
    const updated = await doctorModel.findById(doctor._id);
    assert.equal(updated.totalReviews, 0);
    assert.equal(updated.averageRating, 0);
  });
});

describe("admin review moderation", () => {
  test("admins can list, hide, restore and delete reviews; ratings follow visibility", async () => {
    const user = await registerUser();
    const { doctor } = await createDoctor();
    const created = await addReview(user.token, doctor._id, { rating: 4 });
    const reviewId = created.body.review._id;

    const adminToken = await loginAdmin();
    const { default: doctorModel } = await import("../models/doctorModel.js");

    const list = await api().get("/api/reviews/admin/all").set(aAuth(adminToken));
    assert.equal(list.body.success, true);
    assert.equal(list.body.reviews.length, 1);
    assert.equal(list.body.reviews[0].doctorId.name, doctor.name, "doctor is populated for the table");

    const hide = await api()
      .post("/api/reviews/admin/toggle")
      .set(aAuth(adminToken))
      .send({ reviewId });
    assert.equal(hide.body.success, true);
    assert.equal(hide.body.review.isVisible, false);
    assert.equal((await doctorModel.findById(doctor._id)).averageRating, 0);
    assert.equal((await api().get(`/api/reviews/${doctor._id}`)).body.reviews.length, 0, "hidden reviews are not public");

    const restore = await api()
      .post("/api/reviews/admin/toggle")
      .set(aAuth(adminToken))
      .send({ reviewId });
    assert.equal(restore.body.review.isVisible, true);
    assert.equal((await doctorModel.findById(doctor._id)).averageRating, 4);

    const remove = await api().delete(`/api/reviews/admin/${reviewId}`).set(aAuth(adminToken));
    assert.equal(remove.body.success, true);
    assert.equal((await doctorModel.findById(doctor._id)).totalReviews, 0);
  });

  test("moderation endpoints reject non-admins", async () => {
    const user = await registerUser();
    assert.equal((await api().get("/api/reviews/admin/all")).status, 401);
    assert.equal((await api().get("/api/reviews/admin/all").set(aAuth(user.token))).status, 403);
    assert.equal(
      (await api().post("/api/reviews/admin/toggle").set(aAuth(user.token)).send({ reviewId: "x" })).status,
      403
    );
    assert.equal(
      (await api().put("/api/reviews/64b000000000000000000000").set("dtoken", user.token).send({})).status,
      401,
      "a patient token is never accepted by the patient review routes via the doctor header"
    );
  });
});
