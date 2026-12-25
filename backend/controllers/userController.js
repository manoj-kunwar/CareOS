import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import reviewModel from "../models/reviewModel.js";
import { ok, fail, notFound, forbidden, errorMessage } from "../utils/http.js";
import { normaliseSlotTime, parseSlotDate, slotTimePattern } from "../utils/slots.js";
import { releaseBookedSlot } from "../utils/slotReservations.js";
import { removeTempFile } from "../middlewares/multer.js";

const SALT_ROUNDS = 10;
// bcrypt silently truncates inputs beyond 72 bytes; reject them instead.
const MAX_PASSWORD_BYTES = 72;
const GENDERS = ["Male", "Female", "Other"];

/** Parse a YYYY-MM-DD date of birth into a UTC midnight timestamp (or null). */
const parseDob = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
};

const publicUser = (user) => {
  const data = user.toObject ? user.toObject() : user;
  delete data.password;
  return data;
};

// ─── Register ──────────────────────────────────────────────────────────────────
export const registerUser = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) return fail(res, "Please fill in your name, email and password");
    if (name.length > 80) return fail(res, "Name is too long");
    if (!validator.isEmail(email)) return fail(res, "Enter a valid email");
    if (password.length < 8) return fail(res, "Password must be at least 8 characters");
    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
      return fail(res, `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer`);
    }

    const exists = await userModel.exists({ email });
    if (exists) return fail(res, "An account with this email already exists", 409);

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await userModel.create({ name, email, password: hashedPassword });
    const token = jwt.sign({ id: user._id, role: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });

    return ok(res, { token });
  } catch (error) {
    // Two concurrent registrations can pass the exists() check together; the
    // unique email index still rejects the second one with E11000.
    if (error?.code === 11000) {
      return fail(res, "An account with this email already exists", 409);
    }
    return fail(res, errorMessage(error, "Could not create your account"));
  }
};

// ─── Login ─────────────────────────────────────────────────────────────────────
export const loginUser = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) return fail(res, "Enter your email and password");

    const user = await userModel.findOne({ email });
    if (!user) return fail(res, "Invalid email or password", 401);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return fail(res, "Invalid email or password", 401);

    const token = jwt.sign({ id: user._id, role: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });
    return ok(res, { token });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not sign you in"));
  }
};

// ─── Profile ───────────────────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const userData = await userModel.findById(req.userId).select("-password");
    if (!userData) return notFound(res, "User not found");
    return ok(res, { userData });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, dob, gender } = req.body;
    const cleanName = String(name || "").trim();
    const cleanPhone = String(phone || "").trim();

    if (!cleanName || !cleanPhone || !dob || !gender) {
      removeTempFile(req.file?.path);
      return fail(res, "Name, phone, date of birth and gender are required");
    }
    if (cleanName.length > 80) {
      removeTempFile(req.file?.path);
      return fail(res, "Name is too long");
    }
    if (!/^[+\d][\d\s-]{6,17}$/.test(cleanPhone)) {
      removeTempFile(req.file?.path);
      return fail(res, "Enter a valid phone number");
    }

    let parsedAddress = {};
    if (address) {
      try {
        parsedAddress = typeof address === "string" ? JSON.parse(address) : address;
      } catch {
        removeTempFile(req.file?.path);
        return fail(res, "Invalid address");
      }
    }

    const dobDate = parseDob(String(dob));
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
    if (
      !dobDate ||
      dobDate.getTime() > todayUtc ||
      (todayUtc - dobDate.getTime()) / MS_PER_YEAR > 130
    ) {
      removeTempFile(req.file?.path);
      return fail(res, "Enter a valid date of birth");
    }
    if (!GENDERS.includes(String(gender))) {
      removeTempFile(req.file?.path);
      return fail(res, "Select a valid gender");
    }

    const existingUser = await userModel.exists({ _id: req.userId });
    if (!existingUser) {
      removeTempFile(req.file?.path);
      return notFound(res, "User not found");
    }

    const updateData = {
      name: cleanName,
      phone: cleanPhone,
      address: {
        line1: String(parsedAddress?.line1 || "").slice(0, 160),
        line2: String(parsedAddress?.line2 || "").slice(0, 160),
      },
      dob: String(dob),
      gender: String(gender),
    };

    if (req.file) {
      const imageUpload = await cloudinary.uploader.upload(req.file.path, {
        folder: "users",
        resource_type: "image",
      });
      updateData.image = imageUpload.secure_url;
    }

    const updatedUser = await userModel
      .findByIdAndUpdate(req.userId, updateData, { returnDocument: "after", runValidators: true })
      .select("-password");
    if (!updatedUser) return notFound(res, "User not found");

    return ok(res, { message: "Profile updated", userData: updatedUser });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not update profile"));
  } finally {
    removeTempFile(req.file?.path);
  }
};

// ─── Book appointment ──────────────────────────────────────────────────────────
export const bookAppointment = async (req, res) => {
  try {
    const userId = req.userId;
    const { docId, slotDate, slotTime } = req.body;

    if (!docId || !slotDate || !slotTime) return fail(res, "Doctor, date and time are required");
    // Validate the calendar date (rejects 31_02_2026, 99_99_2026, …) and
    // canonicalise the time before it is ever used as a Mongo key or value.
    const conflictPattern = slotTimePattern(slotTime);
    const canonicalTime = normaliseSlotTime(slotTime);
    if (!parseSlotDate(slotDate) || !canonicalTime || !conflictPattern) {
      return fail(res, "Invalid slot");
    }

    const doctor = await doctorModel.findById(docId).select("-password -slots_booked");
    if (!doctor) return notFound(res, "Doctor not found");
    if (!doctor.available) return fail(res, "This doctor is not accepting appointments right now");

    // Atomic reservation: the `$not` regex guard matches every spelling of the
    // same clock time (including legacy stored variants), so two concurrent
    // requests for the same slot cannot both succeed.
    const reserved = await doctorModel.findOneAndUpdate(
      {
        _id: docId,
        available: true,
        [`slots_booked.${slotDate}`]: { $not: conflictPattern },
      },
      { $push: { [`slots_booked.${slotDate}`]: canonicalTime } },
      { returnDocument: "after" }
    );
    if (!reserved) return fail(res, "That slot has just been booked. Please choose another time.", 409);

    try {
      const userData = await userModel.findById(userId).select("-password");
      if (!userData) {
        await releaseBookedSlot(docId, slotDate, canonicalTime);
        return notFound(res, "User not found");
      }

      await appointmentModel.create({
        userId,
        docId,
        userData,
        docData: doctor,
        amount: doctor.fees,
        slotDate,
        slotTime: canonicalTime,
        date: Date.now(),
      });
    } catch (bookingError) {
      // Give the slot back if the appointment could not be stored.
      await releaseBookedSlot(docId, slotDate, canonicalTime);
      throw bookingError;
    }

    return ok(res, { message: "Appointment booked" });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not book the appointment"));
  }
};

// ─── List appointments ─────────────────────────────────────────────────────────
export const listAppointment = async (req, res) => {
  try {
    const [appointments, reviews] = await Promise.all([
      appointmentModel.find({ userId: req.userId }).sort({ date: -1 }),
      reviewModel.find({ patientId: req.userId }).select("doctorId"),
    ]);
    const reviewedDoctors = new Set(reviews.map((review) => String(review.doctorId)));
    // `reviewed` lets the UI hide the "Leave a review" prompt once the patient
    // has reviewed that doctor.
    const annotated = appointments.map((appointment) => ({
      ...appointment.toObject(),
      reviewed: reviewedDoctors.has(String(appointment.docId)),
    }));
    return ok(res, { appointments: annotated });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Cancel appointment ────────────────────────────────────────────────────────
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (!appointmentId) return fail(res, "Appointment id is required");

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (String(appointment.userId) !== String(req.userId)) return forbidden(res);
    if (appointment.cancelled) return fail(res, "This appointment is already cancelled");
    if (appointment.isCompleted) return fail(res, "Completed appointments cannot be cancelled");

    appointment.cancelled = true;
    await appointment.save();

    await releaseBookedSlot(appointment.docId, appointment.slotDate, appointment.slotTime);

    return ok(res, { message: "Appointment cancelled" });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not cancel the appointment"));
  }
};

export { publicUser };
