import { useContext } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";

const TopDoctors = () => {
  const { doctors, doctorsLoading } = useContext(AppContext);
  const topDoctors = [...doctors]
    .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
    .slice(0, 8);

  return (
    <section className="py-16 sm:py-20" aria-labelledby="top-doctors-heading">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Top rated</p>
        <h2 id="top-doctors-heading" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Book appointments with top doctors
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          Explore specialists, compare fees and patient ratings, and pick the doctor
          who fits your needs.
        </p>
      </div>

      {doctorsLoading ? (
        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : topDoctors.length === 0 ? (
        <div className="card mt-12 px-6 py-12 text-center">
          <p className="text-base font-semibold text-ink">No doctors listed yet</p>
          <p className="mt-1 text-sm text-muted">
            New specialists are added by the care team. Please check back soon.
          </p>
        </div>
      ) : (
        <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {topDoctors.map((item) => (
            <li key={item._id}>
              <Link
                to={`/appointment/${item._id}`}
                className="group block h-full overflow-hidden rounded-2xl border border-line bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
              >
                <div className="relative aspect-square overflow-hidden bg-primary-50">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={`Portrait of ${item.name}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-3xl font-semibold text-primary">
                      {item.name?.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                    </div>
                  )}
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      item.available
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${item.available ? "bg-emerald-500" : "bg-slate-400"}`}
                      aria-hidden="true"
                    />
                    {item.available ? "Available" : "Unavailable"}
                  </span>
                </div>

                <div className="p-4">
                  <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                  <p className="mt-0.5 truncate text-xs font-medium text-primary">{item.speciality}</p>
                  {item.experience && <p className="mt-1 text-xs text-muted">{item.experience} experience</p>}
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-xs text-muted">
                      {item.averageRating > 0 ? `★ ${item.averageRating} (${item.totalReviews || 0})` : "No reviews yet"}
                    </span>
                    <span className="text-sm font-bold text-ink">₹{item.fees}</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex justify-center">
        <Link to="/doctors" className="btn-secondary px-7">
          View all doctors
        </Link>
      </div>
    </section>
  );
};

export default TopDoctors;
