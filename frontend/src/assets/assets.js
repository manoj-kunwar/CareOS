// Central asset map for the patient app. Only assets referenced by the UI are
// imported here so Vite can tree-shake and fingerprint everything.

import appointment_img from "./appointment_img.webp";
import header_img from "./header_img.webp";
import group_profiles from "./group_profiles.webp";
import profile_pic from "./profile_pic.webp";
import contact_image from "./contact_image.webp";
import about_image from "./about_image.webp";
import logo from "./logo.png";
import dropdown_icon from "./dropdown_icon.svg";
import menu_icon from "./menu_icon.svg";
import cross_icon from "./cross_icon.png";
import verified_icon from "./verified_icon.svg";
import arrow_icon from "./arrow_icon.svg";

// Speciality illustrations (optimised to small WebP files in src/assets).
import Cardiologist from "./Cardiologist.webp";
import Dermatologist from "./Dermatologist.webp";
import Gastroenterologist from "./Gastroenterologist.webp";
import General_physician from "./general_physician.webp";
import Gynecologist from "./Gynecologist.webp";
import Neurologist from "./Neurologist.webp";
import Ophthalmologist from "./Ophthalmologist.webp";
import Orthopedic from "./Orthopedic.webp";
import Pathologist from "./Pathologist.webp";
import Pediatricians from "./Pediatrician.webp";
import Pulmonologist from "./Pulmonologist.webp";
import Urologist from "./Urologist.webp";

export const assets = {
  appointment_img,
  header_img,
  group_profiles,
  logo,
  profile_pic,
  arrow_icon,
  contact_image,
  about_image,
  menu_icon,
  cross_icon,
  dropdown_icon,
  verified_icon,
};

export const specialityData = [
  { speciality: "General physician", image: General_physician },
  { speciality: "Gynecologist", image: Gynecologist },
  { speciality: "Dermatologist", image: Dermatologist },
  { speciality: "Pediatricians", image: Pediatricians },
  { speciality: "Neurologist", image: Neurologist },
  { speciality: "Gastroenterologist", image: Gastroenterologist },
  { speciality: "Cardiologist", image: Cardiologist },
  { speciality: "Ophthalmologist", image: Ophthalmologist },
  { speciality: "Orthopedic", image: Orthopedic },
  { speciality: "Pathologist", image: Pathologist },
  { speciality: "Pulmonologist", image: Pulmonologist },
  { speciality: "Urologist", image: Urologist },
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
