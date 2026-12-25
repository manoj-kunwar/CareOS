import appointmentModel from "../models/appointmentModel.js";
import doctorModel from "../models/doctorModel.js";
import userModel from "../models/userModel.js";
import { ok, fail, notFound, forbidden, errorMessage } from "../utils/http.js";
import { generateToken04 } from "../utils/zegoToken.js";

const TOKEN_TTL_SECONDS = 60 * 60; // one hour per consultation session

/** Build a short-lived, room-scoped ZEGO token on the server. */
const buildKitToken = ({ roomId, userId, userName }) => {
  const appId = Number(process.env.ZEGO_APP_ID);
  const secret = process.env.ZEGO_SERVER_SECRET;
  const payload = JSON.stringify({
    room_id: roomId,
    privilege: { 1: 1, 2: 1 }, // loginRoom + publishStream
    stream_id_list: null,
  });
  return {
    appId,
    token: generateToken04(appId, userId, secret, TOKEN_TTL_SECONDS, payload),
    roomId,
    userId,
    userName,
  };
};

const zegoConfigured = () =>
  Boolean(process.env.ZEGO_APP_ID && process.env.ZEGO_SERVER_SECRET);

const isAdmin = (req) => req.identity?.role === "admin" || Boolean(req.adminEmail);

/** Only the patient, the doctor or an admin linked to the appointment may see it. */
const canAccessAppointment = (req, appointment) => {
  if (isAdmin(req)) return true;
  if (req.userId && String(appointment.userId) === String(req.userId)) return true;
  if (req.docId && String(appointment.docId) === String(req.docId)) return true;
  return false;
};

// ─── Patient token ─────────────────────────────────────────────────────────────
export const getUserVideoToken = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (!appointmentId) return fail(res, "Appointment id is required");

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (String(appointment.userId) !== String(req.userId)) return forbidden(res);
    if (appointment.cancelled) return fail(res, "This appointment was cancelled");

    const user = await userModel.findById(req.userId).select("name");
    if (!user) return notFound(res, "User not found");
    if (!zegoConfigured()) return fail(res, "Video consultations are not configured", 503);

    const roomId = `appointment_${appointmentId}`;
    const session = buildKitToken({
      roomId,
      userId: `patient_${req.userId}`,
      userName: user.name,
    });

    return ok(res, {
      ...session,
      role: "patient",
      appointmentId,
      docName: appointment.docData?.name || "Doctor",
    });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not start the call"));
  }
};

// ─── Doctor token ──────────────────────────────────────────────────────────────
export const getDoctorVideoToken = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    if (!appointmentId) return fail(res, "Appointment id is required");

    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (String(appointment.docId) !== String(req.docId)) return forbidden(res);
    if (appointment.cancelled) return fail(res, "This appointment was cancelled");

    const doctor = await doctorModel.findById(req.docId).select("name");
    if (!doctor) return notFound(res, "Doctor not found");
    if (!zegoConfigured()) return fail(res, "Video consultations are not configured", 503);

    const roomId = `appointment_${appointmentId}`;
    const session = buildKitToken({
      roomId,
      userId: `doctor_${req.docId}`,
      userName: doctor.name,
    });

    return ok(res, {
      ...session,
      role: "doctor",
      appointmentId,
      patientName: appointment.userData?.name || "Patient",
    });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not start the call"));
  }
};

// ─── Log a finished call ───────────────────────────────────────────────────────
export const logCallHistory = async (req, res) => {
  try {
    const { appointmentId, duration, startedAt, endedAt, initiatedBy } = req.body;
    const appointment = await appointmentModel.findById(appointmentId);
    if (!appointment) return notFound(res, "Appointment not found");
    if (!canAccessAppointment(req, appointment)) return forbidden(res);

    const cleanDuration = Math.max(0, Math.min(Number(duration) || 0, 24 * 60 * 60));
    const start = new Date(startedAt);
    const end = new Date(endedAt);

    appointment.callHistory.push({
      startedAt: Number.isNaN(start.getTime()) ? undefined : start,
      endedAt: Number.isNaN(end.getTime()) ? new Date() : end,
      duration: cleanDuration,
      initiatedBy: initiatedBy === "doctor" ? "doctor" : "patient",
    });
    appointment.lastCallAt = Number.isNaN(end.getTime()) ? new Date() : end;
    await appointment.save();

    return ok(res, { message: "Call logged" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};

// ─── Call history ──────────────────────────────────────────────────────────────
export const getCallHistory = async (req, res) => {
  try {
    const appointment = await appointmentModel
      .findById(req.params.appointmentId)
      .select("callHistory lastCallAt userId docId userData docData slotDate slotTime");
    if (!appointment) return notFound(res, "Appointment not found");
    if (!canAccessAppointment(req, appointment)) return forbidden(res);

    return ok(res, {
      callHistory: appointment.callHistory || [],
      appointment: {
        _id: appointment._id,
        slotDate: appointment.slotDate,
        slotTime: appointment.slotTime,
      },
    });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
};
