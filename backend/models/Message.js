import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, maxlength: 160 },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", default: null },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", default: null },
    senderType: { type: String, enum: ["user", "doctor", "guest"], default: "guest" },
    read: { type: Boolean, default: false },
    reply: { type: String, default: "", maxlength: 4000 },
    replied: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Message || mongoose.model("Message", messageSchema);
