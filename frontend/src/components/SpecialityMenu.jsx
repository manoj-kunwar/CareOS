import { Link, useLocation } from "react-router-dom";
import { LuArrowRight } from "react-icons/lu";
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
        </div>
        <div className="flex max-w-md flex-col items-start gap-3 md:items-end md:text-right">
          <p className="text-base leading-7 text-muted">
            Choose the area of care you need and we&apos;ll show you the doctors who
            cover it.
          </p>
          <Link to="/doctors" className="link inline-flex items-center gap-1.5 text-sm">
            View all doctors
            <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {specialityData.map((item) => {
          const isActive = activeSpeciality === item.speciality;

          return (
            <li key={item.speciality} className="min-w-0">
              <Link
                to={`/doctors/${encodeURIComponent(item.speciality)}`}
                aria-current={isActive ? "page" : undefined}
                className={`group flex h-full flex-col rounded-[1.4rem] border bg-surface p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-card sm:p-5 ${
                  isActive ? "border-primary shadow-card ring-2 ring-primary/15" : "border-line"
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 transition-colors duration-300 group-hover:bg-primary-100 sm:h-14 sm:w-14">
                    <img
                      src={item.image}
                      alt=""
                      aria-hidden="true"
                      width="64"
                      height="64"
                      loading="lazy"
                      className="h-9 w-9 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11"
                    />
                  </span>
                  <LuArrowRight
                    className="mt-1 h-4 w-4 shrink-0 -translate-x-1 text-muted opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:text-primary group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-3 block break-words text-[13px] font-semibold leading-snug tracking-tight text-ink min-[400px]:text-sm sm:mt-4 sm:text-[15px]">
                  {item.speciality}
                </span>
                <span className="mt-0.5 block break-words text-[11px] leading-relaxed text-muted sm:text-xs">
                  {specialityDescriptions[item.speciality] || "Specialist care"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default SpecialityMenu;
