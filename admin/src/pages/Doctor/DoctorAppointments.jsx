import { Suspense, lazy, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import { apiError } from "../../context/api";
const VideoCallRoom = lazy(() => import("../../components/VideoCallRoom"));

const fmtDuration = (seconds) => `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

const statusClass = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold";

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

  useEffect(() => {
    if (dToken) getAppointments();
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

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return appointments.filter((item) => {
      const matches = !query || item.userData?.name?.toLowerCase().includes(query);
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

  if (callData) {
    return (
      <Suspense
        fallback={
          <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
            <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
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
          <h1 className="text-2xl font-bold tracking-tight text-ink">Appointments</h1>
          <p className="mt-1 text-sm text-muted">Start video consultations and update the status of each booking.</p>
        </div>
        <span className="rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-muted">
          {filtered.length} of {appointments.length}
        </span>
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <label htmlFor="doctor-appointment-search" className="sr-only">Search by patient name</label>
          <input
            id="doctor-appointment-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by patient name…"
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
            {appointments.length === 0 ? "Patient bookings will appear here." : "Try a different search or filter."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {filtered.map((item) => {
            const patient = item.userData || {};
            const busy = busyId === item._id;
            const history = historyMap[item._id] || [];
            return (
              <li key={item._id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {patient.image ? (
                      <img src={patient.image} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary" aria-hidden="true">
                        {patient.name?.[0]?.toUpperCase() || "P"}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{patient.name || "Patient"}</p>
                      <p className="truncate text-xs text-muted">
                        {calculateAge(patient.dob)} yrs · {slotDateFormat(item.slotDate)}, {item.slotTime} · {currency}{item.amount}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.cancelled ? (
                          <span className={`${statusClass} bg-red-50 text-red-700`}>Cancelled</span>
                        ) : item.isCompleted ? (
                          <span className={`${statusClass} bg-emerald-50 text-emerald-700`}>Completed</span>
                        ) : (
                          <span className={`${statusClass} bg-primary-50 text-primary`}>Upcoming</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                    {!item.cancelled && !item.isCompleted && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => startCall(item._id)}
                          className="btn-primary px-4 py-2 text-xs"
                        >
                          {busy ? "Starting…" : "Start video call"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(item._id, completeAppointment)}
                          className="btn-secondary px-4 py-2 text-xs"
                        >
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
                          className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => loadHistory(item._id)}
                      aria-expanded={openHistory === item._id}
                      className="btn-secondary px-4 py-2 text-xs"
                    >
                      {openHistory === item._id ? "Hide call history" : "Call history"}
                    </button>
                  </div>
                </div>

                {openHistory === item._id && (
                  <div className="border-t border-line bg-surface px-4 py-4 sm:px-5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Call history</h2>
                    {history.length === 0 ? (
                      <p className="mt-2 text-xs text-muted">No calls recorded for this appointment.</p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-2">
                        {history.map((call, index) => (
                          <li key={`${call.startedAt}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
                            <div>
                              <p className="text-xs font-medium text-ink">{new Date(call.startedAt).toLocaleString()}</p>
                              <p className="mt-0.5 text-[11px] text-muted">Initiated by {call.initiatedBy}</p>
                            </div>
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              {fmtDuration(call.duration)}
                            </span>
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
