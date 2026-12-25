import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import { signToken } from "../middlewares/auth.js";
import { removeTempFile } from "../middlewares/multer.js";
import { ok, fail, notFound, errorMessage } from "../utils/http.js";
import {
  buildMonthlyStats,
  latestFirst,
  releaseSlot,
  summariseAppointments,
} from "../utils/slots.js";

// ─── Add doctor ────────────────────────────────────────────────────────────────
export const addDoctor = async (req, res) => {
  try {
    const { name, email, password, speciality, degree, experience, about, fees, address } =
      req.body;

    if (
      !name || !email || !password || !speciality || !degree || !experience ||
      !about || !fees || !address
    ) {
      return fail(res, "Please fill in all the required fields");
    }
    if (!validator.isEmail(String(email).trim())) {
      return fail(res, "Please enter a valid email");
    }
    if (String(password).length < 8) {
      return fail(res, "Password must be at least 8 characters");
    }
    if (!Number.isFinite(Number(fees)) || Number(fees) < 0) {
      return fail(res, "Enter a valid consultation fee");
    }
    if (!req.file) return fail(res, "A doctor photo is required");

    let parsedAddress;
    try {
      parsedAddress = JSON.parse(address);
    } catch {
      return fail(res, "Invalid address");
    }

    const normalisedEmail = String(email).trim().toLowerCase();
    if (await doctorModel.exists({ email: normalisedEmail })) {
      return fail(res, "A doctor with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const imageUpload = await cloudinary.uploader.upload(req.file.path, {
      folder: "doctors",
      resource_type: "image",
    });

    await doctorModel.create({
      name: String(name).trim(),
      email: normalisedEmail,
      image: imageUpload.secure_url,
      password: hashedPassword,
      speciality,
      degree,
      experience,
      about,
      fees: Number(fees),
      address: parsedAddress,
      date: Date.now(),
    });

    return ok(res, { message: "Doctor added" });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not add the doctor"));
  } finally {
    removeTempFile(req.file?.path);
  }
};

// ─── Admin login ───────────────────────────────────────────────────────────────
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) {
      return fail(res, "Admin login is not configured on the server", 503);
    }
    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
      const token = signToken({ email, role: "admin" }, "24h");
      return ok(res, { token });
    }
    return fail(res, "Invalid email or password", 401);
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── All doctors ───────────────────────────────────────────────────────────────
export const allDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password").sort({ date: -1 });
    return ok(res, { doctors });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── All appointments ──────────────────────────────────────────────────────────
export const appointmentsAdmin = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({}).sort({ date: -1 });
    return ok(res, { appointments });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Cancel appointment ────────────────────────────────────────────────────────
export const appointmentCancel = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (appointment.cancelled) return fail(res, "This appointment is already cancelled");
    if (appointment.isCompleted) return fail(res, "Completed appointments cannot be cancelled");

    appointment.cancelled = true;
    await appointment.save();

    const doctor = await doctorModel.findById(appointment.docId).select("slots_booked");
    if (doctor) {
      const slots_booked = releaseSlot(doctor.slots_booked, appointment.slotDate, appointment.slotTime);
      await doctorModel.findByIdAndUpdate(appointment.docId, { slots_booked });
    }

    return ok(res, { message: "Appointment cancelled" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Complete appointment (admin) ──────────────────────────────────────────────
export const appointmentCompleteAdmin = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (appointment.cancelled) return fail(res, "Cancelled appointments cannot be completed");
    if (appointment.isCompleted) return ok(res, { message: "Appointment already completed" });

    appointment.isCompleted = true;
    await appointment.save();
    return ok(res, { message: "Appointment completed" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Dashboard ─────────────────────────────────────────────────────────────────
export const adminDashboard = async (req, res) => {
  try {
    const [doctors, users, appointments] = await Promise.all([
      doctorModel.find({}).select("_id"),
      userModel.find({}).select("_id"),
      appointmentModel.find({}).sort({ date: -1 }),
    ]);
    const summary = summariseAppointments(appointments);

    return ok(res, {
      dashData: {
        doctors: doctors.length,
        appointments: summary.total,
        patients: users.length,
        completed: summary.completed,
        cancelled: summary.cancelled,
        upcoming: summary.upcoming,
        revenue: summary.revenue,
        latestAppointments: latestFirst(appointments, 5),
        monthly: buildMonthlyStats(appointments),
      },
    });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};
