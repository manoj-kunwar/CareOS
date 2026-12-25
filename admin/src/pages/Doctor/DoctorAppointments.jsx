import { Suspense, lazy, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import { apiError } from "../../context/api";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import StatusBadge from "../../components/StatusBadge";

const VideoCallRoom = lazy(() => import("../../components/VideoCallRoom"));

const fmtDuration = (seconds) => `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

const STATUS_FILTERS = ["all", "upcoming", "completed", "cancelled"];

const ListSkeleton = () => (
  <div className="mt-5 flex flex-col gap-3" aria-hidden="true">
    {[1, 2, 3].map((item) => (
      <div key={item} className="skeleton h-36" />
    ))}
  </div>
);

const DoctorAppointments = () => {
  const {
    dToken,
    appointments,
    getAppointments,
    completeAppointment,
    cancelAppointment,
    backendUrl,
  } = useContext(DoctorContext);
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext);

  const [callData, setCallData] = useState(null);
  const [historyMap, setHistoryMap] = useState({});
  const [openHistory, setOpenHistory] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!dToken) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    Promise.resolve(getAppointments()).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [dToken, getAppointments]);

  const startCall = async (appointmentId) => {
    setBusyId(appointmentId);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/video/token/doctor`,
        { appointmentId },
        { headers: { dtoken: dToken } }
      );
      if (data.success) setCallData(data);
      else toast.error(data.message || "Could not start the video call.");
    } catch (error) {
      toast.error(apiError(error, "Could not start the video call."));
    } finally {
      setBusyId("");
    }
  };

  const loadHistory = async (appointmentId) => {
    if (openHistory === appointmentId) {
      setOpenHistory(null);
      return;
    }
    try {
      const { data } = await axios.get(`${backendUrl}/api/video/history/${appointmentId}`, {
        headers: { dtoken: dToken },
      });
      if (data.success) {
        setHistoryMap((previous) => ({ ...previous, [appointmentId]: data.callHistory || [] }));
        setOpenHistory(appointmentId);
      }
    } catch (error) {
      toast.error(apiError(error, "Could not load call history."));
    }
  };

  const handleCallEnd = ({ duration }) => {
    setCallData(null);
    toast.success(`Call ended — ${fmtDuration(duration)}`);
    getAppointments();
  };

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
        item.userData?.email?.toLowerCase().includes(query);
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

  if (callData) {
    return (
      <Suspense
        fallback={
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[60vh] flex-col items-center justify-center gap-3"
          >
            <span
              className="h-9 w-9 animate-spin rounded-full border-[3px] border-primary/25 border-t-primary"
              aria-hidden="true"
            />
            <span className="sr-only">Starting video call…</span>
          </div>
        }
      >
        <VideoCallRoom
          tokenData={callData}
          role="doctor"
          backendUrl={backendUrl}
          authToken={dToken}
          onEnd={handleCallEnd}
        />
      </Suspense>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Schedule</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Appointments</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Start video consultations and update the status of each booking.
          </p>
        </div>
        <span className="badge badge-neutral !px-3.5 !py-1.5 !text-xs tabular-nums">
          {filtered.length} of {appointments.length}
        </span>
      </header>

      <div className="card mt-6 flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <label htmlFor="doctor-appointment-search" className="sr-only">Search by patient name</label>
            <Icon
              name="search"
              className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
            />
            <input
              id="doctor-appointment-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by patient name…"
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
              ? "Patient bookings will appear here as soon as they schedule a consultation."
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
            const busy = busyId === item._id;
            const history = historyMap[item._id] || [];
            const isOpen = !item.cancelled && !item.isCompleted;
            const age = patient.dob ? calculateAge(patient.dob) : null;
            const historyOpen = openHistory === item._id;

            return (
              <li key={item._id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <Avatar
                      src={patient.image}
                      name={patient.name}
                      fallback="P"
                      className="h-12 w-12 rounded-2xl"
                      textClass="text-sm"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[15px] font-semibold tracking-tight text-ink">
                          {patient.name || "Patient"}
                        </p>
                        <StatusBadge item={item} />
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon name="calendar" className="h-3.5 w-3.5 shrink-0" />
                          {slotDateFormat(item.slotDate)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon name="clock" className="h-3.5 w-3.5 shrink-0" />
                          {item.slotTime}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-ink tabular-nums">
                          {currency}
                          {item.amount}
                        </span>
                      </p>
                      {(age !== null || patient.email) && (
                        <p className="mt-1 truncate text-xs text-muted">
                          {age !== null && Number.isFinite(age) ? `${age} yrs` : null}
                          {age !== null && Number.isFinite(age) && patient.email ? " · " : null}
                          {patient.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 xl:justify-end">
                    {isOpen && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => startCall(item._id)}
                          className="btn-primary btn-sm"
                        >
                          <Icon name="video" className="h-3.5 w-3.5" />
                          {busy ? "Starting…" : "Start video call"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, completeAppointment)}
                          className="btn-secondary btn-sm"
                        >
                          <Icon name="check" className="h-3.5 w-3.5" />
                          Mark completed
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm("Cancel this appointment? The slot will be released.")) {
                              runAction(item._id, cancelAppointment);
                            }
                          }}
                          className="btn-danger"
                        >
                          <Icon name="circle-x" className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => loadHistory(item._id)}
                      aria-expanded={historyOpen}
                      className="btn-ghost btn-sm"
                    >
                      <Icon name="history" className="h-3.5 w-3.5" />
                      {historyOpen ? "Hide call history" : "Call history"}
                    </button>
                  </div>
                </div>

                {historyOpen && (
                  <div className="border-t border-line bg-surface-2/50 px-4 py-4 sm:px-5">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Call history</h2>
                    {history.length === 0 ? (
                      <p className="mt-2 text-xs leading-5 text-muted">
                        No calls recorded for this appointment.
                      </p>
                    ) : (
                      <ul className="mt-2.5 flex flex-col gap-2">
                        {history.map((call, index) => (
                          <li
                            key={`${call.startedAt}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700"
                                aria-hidden="true"
                              >
                                <Icon name="video" className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-ink">
                                  {new Date(call.startedAt).toLocaleString()}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted">Initiated by {call.initiatedBy}</p>
                              </div>
                            </div>
                            <span className="badge badge-success tabular-nums">{fmtDuration(call.duration)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default DoctorAppointments;
