import express from "express";
import validator from "validator";
import Message from "../models/Message.js";
import { authUser, authDoctor, authAdmin, identify } from "../middlewares/auth.js";
import { ok, fail, notFound, forbidden, unauthorized, errorMessage } from "../utils/http.js";

const router = express.Router();

const clean = (value, max) => String(value || "").trim().slice(0, max);

// ─── Send a message (contact form, or signed-in patient / doctor) ──────────────
router.post("/send", async (req, res) => {
  try {
    const name = clean(req.body.name, 120);
    const email = clean(req.body.email, 160).toLowerCase();
    const subject = clean(req.body.subject, 160);
    const body = clean(req.body.message, 4000);

    if (!name || !email || !subject || !body) {
      return fail(res, "Name, email, subject and message are required");
    }
    if (!validator.isEmail(email)) return fail(res, "Enter a valid email address");

    // Thread messages under the sender only when they present a valid session.
    const identity = await identify(req);
    const userId = identity?.role === "user" ? identity.id : null;
    const doctorId = identity?.role === "doctor" ? identity.id : null;
    const senderType = identity?.role === "user" ? "user" : identity?.role === "doctor" ? "doctor" : "guest";

    const message = await Message.create({ name, email, subject, message: body, userId, doctorId, senderType });
    return ok(res, { message: "Message sent", id: message._id });
  } catch (error) {
    return fail(res, errorMessage(error, "Could not send your message"));
  }
});

// ─── Admin: all messages ───────────────────────────────────────────────────────
router.get("/list", authAdmin, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    return ok(res, { messages });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
});

// ─── Patient: own messages ─────────────────────────────────────────────────────
router.get("/user/:userId", authUser, async (req, res) => {
  try {
    if (String(req.params.userId) !== String(req.userId)) return forbidden(res);
    const messages = await Message.find({ userId: req.userId }).sort({ createdAt: -1 });
    return ok(res, { messages });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
});

// ─── Doctor: messages addressed to them ────────────────────────────────────────
router.get("/doctor/:doctorId", authDoctor, async (req, res) => {
  try {
    if (String(req.params.doctorId) !== String(req.docId)) return forbidden(res);
    const messages = await Message.find({ doctorId: req.docId }).sort({ createdAt: -1 });
    return ok(res, { messages });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
});

/** Load a message and confirm the caller may change it. */
const loadOwnedMessage = async (req, res) => {
  const identity = await identify(req);
  if (!identity) {
    unauthorized(res);
    return null;
  }
  const message = await Message.findById(req.params.id);
  if (!message) {
    notFound(res, "Message not found");
    return null;
  }
  const isAuthor = identity.role === "user" && String(message.userId) === identity.id;
  const isDoctor = identity.role === "doctor" && String(message.doctorId) === identity.id;
  if (!isAuthor && !isDoctor && identity.role !== "admin") {
    forbidden(res);
    return null;
  }
  return message;
};

// ─── Update a message (author or admin) ────────────────────────────────────────
router.put("/update/:id", async (req, res) => {
  try {
    const message = await loadOwnedMessage(req, res);
    if (!message) return undefined;

    // Admins reply to a message; authors edit its subject/body.
    if ((await identify(req))?.role === "admin" && req.body.reply !== undefined) {
      const reply = clean(req.body.reply, 4000);
      if (!reply) return fail(res, "Reply text is required");
      message.reply = reply;
      message.replied = true;
      message.read = true;
      await message.save();
      return ok(res, { message: "Reply saved", data: message.toObject() });
    }

    const subject = clean(req.body.subject, 160);
    const body = clean(req.body.message, 4000);
    if (!subject || !body) return fail(res, "Subject and message are required");

    message.subject = subject;
    message.message = body;
    await message.save();
    return ok(res, { message: "Message updated", data: message.toObject() });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
});

// ─── Delete a message (author or admin) ────────────────────────────────────────
router.delete("/delete/:id", async (req, res) => {
  try {
    const message = await loadOwnedMessage(req, res);
    if (!message) return undefined;

    await message.deleteOne();
    return ok(res, { message: "Message deleted" });
  } catch (error) {
    return fail(res, errorMessage(error));
  }
});

export default router;
