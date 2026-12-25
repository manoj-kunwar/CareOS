/**
 * Pure helpers for appointment slots and dashboard figures.
 * Keeping these free of database access makes them cheap to unit test.
 */

export const SLOT_DATE_PATTERN = /^\d{1,2}_\d{1,2}_\d{4}$/;
export const SLOT_TIME_PATTERN = /^\d{1,2}:\d{2}\s?[AP]M$/i;

/** Convert a "d_m_yyyy" slot date into a local Date (or null when malformed). */
export const parseSlotDate = (slotDate) => {
  if (typeof slotDate !== "string" || !SLOT_DATE_PATTERN.test(slotDate)) return null;
  const [day, month, year] = slotDate.split("_").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const isSlotBooked = (slotsBooked, slotDate, slotTime) =>
  Boolean(
    slotsBooked &&
      Array.isArray(slotsBooked[slotDate]) &&
      slotsBooked[slotDate].includes(slotTime)
  );

/** Immutable release of a booked slot. Returns the same shape expected by the doctor model. */
export const releaseSlot = (slotsBooked = {}, slotDate, slotTime) => {
  const next = { ...(slotsBooked || {}) };
  if (!Array.isArray(next[slotDate])) return next;
  next[slotDate] = next[slotDate].filter((time) => time !== slotTime);
  if (next[slotDate].length === 0) delete next[slotDate];
  return next;
};

export const calculateAge = (dob) => {
  if (!dob || dob === "Not Selected") return "N/A";
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return "N/A";
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? String(age) : "N/A";
};

const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`;

export const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Bucket appointments into the last `months` calendar months.
 * Revenue only counts completed, non-cancelled appointments with a slot date
 * inside that month. Appointments without a valid slot date fall back to
 * their creation timestamp.
 */
export const buildMonthlyStats = (appointments = [], now = new Date(), months = 6) => {
  const buckets = [];
  const index = new Map();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(d);
    index.set(key, buckets.length);
    buckets.push({
      month: MONTH_LABELS[d.getMonth()],
      key,
      revenue: 0,
      appointments: 0,
      patients: 0,
      _patientIds: new Set(),
    });
  }

  appointments.forEach((appointment) => {
    const when =
      parseSlotDate(appointment?.slotDate) ||
      (appointment?.date ? new Date(appointment.date) : null);
    if (!when || Number.isNaN(when.getTime())) return;
    const position = index.get(monthKey(when));
    if (position === undefined) return;

    const bucket = buckets[position];
    bucket.appointments += 1;
    if (appointment.userId) bucket._patientIds.add(String(appointment.userId));
    if (appointment.isCompleted && !appointment.cancelled) {
      bucket.revenue += Number(appointment.amount) || 0;
    }
  });

  return buckets.map(({ _patientIds, ...bucket }) => ({
    ...bucket,
    patients: _patientIds.size,
  }));
};

/** Aggregate headline figures used by the admin dashboard. */
export const summariseAppointments = (appointments = []) => {
  const summary = {
    total: appointments.length,
    completed: 0,
    cancelled: 0,
    upcoming: 0,
    revenue: 0,
  };
  appointments.forEach((appointment) => {
    if (appointment?.cancelled) {
      summary.cancelled += 1;
    } else if (appointment?.isCompleted) {
      summary.completed += 1;
      summary.revenue += Number(appointment.amount) || 0;
    } else {
      summary.upcoming += 1;
    }
  });
  return summary;
};

/** Newest first without mutating the source array. */
export const latestFirst = (appointments = [], limit = 5) =>
  [...appointments]
    .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
    .slice(0, limit);
