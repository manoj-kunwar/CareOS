import { useContext, useEffect, useMemo, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";

const badgeClass = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold";

const StatusBadge = ({ item }) => {
  if (item.cancelled) return <span className={`${badgeClass} bg-red-50 text-red-700`}>Cancelled</span>;
  if (item.isCompleted) return <span className={`${badgeClass} bg-emerald-50 text-emerald-700`}>Completed</span>;
  return <span className={`${badgeClass} bg-primary-50 text-primary`}>Upcoming</span>;
};

const AllApointments = () => {
  const { aToken, appointments, getAllAppointments, toggleAppointmentStatus, completeAppointment } =
    useContext(AdminContext);
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    if (aToken) getAllAppointments();
  }, [aToken, getAllAppointments]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return appointments.filter((item) => {
      const matches =
        !query ||
        item.userData?.name?.toLowerCase().includes(query) ||
        item.docData?.name?.toLowerCase().includes(query);
      const state =
        status === "all" ||
        (status === "upcoming" && !item.cancelled && !item.isCompleted) ||
        (status === "completed" && item.isCompleted) ||
        (status === "cancelled" && item.cancelled);
      return matches && state;
    });
  }, [appointments, search, status]);

  const runAction = async (id, action) => {
    setBusyId(id);
    await action(id);
    setBusyId("");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Appointments</h1>
          <p className="mt-1 text-sm text-muted">Every booking across all doctors, newest first.</p>
        </div>
        <span className="rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-muted">
          {filtered.length} of {appointments.length}
        </span>
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <label htmlFor="appointment-search" className="sr-only">Search appointments</label>
          <input
            id="appointment-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by patient or doctor…"
            className="input"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {["all", "upcoming", "completed", "cancelled"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setStatus(item)}
              aria-pressed={status === item}
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                status === item
                  ? "bg-primary text-white"
                  : "border border-line bg-white text-muted hover:border-primary hover:text-primary"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <p className="text-base font-semibold text-ink">No appointments found</p>
          <p className="mt-1 text-sm text-muted">
            {appointments.length === 0 ? "Bookings will appear here as soon as patients book." : "Try a different search or status filter."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {filtered.map((item) => {
            const patient = item.userData || {};
            const doctor = item.docData || {};
            const busy = busyId === item._id;
            return (
              <li key={item._id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
                    <div className="flex min-w-0 items-center gap-3">
                      {patient.image ? (
                        <img src={patient.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary" aria-hidden="true">
                          {patient.name?.[0]?.toUpperCase() || "P"}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-muted">Patient</p>
                        <p className="truncate text-sm font-semibold text-ink">{patient.name || "—"}</p>
                        <p className="text-xs text-muted">
                          {calculateAge(patient.dob)} yrs · {slotDateFormat(item.slotDate)}, {item.slotTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                      {doctor.image ? (
                        <img src={doctor.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary" aria-hidden="true">
                          {doctor.name?.[0]?.toUpperCase() || "D"}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-muted">Doctor · {currency}{item.amount}</p>
                        <p className="truncate text-sm font-semibold text-ink">{doctor.name || "—"}</p>
                        <p className="truncate text-xs text-muted">{doctor.speciality}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                    <StatusBadge item={item} />
                    {!item.cancelled && !item.isCompleted && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, completeAppointment)}
                          className="btn-primary px-4 py-2 text-xs"
                        >
                          Mark completed
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, toggleAppointmentStatus)}
                          className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {item.cancelled && !item.isCompleted && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(item._id, toggleAppointmentStatus)}
                        className="btn-secondary px-4 py-2 text-xs"
                      >
                        Restore booking
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AllApointments;
