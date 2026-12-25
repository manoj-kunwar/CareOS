import { useContext } from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuStethoscope } from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import DoctorCard from "./ui/DoctorCard";

const TopDoctors = () => {
  const { doctors, doctorsLoading } = useContext(AppContext);
  const topDoctors = [...doctors]
    .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
    .slice(0, 8);

  return (
    <section className="border-t border-line py-16 sm:py-24" aria-labelledby="top-doctors-heading">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <p className="eyebrow">Top rated</p>
          <h2 id="top-doctors-heading" className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
            Book appointments with top doctors
          </h2>
        </div>
        <p className="max-w-md text-base leading-7 text-muted md:text-right">
          Explore specialists, compare fees and patient ratings, and pick the doctor
          who fits your needs.
        </p>
      </div>

      {doctorsLoading ? (
        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-[22rem]" />
          ))}
        </div>
      ) : topDoctors.length === 0 ? (
        <div className="card mt-12 flex flex-col items-center px-6 py-14 text-center">
          <span className="icon-tile h-12 w-12" aria-hidden="true">
            <LuStethoscope className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-ink">No doctors listed yet</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            New specialists are added by the care team. Please check back soon.
          </p>
        </div>
      ) : (
        <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {topDoctors.map((item) => (
            <li key={item._id}>
              <DoctorCard doctor={item} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 flex justify-center">
        <Link to="/doctors" className="btn-secondary btn-lg">
          View all doctors
          <LuArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};

export default TopDoctors;
