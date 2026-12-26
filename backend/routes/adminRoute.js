import express from "express";
import {
  addDoctor,
  allDoctors,
  adminRegistrationStatus,
  registerAdmin,
  loginAdmin,
  listAdmins,
  createAdmin,
  appointmentsAdmin,
  appointmentCancel,
  appointmentCompleteAdmin,
  adminDashboard,
} from "../controllers/adminController.js";
import { changeAvailability } from "../controllers/doctorController.js";
import upload from "../middlewares/multer.js";
import authAdmin from "../middlewares/authAdmin.js";

const adminRouter = express.Router();

adminRouter.get("/registration-status", adminRegistrationStatus);
adminRouter.post("/register", registerAdmin);
adminRouter.post("/login", loginAdmin);
adminRouter.get("/admins", authAdmin, listAdmins);
adminRouter.post("/admins", authAdmin, createAdmin);
adminRouter.post("/add-doctor", authAdmin, upload.single("image"), addDoctor);
adminRouter.post("/all-doctors", authAdmin, allDoctors);
adminRouter.post("/change-availability", authAdmin, changeAvailability);
adminRouter.get("/appointments", authAdmin, appointmentsAdmin);
adminRouter.post("/cancel-appointment", authAdmin, appointmentCancel);
adminRouter.post("/complete-appointment", authAdmin, appointmentCompleteAdmin);
adminRouter.get("/dashboard", authAdmin, adminDashboard);

export default adminRouter;
