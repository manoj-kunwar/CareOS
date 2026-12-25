import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";
import { ok, fail, notFound, forbidden, errorMessage } from "../utils/http.js";
import { SLOT_DATE_PATTERN, SLOT_TIME_PATTERN, releaseSlot } from "../utils/slots.js";
import { removeTempFile } from "../middlewares/multer.js";

const SALT_ROUNDS = 10;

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

    const exists = await userModel.exists({ email });
    if (exists) return fail(res, "An account with this email already exists", 409);

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await userModel.create({ name, email, password: hashedPassword });
    const token = jwt.sign({ id: user._id, role: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });

    return ok(res, { token });
  } catch (error) {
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
      .findByIdAndUpdate(req.userId, updateData, { new: true, runValidators: true })
      .select("-password");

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
    if (!SLOT_DATE_PATTERN.test(slotDate) || !SLOT_TIME_PATTERN.test(slotTime)) {
      return fail(res, "Invalid slot");
    }

    const doctor = await doctorModel.findById(docId).select("-password -slots_booked");
    if (!doctor) return notFound(res, "Doctor not found");
    if (!doctor.available) return fail(res, "This doctor is not accepting appointments right now");

    // Atomic reservation: the $ne guard means two concurrent requests for the
    // same slot cannot both succeed.
    const reserved = await doctorModel.findOneAndUpdate(
      { _id: docId, available: true, [`slots_booked.${slotDate}`]: { $ne: slotTime } },
      { $push: { [`slots_booked.${slotDate}`]: slotTime } },
      { new: true }
    );
    if (!reserved) return fail(res, "That slot has just been booked. Please choose another time.", 409);

    try {
      const userData = await userModel.findById(userId).select("-password");
      if (!userData) return notFound(res, "User not found");

      await appointmentModel.create({
        userId,
        docId,
        userData,
        docData: doctor,
        amount: doctor.fees,
        slotDate,
        slotTime,
        date: Date.now(),
      });
    } catch (bookingError) {
      // Give the slot back if the appointment could not be stored.
      await doctorModel.findByIdAndUpdate(docId, {
        $pull: { [`slots_booked.${slotDate}`]: slotTime },
      });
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
    const appointments = await appointmentModel.find({ userId: req.userId }).sort({ date: -1 });
    return ok(res, { appointments });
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

    const doctor = await doctorModel.findById(appointment.docId).select("slots_booked");
    if (doctor) {
      const slots_booked = releaseSlot(doctor.slots_booked, appointment.slotDate, appointment.slotTime);
      await doctorModel.findByIdAndUpdate(appointment.docId, { slots_booked });
    }

    return ok(res, { message: "Appointment cancelled" });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not cancel the appointment"));
  }
};

export { publicUser };
