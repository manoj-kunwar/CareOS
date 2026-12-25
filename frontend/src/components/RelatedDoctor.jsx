import { useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";

const RelatedDoctor = ({ speciality, docId }) => {
  const { doctors } = useContext(AppContext);

  const related = useMemo(
    () => doctors.filter((doc) => doc.speciality === speciality && doc._id !== docId).slice(0, 4),
    [doctors, speciality, docId]
  );

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-doctors-heading">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="related-doctors-heading" className="text-2xl font-bold tracking-tight text-ink">
            Related doctors
          </h2>
          <p className="mt-1 text-sm text-muted">More specialists in {speciality}.</p>
        </div>
        <Link to={`/doctors/${encodeURIComponent(speciality)}`} className="text-sm font-semibold text-primary hover:text-primary-700">
          Explore all {speciality}s →
        </Link>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {related.map((item) => (
          <li key={item._id}>
            <Link
              to={`/appointment/${item._id}`}
              className="group block overflow-hidden rounded-2xl border border-line bg-white transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
            >
              <div className="aspect-square overflow-hidden bg-primary-50">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={`Portrait of ${item.name}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl font-semibold text-primary">
                    {item.name?.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                  </div>
                )}
              </div>
              <div className="p-4">
                <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                <p className="mt-0.5 truncate text-xs font-medium text-primary">{item.speciality}</p>
                <p className={`mt-2 text-xs font-medium ${item.available ? "text-emerald-700" : "text-slate-500"}`}>
                  {item.available ? "Available" : "Unavailable"}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedDoctor;
