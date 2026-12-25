import express from "express";
import authUser from "../middlewares/authUser.js";
import authAdmin from "../middlewares/authAdmin.js";
import {
  addReview,
  getReviews,
  editReview,
  deleteReview,
  adminGetAllReviews,
  adminToggleReview,
  adminDeleteReview,
} from "../controllers/reviewController.js";

const reviewsRouter = express.Router();

// Admin routes must be declared before "/:doctorId" style routes.
reviewsRouter.get("/admin/all", authAdmin, adminGetAllReviews);
reviewsRouter.post("/admin/toggle", authAdmin, adminToggleReview);
reviewsRouter.delete("/admin/:id", authAdmin, adminDeleteReview);

reviewsRouter.post("/add", authUser, addReview);
reviewsRouter.get("/:doctorId", getReviews);
reviewsRouter.put("/:id", authUser, editReview);
reviewsRouter.delete("/:id", authUser, deleteReview);

export default reviewsRouter;
