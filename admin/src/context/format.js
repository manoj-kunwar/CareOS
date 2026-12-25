const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Whole years between a date of birth and today. */
export const calculateAge = (dob) => {
  if (!dob || dob === "Not Selected") return "N/A";
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return "N/A";
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age -= 1;
  return age >= 0 ? age : "N/A";
};

/** Format an API slot date ("d_m_yyyy") as "25 Dec 2026". */
export const slotDateFormat = (slotDate) => {
  if (!slotDate) return "";
  const [day, month, year] = String(slotDate).split("_");
  const monthName = MONTHS[Number(month) - 1];
  if (!day || !monthName || !year) return "";
  return `${Number(day)} ${monthName} ${year}`;
};
