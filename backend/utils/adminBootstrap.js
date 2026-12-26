import bcrypt from "bcrypt";
import adminModel from "../models/adminModel.js";

/**
 * Create the first admin account from ADMIN_EMAIL/ADMIN_PASSWORD when the
 * admins collection is empty. Once any admin exists this is a no-op, so login
 * is always checked against the database rather than environment variables.
 */
export const ensureBootstrapAdmin = async (env = process.env) => {
  const existing = await adminModel.estimatedDocumentCount();
  if (existing > 0) return { created: false, reason: "admins_exist" };

  const email = String(env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(env.ADMIN_PASSWORD || "");
  if (!email || !password) return { created: false, reason: "not_configured" };

  const name = String(env.ADMIN_NAME || "Administrator").trim().slice(0, 80) || "Administrator";
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    await adminModel.create({ name, email, password: hashedPassword });
    return { created: true, reason: "created" };
  } catch (error) {
    if (error?.code === 11000) return { created: false, reason: "admins_exist" };
    throw error;
  }
};
