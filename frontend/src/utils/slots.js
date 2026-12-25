const DAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/**
 * Format an hour/minute pair as the API's canonical slot time ("7:30 PM",
 * "10:00 AM"). Independent of the browser locale, unlike toLocaleTimeString.
 */
export const formatSlotTime = (hours, minutes) => {
  const meridiem = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${meridiem}`;
};

/** Normalise a stored slot time (any case, optional/Unicode space, padded hour). */
export const normaliseSlotTime = (value) => {
  if (typeof value !== "string") return null;
  const match = /^(0?[1-9]|1[0-2]):([0-5]\d)[ \u00a0\u202f]*([AaPp][Mm])$/.exec(value.trim());
  if (!match) return null;
  return `${Number(match[1])}:${match[2]} ${match[3].toUpperCase()}`;
};

/** True when the taken list contains the slot, regardless of legacy formatting. */
export const isSlotTaken = (taken = [], slotTime) => {
  const wanted = normaliseSlotTime(slotTime);
  if (!wanted || !Array.isArray(taken)) return false;
  return taken.some((value) => normaliseSlotTime(value) === wanted);
};

/** Build the next 7 days (today first); each day carries its own date and label. */
export const buildDays = (baseDate = new Date()) => {
  const today = new Date(baseDate);
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    date.setHours(0, 0, 0, 0);
    return {
      date,
      key: `${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}`,
      label: DAY_LABELS[date.getDay()],
      dayNumber: date.getDate(),
      isToday: offset === 0,
    };
  });
};

/** Half-hour slots between 10:00 and 21:00, in the canonical API format. */
export const buildSlotsForDay = (date, now = new Date()) => {
  const slots = [];
  const cursor = new Date(date);
  cursor.setHours(10, 0, 0, 0);
  const end = new Date(date);
  end.setHours(21, 0, 0, 0);

  while (cursor < end) {
    const time = formatSlotTime(cursor.getHours(), cursor.getMinutes());
    slots.push({ time, isPast: cursor.getTime() <= now.getTime() });
    cursor.setMinutes(cursor.getMinutes() + 30);
  }
  return slots;
};
