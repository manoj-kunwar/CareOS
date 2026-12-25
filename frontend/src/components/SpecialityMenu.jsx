import { Link, useLocation } from "react-router-dom";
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
    <section className="py-16 sm:py-20" id="speciality" aria-labelledby="speciality-heading">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Specialities</p>
        <h2 id="speciality-heading" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Browse by speciality
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          Choose the area of care you need and we&apos;ll show you the doctors who
          cover it.
        </p>
      </div>

      <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {specialityData.map((item) => {
          const isActive = activeSpeciality === item.speciality;

          return (
            <li key={item.speciality}>
              <Link
                to={`/doctors/${encodeURIComponent(item.speciality)}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-full flex-col items-center rounded-2xl border bg-white p-6 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card ${
                  isActive ? "border-primary shadow-card" : "border-line"
                }`}
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-50">
                  <img
                    src={item.image}
                    alt=""
                    aria-hidden="true"
                    width="64"
                    height="64"
                    loading="lazy"
                    className="h-16 w-16 object-contain"
                  />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">{item.speciality}</h3>
                <p className="mt-1 text-sm text-muted">
                  {specialityDescriptions[item.speciality] || "Specialist care"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default SpecialityMenu;
