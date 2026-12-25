import mongoose from "mongoose";
import reviewModel from "../models/reviewModel.js";
import doctorModel from "../models/doctorModel.js";
import { ok, fail, notFound, forbidden, errorMessage } from "../utils/http.js";

/** Recalculate a doctor's average rating from visible reviews. */
const syncDoctorRating = async (doctorId) => {
  const reviews = await reviewModel.find({ doctorId, isVisible: true }).select("rating");
  const total = reviews.length;
  const avg = total
    ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / total).toFixed(1))
    : 0;
  await doctorModel.findByIdAndUpdate(doctorId, { averageRating: avg, totalReviews: total });
};

const validateRating = (rating) => {
  const value = Number(rating);
  return Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
};

// ─── Patient: add review ───────────────────────────────────────────────────────
export const addReview = async (req, res) => {
  try {
    const { doctorId, rating, comment, patientName } = req.body;
    const patientId = req.userId;

    if (!doctorId || !rating || !String(comment || "").trim()) {
      return fail(res, "Rating and comment are required");
    }
    if (!mongoose.isValidObjectId(doctorId)) return fail(res, "Invalid doctor");
    if (!(await doctorModel.exists({ _id: doctorId }))) return notFound(res, "Doctor not found");

    const cleanRating = validateRating(rating);
    if (!cleanRating) return fail(res, "Rating must be a whole number from 1 to 5");

    const cleanComment = String(comment).trim();
    if (cleanComment.length > 1000) return fail(res, "Comment must be 1000 characters or fewer");

    const existing = await reviewModel.findOne({ doctorId, patientId });
    if (existing) return fail(res, "You have already reviewed this doctor. Edit your existing review instead.", 409);

    const review = await reviewModel.create({
      doctorId,
      patientId,
      patientName: String(patientName || "Patient").trim().slice(0, 80) || "Patient",
      rating: cleanRating,
      comment: cleanComment,
    });
    await syncDoctorRating(doctorId);
    return ok(res, { message: "Review added", review });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not add the review"));
  }
};

// ─── Public: visible reviews for a doctor ──────────────────────────────────────
export const getReviews = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!mongoose.isValidObjectId(doctorId)) return ok(res, { reviews: [] });
    const reviews = await reviewModel
      .find({ doctorId, isVisible: true })
      .sort({ createdAt: -1 });
    return ok(res, { reviews });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Patient: edit own review ──────────────────────────────────────────────────
export const editReview = async (req, res) => {
  try {
    const review = await reviewModel.findById(req.params.id);
    if (!review) return notFound(res, "Review not found");
    if (String(review.patientId) !== String(req.userId)) return forbidden(res);

    const cleanRating = validateRating(req.body.rating);
    const cleanComment = String(req.body.comment || "").trim();
    if (!cleanRating || !cleanComment) return fail(res, "Rating and comment are required");
    if (cleanComment.length > 1000) return fail(res, "Comment must be 1000 characters or fewer");

    review.rating = cleanRating;
    review.comment = cleanComment;
    await review.save();
    await syncDoctorRating(review.doctorId);
    return ok(res, { message: "Review updated", review });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Patient: delete own review ────────────────────────────────────────────────
export const deleteReview = async (req, res) => {
  try {
    const review = await reviewModel.findById(req.params.id);
    if (!review) return notFound(res, "Review not found");
    if (String(review.patientId) !== String(req.userId)) return forbidden(res);

    const doctorId = review.doctorId;
    await reviewModel.findByIdAndDelete(req.params.id);
    await syncDoctorRating(doctorId);
    return ok(res, { message: "Review deleted" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Admin: moderation ─────────────────────────────────────────────────────────
export const adminGetAllReviews = async (req, res) => {
  try {
    const reviews = await reviewModel
      .find({})
      .populate("doctorId", "name speciality image")
      .sort({ createdAt: -1 });
    return ok(res, { reviews });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

export const adminToggleReview = async (req, res) => {
  try {
    const review = await reviewModel.findById(req.body.reviewId);
    if (!review) return notFound(res, "Review not found");
    review.isVisible = !review.isVisible;
    await review.save();
    await syncDoctorRating(review.doctorId);
    return ok(res, { message: review.isVisible ? "Review restored" : "Review hidden", review });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

export const adminDeleteReview = async (req, res) => {
  try {
    const review = await reviewModel.findById(req.params.id);
    if (!review) return notFound(res, "Review not found");
    const doctorId = review.doctorId;
    await reviewModel.findByIdAndDelete(req.params.id);
    await syncDoctorRating(doctorId);
    return ok(res, { message: "Review deleted" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};
