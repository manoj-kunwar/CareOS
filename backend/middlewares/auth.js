import jwt from "jsonwebtoken";
import adminModel from "../models/adminModel.js";
import { unauthorized, forbidden } from "../utils/http.js";

const secret = () => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not configured");
  return value;
};

/**
 * Sign a session token. `role` keeps patient, doctor and admin tokens from
 * being accepted by another guard even though they share one secret.
 */
export const signToken = (payload, expiresIn = "7d") =>
  jwt.sign(payload, secret(), { expiresIn });

export const verifyToken = (token) => jwt.verify(token, secret());

const bearer = (req) => req.headers.authorization?.split(" ")[1];

/** Patient guard. Legacy tokens without a role claim are still treated as patient tokens. */
export const authUser = (req, res, next) => {
  try {
    const token = req.headers.token || bearer(req);
    if (!token) return unauthorized(res);
    const decoded = verifyToken(token);
    if (!decoded.id || (decoded.role && decoded.role !== "user")) return unauthorized(res);
    req.userId = String(decoded.id);
    return next();
  } catch {
    return unauthorized(res);
  }
};

/** Doctor guard. Only tokens issued with role "doctor" are accepted. */
export const authDoctor = (req, res, next) => {
  try {
    const { dtoken } = req.headers;
    if (!dtoken) return unauthorized(res);
    const decoded = verifyToken(dtoken);
    if (!decoded.id || decoded.role !== "doctor") return unauthorized(res);
    req.docId = String(decoded.id);
    return next();
  } catch {
    return unauthorized(res);
  }
};

/** Load the database admin referenced by a token, rejecting deleted accounts. */
const activeAdminFromToken = async (token) => {
  const decoded = verifyToken(token);
  if (decoded.role !== "admin" || !decoded.id) return null;
  const admin = await adminModel.findById(decoded.id).select("_id name email").lean();
  if (!admin) return null;
  // Tokens carry the email as a secondary claim; a mismatch invalidates the session.
  if (decoded.email && String(decoded.email).toLowerCase() !== admin.email) return null;
  return admin;
};

/** Admin guard. */
export const authAdmin = async (req, res, next) => {
  try {
    const { atoken } = req.headers;
    if (!atoken) return unauthorized(res);
    const decoded = verifyToken(atoken);
    if (decoded.role !== "admin" || !decoded.id) return forbidden(res);
    const admin = await activeAdminFromToken(atoken);
    if (!admin) return unauthorized(res, "Admin account no longer exists. Sign in again.");
    req.adminId = String(admin._id);
    req.adminEmail = admin.email;
    req.adminName = admin.name;
    return next();
  } catch {
    return unauthorized(res);
  }
};

/**
 * Work out who is calling without sending a response. Returns
 * { role: "user" | "doctor" | "admin", id?, email? } or null when no valid
 * session header is present. Handy for endpoints that are public but behave
 * differently for signed-in callers.
 */
export const identify = async (req) => {
  const { token: userToken, dtoken, atoken } = req.headers;
  const token = userToken || bearer(req);
  // Each header is verified independently; an expired or malformed patient
  // token must not stop a valid doctor/admin token from being recognised.
  if (token) {
    try {
      const decoded = verifyToken(token);
      if (decoded.id && (!decoded.role || decoded.role === "user")) {
        return { role: "user", id: String(decoded.id) };
      }
    } catch {
      /* try the next header */
    }
  }
  if (dtoken) {
    try {
      const decoded = verifyToken(dtoken);
      if (decoded.id && decoded.role === "doctor") {
        return { role: "doctor", id: String(decoded.id) };
      }
    } catch {
      /* try the next header */
    }
  }
  if (atoken) {
    try {
      const admin = await activeAdminFromToken(atoken);
      if (admin) return { role: "admin", id: String(admin._id), email: admin.email };
    } catch {
      /* no valid session */
    }
  }
  return null;
};

/** Accepts any valid session and exposes it on req.identity. */
export const authAny = async (req, res, next) => {
  try {
    const identity = await identify(req);
    if (!identity) return unauthorized(res);
    req.identity = identity;
    if (identity.role === "user") req.userId = identity.id;
    if (identity.role === "doctor") req.docId = identity.id;
    if (identity.role === "admin") {
      req.adminId = identity.id;
      req.adminEmail = identity.email;
    }
    return next();
  } catch {
    return unauthorized(res);
  }
};
