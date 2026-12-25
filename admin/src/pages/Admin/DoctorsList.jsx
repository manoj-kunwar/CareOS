import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminContext } from "../../context/AdminContext";
import Icon from "../../components/Icon";

const DoctorsList = () => {
  const { doctors, aToken, getAllDoctors, changeAvailability } = useContext(AdminContext);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!aToken) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    Promise.resolve(getAllDoctors()).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [aToken, getAllDoctors]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter(
      (doctor) =>
        doctor.name?.toLowerCase().includes(query) ||
        doctor.speciality?.toLowerCase().includes(query) ||
        doctor.degree?.toLowerCase().includes(query)
    );
  }, [doctors, search]);

  const onToggle = async (id) => {
    setBusyId(id);
    try {
      await changeAvailability(id);
    } finally {
      setBusyId("");
    }
  };

  const availableCount = useMemo(() => doctors.filter((item) => item.available).length, [doctors]);

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Directory</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Doctors</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Toggle availability to control whether a doctor can receive new bookings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-neutral !px-3.5 !py-1.5 !text-xs tabular-nums">
            {filtered.length} of {doctors.length}
          </span>
          <Link to="/add-doctor" className="btn-primary btn-sm">
            <Icon name="plus" className="h-3.5 w-3.5" />
            Add doctor
          </Link>
        </div>
      </header>

      <div className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <label htmlFor="doctor-admin-search" className="sr-only">Search doctors</label>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
          <input
            id="doctor-admin-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, speciality or degree…"
            className="input pl-11"
          />
        </div>
        {!loading && doctors.length > 0 && (
          <p className="text-xs text-muted sm:text-right">
            <span className="font-semibold text-success">{availableCount}</span> accepting bookings
            <span className="mx-1.5 text-line-strong" aria-hidden="true">·</span>
            <span className="font-semibold text-ink">{doctors.length - availableCount}</span> unavailable
          </p>
        )}
      </div>

      {loading && doctors.length === 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" role="status" aria-live="polite">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-[23rem]" aria-hidden="true" />
          ))}
          <span className="sr-only">Loading doctors…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
          <span className="icon-tile h-12 w-12" aria-hidden="true">
            <Icon name="stethoscope" className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-ink">No doctors found</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            {doctors.length === 0 ? "Add a doctor to get started." : "Try a different search."}
          </p>
          {doctors.length === 0 ? (
            <Link to="/add-doctor" className="btn-primary mt-5">
              <Icon name="plus" className="h-4 w-4" />
              Add a doctor
            </Link>
          ) : (
            <button type="button" onClick={() => setSearch("")} className="btn-secondary mt-5">
              Clear search
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((item) => (
            <li key={item._id} className="card flex h-full min-w-0 flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
              <div className="relative aspect-[4/3] overflow-hidden bg-primary-50">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={`Portrait of ${item.name}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-display text-4xl font-semibold text-primary" aria-hidden="true">
                    {item.name?.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "D"}
                  </div>
                )}
                <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-[#08100f]/70 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  ₹{item.fees}
                </span>
                {item.averageRating > 0 && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
                    <Icon name="star" className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {item.averageRating}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink">{item.name}</h2>
                  <p className="mt-0.5 truncate text-xs font-medium text-primary">{item.speciality}</p>
                </div>
                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-muted">{item.degree}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="clock" className="h-3.5 w-3.5 shrink-0" />
                    {item.experience} experience
                  </span>
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${item.available ? "text-success" : "text-muted"}`}>
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.available ? "bg-success" : "bg-muted/50"}`} aria-hidden="true" />
                      {item.available ? "Available" : "Unavailable"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(item.available)}
                      aria-label={`Toggle availability for ${item.name}`}
                      disabled={busyId === item._id}
                      onClick={() => onToggle(item._id)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-60 ${
                        item.available ? "bg-primary" : "bg-line-strong"
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                          item.available ? "translate-x-5" : "translate-x-0"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DoctorsList;
