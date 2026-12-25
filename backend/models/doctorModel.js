import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:     { type: String, required: true },
  image:        { type: String, required: true },
  speciality:   { type: String, required: true },
  degree:       { type: String, required: true },
  experience:   { type: String, required: true },
  about:        { type: String, required: true },
  available:    { type: Boolean, default: true },
  fees:         { type: Number, required: true, min: 0 },
  address:      { type: Object, required: true },
  licenceNo:    { type: String, default: "" },
  date:         { type: Number, required: true },
  slots_booked: { type: Object, default: {} },
  // Denormalised from visible reviews by reviewController.syncDoctorRating.
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  totalReviews:  { type: Number, default: 0, min: 0 },
}, { minimize: false });

const doctorModel = mongoose.models.doctor || mongoose.model("doctor", doctorSchema);

export default doctorModel;
