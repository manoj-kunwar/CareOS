import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import adminModel from "../models/adminModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import { signToken } from "../middlewares/auth.js";
import { removeTempFile } from "../middlewares/multer.js";
import { ok, fail, notFound, errorMessage } from "../utils/http.js";
import {
  buildMonthlyStats,
  latestFirst,
  summariseAppointments,
} from "../utils/slots.js";
import { releaseBookedSlot } from "../utils/slotReservations.js";

const SALT_ROUNDS = 10;
const MAX_PASSWORD_BYTES = 72;

/** Validate and normalise an admin account payload. */
const readAdminPayload = (body) => {
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!name || !email || !password) return { error: "Please fill in your name, email and password" };
  if (name.length > 80) return { error: "Name is too long" };
  if (!validator.isEmail(email)) return { error: "Enter a valid email" };
  if (password.length < 8) return { error: "Password must be at least 8 characters" };
  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    return { error: `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer` };
  }
  return { name, email, password };
};

const adminTokenFor = (admin) =>
  signToken({ id: String(admin._id), role: "admin", email: admin.email }, "24h");

const publicAdmin = (admin) => {
  const data = admin.toObject ? admin.toObject() : admin;
  return { _id: data._id, name: data.name, email: data.email, createdAt: data.createdAt };
};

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
    if (Buffer.byteLength(String(password), "utf8") > MAX_PASSWORD_BYTES) {
      return fail(res, `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer`);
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
    if (error?.code === 11000) {
      return fail(res, "A doctor with this email already exists", 409);
    }
    return fail(res, errorMessage(error, "Could not add the doctor"));
  } finally {
    removeTempFile(req.file?.path);
  }
};

// ─── Admin registration and login ─────────────────────────────────────────────
export const adminRegistrationStatus = async (req, res) => {
  try {
    const count = await adminModel.countDocuments({});
    return ok(res, { registrationOpen: count === 0 });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not check admin registration"));
  }
};

/** Public self-registration is limited to the very first admin account. */
export const registerAdmin = async (req, res) => {
  try {
    const hasAdmin = await adminModel.exists({});
    if (hasAdmin) {
      return fail(
        res,
        "Admin registration is closed. Sign in as an admin to create another account.",
        403
      );
    }

    const payload = readAdminPayload(req.body);
    if (payload.error) return fail(res, payload.error);

    const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);
    const admin = await adminModel.create({
      name: payload.name,
      email: payload.email,
      password: hashedPassword,
    });
    return ok(res, {
      message: "Admin account created",
      token: adminTokenFor(admin),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return fail(res, "An account with this email already exists", 409);
    }
    return fail(res, errorMessage(error, "Could not create the admin account"));
  }
};

export const loginAdmin = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) return fail(res, "Enter your email and password");

    const admin = await adminModel.findOne({ email });
    if (!admin) return fail(res, "Invalid email or password", 401);

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return fail(res, "Invalid email or password", 401);

    return ok(res, { token: adminTokenFor(admin) });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not sign you in"));
  }
};

/** List admin accounts (authenticated admins only). */
export const listAdmins = async (req, res) => {
  try {
    const admins = await adminModel
      .find({})
      .select("name email createdAt")
      .sort({ createdAt: 1 })
      .lean();
    return ok(res, { admins });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not load admin accounts"));
  }
};

/** Create another admin account (authenticated admins only). */
export const createAdmin = async (req, res) => {
  try {
    const payload = readAdminPayload(req.body);
    if (payload.error) return fail(res, payload.error);

    if (await adminModel.exists({ email: payload.email })) {
      return fail(res, "An admin with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);
    const admin = await adminModel.create({
      name: payload.name,
      email: payload.email,
      password: hashedPassword,
    });
    return ok(res, {
      message: "Admin account created",
      admin: publicAdmin(admin),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return fail(res, "An admin with this email already exists", 409);
    }
    return fail(res, errorMessage(error, "Could not create the admin account"));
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

    await releaseBookedSlot(appointment.docId, appointment.slotDate, appointment.slotTime);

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
