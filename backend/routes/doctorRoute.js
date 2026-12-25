import express from "express";
import {
  appointmentCancel,
  appointmentComplete,
  appointmentsDoctor,
  doctorDashboard,
  doctorList,
  doctorProfile,
  doctorSlots,
  loginDoctor,
  updateDoctorProfile,
  uploadDoctorImage,
} from "../controllers/doctorController.js";
import authDoctor from "../middlewares/authDoctor.js";
import upload from "../middlewares/multer.js";

const doctorRouter = express.Router();

doctorRouter.get("/list", doctorList);
doctorRouter.post("/login", loginDoctor);
doctorRouter.get("/:id/slots", doctorSlots);
doctorRouter.get("/appointments", authDoctor, appointmentsDoctor);
doctorRouter.post("/complete-appointment", authDoctor, appointmentComplete);
doctorRouter.post("/cancel-appointment", authDoctor, appointmentCancel);
doctorRouter.get("/dashboard", authDoctor, doctorDashboard);
doctorRouter.get("/profile", authDoctor, doctorProfile);
// JSON body from the dashboard; upload.none() also lets multipart clients through.
doctorRouter.post("/update-profile", authDoctor, upload.none(), updateDoctorProfile);
doctorRouter.post("/upload-image", authDoctor, upload.single("image"), uploadDoctorImage);

export default doctorRouter;
