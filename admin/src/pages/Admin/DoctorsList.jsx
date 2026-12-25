import { useContext, useEffect, useMemo, useState } from "react";
import { AdminContext } from "../../context/AdminContext";

const DoctorsList = () => {
  const { doctors, aToken, getAllDoctors, changeAvailability } = useContext(AdminContext);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (aToken) getAllDoctors();
  }, [aToken, getAllDoctors]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter(
      (doctor) =>
        doctor.name?.toLowerCase().includes(query) || doctor.speciality?.toLowerCase().includes(query)
    );
  }, [doctors, search]);

  const onToggle = async (id) => {
    setBusyId(id);
    await changeAvailability(id);
    setBusyId("");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Doctors</h1>
          <p className="mt-1 text-sm text-muted">Toggle availability to control whether a doctor can receive new bookings.</p>
        </div>
        <span className="rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-muted">
          {filtered.length} of {doctors.length}
        </span>
      </header>

      <div className="mt-6 max-w-md">
        <label htmlFor="doctor-admin-search" className="sr-only">Search doctors</label>
        <input
          id="doctor-admin-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or speciality…"
          className="input"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <p className="text-base font-semibold text-ink">No doctors found</p>
          <p className="mt-1 text-sm text-muted">
            {doctors.length === 0 ? "Add a doctor to get started." : "Try a different search."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <li key={item._id} className="card flex h-full flex-col overflow-hidden">
              <div className="aspect-[4/3] overflow-hidden bg-primary-50">
                {item.image ? (
                  <img src={item.image} alt={`Portrait of ${item.name}`} loading="lazy" className="h-full w-full object-cover object-top" />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl font-semibold text-primary">
                    {item.name?.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="truncate text-sm font-semibold text-ink">{item.name}</h2>
                <p className="mt-0.5 truncate text-xs font-medium text-primary">{item.speciality}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{item.degree}</p>
                <p className="mt-1 text-xs text-muted">{item.experience} experience · ₹{item.fees}</p>

                <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                  <span className={`text-xs font-semibold ${item.available ? "text-emerald-700" : "text-slate-500"}`}>
                    {item.available ? "Available" : "Unavailable"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(item.available)}
                    aria-label={`Toggle availability for ${item.name}`}
                    disabled={busyId === item._id}
                    onClick={() => onToggle(item._id)}
                    className={`relative h-5 w-10 rounded-full transition-colors disabled:opacity-60 ${
                      item.available ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        item.available ? "translate-x-5" : "translate-x-0"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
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
