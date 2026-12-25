import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import { signToken } from "../middlewares/auth.js";
import { removeTempFile } from "../middlewares/multer.js";
import { ok, fail, notFound, errorMessage } from "../utils/http.js";
import {
  buildMonthlyStats,
  latestFirst,
  summariseAppointments,
} from "../utils/slots.js";
import { releaseBookedSlot } from "../utils/slotReservations.js";

// ─── Change availability (admin) ───────────────────────────────────────────────
export const changeAvailability = async (req, res) => {
  try {
    const { docId } = req.body;
    const docData = await doctorModel.findById(docId);
    if (!docData) return notFound(res, "Doctor not found");

    await doctorModel.findByIdAndUpdate(docId, { available: !docData.available });
    return ok(res, { message: "Availability changed" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Doctor list (public) ──────────────────────────────────────────────────────
export const doctorList = async (req, res) => {
  try {
    const doctors = await doctorModel
      .find({})
      .select(["-password", "-email", "-slots_booked"])
      .sort({ averageRating: -1, name: 1 });
    return ok(res, { doctors });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Booked slots for one doctor (public, read-only) ──────────────────────────
// The full doctor list omits `slots_booked`; the booking page fetches only this
// doctor's taken slots so it can grey out times that are already reserved.
export const doctorSlots = async (req, res) => {
  try {
    const doctor = await doctorModel
      .findById(req.params.id)
      .select("slots_booked available");
    if (!doctor) return notFound(res, "Doctor not found");
    return ok(res, {
      slots_booked: doctor.slots_booked || {},
      available: doctor.available,
    });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Doctor login ──────────────────────────────────────────────────────────────
export const loginDoctor = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const doctor = await doctorModel.findOne({ email });
    if (!doctor) return fail(res, "Invalid email or password", 401);

    const isMatch = await bcrypt.compare(password, doctor.password);
    if (!isMatch) return fail(res, "Invalid email or password", 401);

    const token = signToken({ id: String(doctor._id), role: "doctor" }, "1d");
    return ok(res, { token });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Appointments for the signed-in doctor ─────────────────────────────────────
export const appointmentsDoctor = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ docId: req.docId }).sort({ date: -1 });
    return ok(res, { appointments });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Complete appointment ──────────────────────────────────────────────────────
export const appointmentComplete = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment || String(appointment.docId) !== String(req.docId)) {
      return notFound(res, "Appointment not found");
    }
    if (appointment.cancelled) return fail(res, "Cancelled appointments cannot be completed");
    if (appointment.isCompleted) return ok(res, { message: "Appointment already completed" });

    appointment.isCompleted = true;
    await appointment.save();
    return ok(res, { message: "Appointment completed" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Cancel appointment ────────────────────────────────────────────────────────
export const appointmentCancel = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment || String(appointment.docId) !== String(req.docId)) {
      return notFound(res, "Appointment not found");
    }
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

// ─── Dashboard ─────────────────────────────────────────────────────────────────
export const doctorDashboard = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({ docId: req.docId }).sort({ date: -1 });
    const summary = summariseAppointments(appointments);

    return ok(res, {
      dashData: {
        earnings: summary.revenue,
        appointments: summary.total,
        patients: new Set(appointments.map((item) => String(item.userId))).size,
        completed: summary.completed,
        upcoming: summary.upcoming,
        latestAppointments: latestFirst(appointments, 5),
        monthly: buildMonthlyStats(appointments),
      },
    });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Profile ───────────────────────────────────────────────────────────────────
export const doctorProfile = async (req, res) => {
  try {
    const profileData = await doctorModel.findById(req.docId).select("-password");
    if (!profileData) return notFound(res, "Doctor not found");
    return ok(res, { profileData });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Upload doctor image to Cloudinary ────────────────────────────────────────
export const uploadDoctorImage = async (req, res) => {
  try {
    if (!req.file) return fail(res, "No image file provided");
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "doctors",
      resource_type: "image",
    });
    return ok(res, { imageUrl: result.secure_url });
  } catch (error) {
    return fail(res, errorMessage(error, "Image upload failed"));
  } finally {
    removeTempFile(req.file?.path);
  }
};

// ─── Update doctor profile ─────────────────────────────────────────────────────
export const updateDoctorProfile = async (req, res) => {
  try {
    const { fees, address, available, name, about, degree, speciality, experience, licenceNo, image } =
      req.body;

    const parsedAddress =
      typeof address === "string" ? JSON.parse(address) : address || undefined;

    const updateData = {
      name: String(name || "").trim(),
      about: String(about || "").trim(),
      degree: String(degree || "").trim(),
      speciality: String(speciality || "").trim(),
      experience: String(experience || "").trim(),
      licenceNo: String(licenceNo || "").trim(),
      fees: Number(fees),
    };
    // Only touch availability when the caller actually sent it; omitting the
    // field must not silently disable the doctor.
    if (available !== undefined) {
      updateData.available = available === true || available === "true";
    }
    if (parsedAddress) {
      updateData.address = {
        line1: String(parsedAddress.line1 || "").slice(0, 160),
        line2: String(parsedAddress.line2 || "").slice(0, 160),
      };
    }
    if (!updateData.name || !updateData.degree || !updateData.speciality || !updateData.about) {
      return fail(res, "Name, degree, speciality and about are required");
    }
    if (!Number.isFinite(updateData.fees) || updateData.fees < 0) {
      return fail(res, "Enter a valid consultation fee");
    }
    // Only accept new images hosted on Cloudinary's image/upload path, and
    // only from the cloud configured for this deployment when one is set.
    const cloudName = String(process.env.CLOUDINARY_NAME || "").trim().toLowerCase();
    const imageMatch =
      typeof image === "string"
        ? /^https:\/\/res\.cloudinary\.com\/([a-z0-9-]+)\/image\/upload\/\S+$/i.exec(image)
        : null;
    if (imageMatch && (!cloudName || imageMatch[1].toLowerCase() === cloudName)) {
      updateData.image = image;
    }

    const updated = await doctorModel
      .findByIdAndUpdate(req.docId, updateData, { new: true, runValidators: true })
      .select("-password");
    if (!updated) return notFound(res, "Doctor not found");
    return ok(res, { message: "Profile updated", profileData: updated });
  } catch (error) {
    if (error instanceof SyntaxError) return fail(res, "Invalid address");
    return fail(res, errorMessage(error, "Could not update profile"));
  }
};
