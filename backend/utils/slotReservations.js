import doctorModel from "../models/doctorModel.js";
import { SLOT_DATE_PATTERN, slotTimePattern } from "./slots.js";

const slotPath = (slotDate) =>
  typeof slotDate === "string" && SLOT_DATE_PATTERN.test(slotDate)
    ? `slots_booked.${slotDate}`
    : null;

/**
 * Atomically release one booked slot for a doctor.
 *
 * `$pull` only removes the matching time(s) from the day's array, so a
 * concurrent booking for another time on the same day can never be
 * overwritten by a stale read-modify-write copy. The second update removes
 * the day key once its array is empty; its `$size: 0` guard means a booking
 * that lands in between is left untouched.
 */
export const releaseBookedSlot = async (doctorId, slotDate, slotTime) => {
  const path = slotPath(slotDate);
  const pattern = slotTimePattern(slotTime);
  if (!doctorId || !path || !pattern) return;

  await doctorModel.updateOne({ _id: doctorId }, { $pull: { [path]: pattern } });
  await doctorModel.updateOne(
    { _id: doctorId, [path]: { $size: 0 } },
    { $unset: { [path]: "" } }
  );
};
