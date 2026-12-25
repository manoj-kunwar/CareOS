import jwt from "jsonwebtoken";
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

/** Admin guard. */
export const authAdmin = (req, res, next) => {
  try {
    const { atoken } = req.headers;
    if (!atoken) return unauthorized(res);
    const decoded = verifyToken(atoken);
    if (decoded.role === "admin" && decoded.email && decoded.email === process.env.ADMIN_EMAIL) {
      req.adminEmail = decoded.email;
      return next();
    }
    return forbidden(res);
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
export const identify = (req) => {
  const { token: userToken, dtoken, atoken } = req.headers;
  const token = userToken || bearer(req);
  // Each header is verified independently: an expired or malformed patient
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
      const decoded = verifyToken(atoken);
      if (decoded.role === "admin" && decoded.email === process.env.ADMIN_EMAIL) {
        return { role: "admin", email: decoded.email };
      }
    } catch {
      /* no valid session */
    }
  }
  return null;
};

/** Accepts any valid session and exposes it on req.identity. */
export const authAny = (req, res, next) => {
  const identity = identify(req);
  if (!identity) return unauthorized(res);
  req.identity = identity;
  if (identity.role === "user") req.userId = identity.id;
  if (identity.role === "doctor") req.docId = identity.id;
  if (identity.role === "admin") req.adminEmail = identity.email;
  return next();
};
