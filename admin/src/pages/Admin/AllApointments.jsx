import { useContext, useEffect, useMemo, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import StatusBadge from "../../components/StatusBadge";

const STATUS_FILTERS = ["all", "upcoming", "completed", "cancelled"];

const ListSkeleton = () => (
  <div className="mt-5 flex flex-col gap-3" aria-hidden="true">
    {[1, 2, 3].map((item) => (
      <div key={item} className="skeleton h-32" />
    ))}
  </div>
);

const AllApointments = () => {
  const { aToken, appointments, getAllAppointments, toggleAppointmentStatus, completeAppointment } =
    useContext(AdminContext);
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!aToken) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    Promise.resolve(getAllAppointments()).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [aToken, getAllAppointments]);

  const counts = useMemo(() => {
    const result = { all: appointments.length, upcoming: 0, completed: 0, cancelled: 0 };
    for (const item of appointments) {
      if (item.cancelled) result.cancelled += 1;
      else if (item.isCompleted) result.completed += 1;
      else result.upcoming += 1;
    }
    return result;
  }, [appointments]);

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
    try {
      await action(id);
    } finally {
      setBusyId("");
    }
  };

  const hasFilters = Boolean(search.trim() || status !== "all");

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Bookings</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Appointments</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Every booking across all doctors, newest first.</p>
        </div>
        <span className="badge badge-neutral !px-3.5 !py-1.5 !text-xs tabular-nums">
          {filtered.length} of {appointments.length}
        </span>
      </header>

      <div className="card mt-6 flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <label htmlFor="appointment-search" className="sr-only">Search appointments</label>
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
            <input
              id="appointment-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by patient or doctor…"
              className="input pl-11"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStatus(item)}
                aria-pressed={status === item}
                className={`chip btn-sm capitalize ${status === item ? "chip-active" : ""}`}
              >
                {item}
                <span
                  aria-hidden="true"
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                    status === item ? "bg-on-primary/15 text-on-primary" : "bg-surface-2 text-muted"
                  }`}
                >
                  {counts[item]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {hasFilters && !loading && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            <span>
              Showing <span className="font-semibold text-ink">{filtered.length}</span> of {appointments.length} bookings
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
              }}
              className="link text-xs"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {loading && appointments.length === 0 ? (
        <div role="status" aria-live="polite">
          <ListSkeleton />
          <span className="sr-only">Loading appointments…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
          <span className="icon-tile h-12 w-12" aria-hidden="true">
            <Icon name="calendar" className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-ink">No appointments found</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            {appointments.length === 0
              ? "Bookings will appear here as soon as patients book."
              : "Try a different search or status filter."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("all");
              }}
              className="btn-secondary mt-5"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {filtered.map((item) => {
            const patient = item.userData || {};
            const doctor = item.docData || {};
            const busy = busyId === item._id;
            const age = patient.dob ? calculateAge(patient.dob) : null;

            return (
              <li key={item._id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar src={patient.image} name={patient.name} fallback="P" className="h-11 w-11 rounded-xl" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Patient</p>
                        <p className="truncate text-sm font-semibold text-ink">{patient.name || "—"}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {age !== null && Number.isFinite(age) ? `${age} yrs · ` : ""}
                          {slotDateFormat(item.slotDate)}, {item.slotTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar src={doctor.image} name={doctor.name} fallback="D" className="h-11 w-11 rounded-xl" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                          Doctor · <span className="text-ink">{currency}{item.amount}</span>
                        </p>
                        <p className="truncate text-sm font-semibold text-ink">{doctor.name || "—"}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">{doctor.speciality}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 xl:justify-end">
                    <StatusBadge item={item} className="mr-1" />
                    {!item.cancelled && !item.isCompleted && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, completeAppointment)}
                          className="btn-primary btn-sm"
                        >
                          <Icon name="check" className="h-3.5 w-3.5" />
                          {busy ? "Saving…" : "Mark completed"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, toggleAppointmentStatus)}
                          className="btn-danger"
                        >
                          <Icon name="circle-x" className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </>
                    )}
                    {item.cancelled && !item.isCompleted && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(item._id, toggleAppointmentStatus)}
                        className="btn-secondary btn-sm"
                      >
                        <Icon name="refresh" className="h-3.5 w-3.5" />
                        {busy ? "Restoring…" : "Restore booking"}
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
