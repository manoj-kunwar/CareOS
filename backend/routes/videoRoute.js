import express from "express";
import {
  getUserVideoToken,
  getDoctorVideoToken,
  logCallHistory,
  getCallHistory,
} from "../controllers/videoController.js";
import authUser from "../middlewares/authUser.js";
import authDoctor from "../middlewares/authDoctor.js";
import { authAny } from "../middlewares/auth.js";

const videoRouter = express.Router();

// Short-lived room credentials, issued only to the patient or doctor on the appointment.
videoRouter.post("/token/user", authUser, getUserVideoToken);
videoRouter.post("/token/doctor", authDoctor, getDoctorVideoToken);

// Either participant (or an admin) can log and read call history.
videoRouter.post("/log", authAny, logCallHistory);
videoRouter.get("/history/:appointmentId", authAny, getCallHistory);

export default videoRouter;
