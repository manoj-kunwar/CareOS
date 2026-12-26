// Central asset map for the patient app. Only assets referenced by the UI are
// imported here so Vite can tree-shake and fingerprint everything.

import appointment_img from "./appointment_img.webp";
import header_img from "./header_img.webp";
import contact_image from "./contact_image.webp";
import about_image from "./about_image.webp";

export const assets = {
  appointment_img,
  header_img,
  contact_image,
  about_image,
};

// Speciality directory entries are icon-driven (see SpecialityMenu.jsx) so
// the cards stay consistent and professional across every area of care.
export const specialityData = [
  { speciality: "General physician" },
  { speciality: "Gynecologist" },
  { speciality: "Dermatologist" },
  { speciality: "Pediatricians" },
  { speciality: "Neurologist" },
  { speciality: "Gastroenterologist" },
  { speciality: "Cardiologist" },
  { speciality: "Ophthalmologist" },
  { speciality: "Orthopedic" },
  { speciality: "Pathologist" },
  { speciality: "Pulmonologist" },
  { speciality: "Urologist" },
];

/** Canonical list of specialities used by search, filters and the admin form. */
export const specialities = specialityData.map((item) => item.speciality);

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Format a "d_m_yyyy" slot date as "25 Dec 2026"; returns "" for invalid input. */
export const formatSlotDate = (slotDate) => {
  if (typeof slotDate !== "string") return "";
  const [day, month, year] = slotDate.split("_");
  const monthName = months[Number(month) - 1];
  if (!day || !monthName || !year) return "";
  return `${Number(day)} ${monthName} ${year}`;
};
