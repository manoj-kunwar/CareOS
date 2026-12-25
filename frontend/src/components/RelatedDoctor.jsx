import { useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import { LuArrowRight } from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import DoctorCard from "./ui/DoctorCard";

const RelatedDoctor = ({ speciality, docId }) => {
  const { doctors } = useContext(AppContext);

  const related = useMemo(
    () => doctors.filter((doc) => doc.speciality === speciality && doc._id !== docId).slice(0, 4),
    [doctors, speciality, docId]
  );

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-doctors-heading" className="border-t border-line pt-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">More specialists</p>
          <h2 id="related-doctors-heading" className="mt-3 font-display text-3xl font-medium tracking-tight text-ink">
            Related doctors
          </h2>
          <p className="mt-1.5 text-sm text-muted">More specialists in {speciality}.</p>
        </div>
        <Link
          to={`/doctors/${encodeURIComponent(speciality)}`}
          className="link inline-flex items-center gap-1.5 text-sm"
        >
          Explore all {speciality}s
          <LuArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <ul className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((item) => (
          <li key={item._id}>
            <DoctorCard doctor={item} variant="compact" />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedDoctor;
