import { Link, useLocation } from "react-router-dom";
import {
  LuArrowRight,
  LuBaby,
  LuBone,
  LuBrain,
  LuDroplets,
  LuEye,
  LuHeartPulse,
  LuMicroscope,
  LuRibbon,
  LuSoup,
  LuSparkles,
  LuStethoscope,
  LuWind,
} from "react-icons/lu";
import { specialityData } from "../assets/assets";

const specialityDescriptions = {
  "General physician": "Primary care",
  Gynecologist: "Women’s health",
  Dermatologist: "Skin, hair & nails",
  Pediatricians: "Child health",
  Neurologist: "Brain & nervous system",
  Gastroenterologist: "Digestive system",
  Cardiologist: "Heart & blood vessels",
  Ophthalmologist: "Eye care",
  Orthopedic: "Bones & joints",
  Pathologist: "Disease diagnosis",
  Pulmonologist: "Lungs & breathing",
  Urologist: "Urinary system",
};

const specialityIcons = {
  "General physician": LuStethoscope,
  Gynecologist: LuRibbon,
  Dermatologist: LuSparkles,
  Pediatricians: LuBaby,
  Neurologist: LuBrain,
  Gastroenterologist: LuSoup,
  Cardiologist: LuHeartPulse,
  Ophthalmologist: LuEye,
  Orthopedic: LuBone,
  Pathologist: LuMicroscope,
  Pulmonologist: LuWind,
  Urologist: LuDroplets,
};

const SpecialityMenu = () => {
  const location = useLocation();

  let activeSpeciality = null;
  if (location.pathname.startsWith("/doctors/")) {
    try {
      activeSpeciality = decodeURIComponent(location.pathname.replace("/doctors/", ""));
    } catch {
      activeSpeciality = null;
    }
  }

  return (
    <section className="py-16 sm:py-24" id="speciality" aria-labelledby="speciality-heading">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <p className="eyebrow">Specialities</p>
          <h2 id="speciality-heading" className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
            Browse by speciality
          </h2>
          <p className="mt-4 max-w-lg text-base leading-7 text-muted">
            Choose the area of care you need and we&apos;ll show you the doctors who
            cover it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 md:flex-col md:items-end md:gap-3">
          <span className="badge badge-neutral !px-3 !py-1.5 !text-xs tabular-nums">
            {specialityData.length} areas of care
          </span>
          <Link to="/doctors" className="link inline-flex items-center gap-1.5 text-sm">
            View all doctors
            <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {specialityData.map((item) => {
          const isActive = activeSpeciality === item.speciality;
          const Icon = specialityIcons[item.speciality] || LuStethoscope;

          return (
            <li key={item.speciality} className="min-w-0">
              <Link
                to={`/doctors/${encodeURIComponent(item.speciality)}`}
                aria-current={isActive ? "page" : undefined}
                className={`group flex h-full items-center gap-4 rounded-2xl border bg-surface px-4 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-card sm:px-5 ${
                  isActive ? "border-primary shadow-card ring-2 ring-primary/15" : "border-line"
                }`}
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-primary-50 text-primary transition-colors duration-200 group-hover:border-primary group-hover:bg-primary group-hover:text-on-primary"
                  aria-hidden="true"
                >
                  <Icon className="h-[21px] w-[21px]" strokeWidth={1.7} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug tracking-tight text-ink sm:text-[15px]">
                    {item.speciality}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">
                    {specialityDescriptions[item.speciality] || "Specialist care"}
                  </span>
                </span>
                <LuArrowRight
                  className="h-4 w-4 shrink-0 text-muted/60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default SpecialityMenu;
