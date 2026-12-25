import { Suspense, lazy, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { formatSlotDate } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";
const VideoCallRoom = lazy(() => import("../components/VideoCallRoom"));

const fmtDuration = (seconds) => `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).map((part) => part[0]).join("").toUpperCase().slice(0, 2) || "P";

const StatusBadge = ({ appointment }) => {
  if (appointment.cancelled) {
    return <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700"><span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />Cancelled</span>;
  }
  if (appointment.isCompleted) {
    return <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />Completed</span>;
  }
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />Upcoming</span>;
};

const MyAppointments = () => {
  const { backendUrl, token, getDoctorsData } = useContext(AppContext);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [callData, setCallData] = useState(null);
  const [historyMap, setHistoryMap] = useState({});
  const [openHistory, setOpenHistory] = useState(null);

  usePageMeta({
    title: "My appointments",
    description: "View upcoming and past CareOS appointments, join video consultations and review call history.",
    path: "/my-appointments",
    noindex: true,
  });

  const getUserAppointments = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/appointments`, { headers: { token } });
      if (data.success) setAppointments([...(data.appointments || [])].reverse());
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not load your appointments.");
    } finally {
      setLoading(false);
    }
  }, [backendUrl, token]);

  useEffect(() => {
    if (token) getUserAppointments();
  }, [token, getUserAppointments]);

  const cancelAppointment = async (id) => {
    if (!window.confirm("Cancel this appointment? The time slot will be released for other patients.")) return;
    setActionId(id);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/cancel-appointment`,
        { appointmentId: id },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message || "Appointment cancelled");
        await getUserAppointments();
        getDoctorsData({ silent: true });
      } else {
        toast.error(data.message || "Could not cancel the appointment.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not cancel the appointment.");
    } finally {
      setActionId("");
    }
  };

  const startCall = async (appointmentId) => {
    setActionId(appointmentId);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/video/token/user`,
        { appointmentId },
        { headers: { token } }
      );
      if (data.success) setCallData(data);
      else toast.error(data.message || "Could not start the video call.");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not start the video call.");
    } finally {
      setActionId("");
    }
  };

  const loadHistory = async (appointmentId) => {
    if (openHistory === appointmentId) {
      setOpenHistory(null);
      return;
    }
    try {
      const { data } = await axios.get(`${backendUrl}/api/video/history/${appointmentId}`, {
        headers: { token },
      });
      if (data.success) {
        setHistoryMap((previous) => ({ ...previous, [appointmentId]: data.callHistory || [] }));
        setOpenHistory(appointmentId);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not load call history.");
    }
  };

  const handleCallEnd = ({ duration }) => {
    setCallData(null);
    toast.success(`Call ended — ${fmtDuration(duration)}`);
    getUserAppointments();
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
          role="patient"
          backendUrl={backendUrl}
          authToken={token}
          onEnd={handleCallEnd}
        />
      </Suspense>
    );
  }

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page max-w-4xl">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My appointments</h1>
          <p className="mt-1 text-sm text-muted">Join video consultations and manage your upcoming and past visits.</p>
        </header>

        {loading ? (
          <div role="status" aria-live="polite" className="mt-8 flex flex-col gap-3">
            <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" aria-hidden="true" />
            <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" aria-hidden="true" />
            <span className="sr-only">Loading appointments…</span>
          </div>
        ) : appointments.length === 0 ? (
          <div className="card mt-8 px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-ink">No appointments yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
              Find a specialist and book a time that works for you. Your appointments will appear here.
            </p>
            <Link to="/doctors" className="btn-primary mt-6">Find a doctor</Link>
          </div>
        ) : (
          <ul className="mt-8 flex flex-col gap-4">
            {appointments.map((item) => {
              const doc = item.docData || {};
              const closed = item.cancelled || item.isCompleted;
              const history = historyMap[item._id] || [];
              return (
                <li key={item._id} className="card overflow-hidden">
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 flex-1 gap-4">
                      {doc.image ? (
                        <img src={doc.image} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-primary-50 object-cover" />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-lg font-semibold text-primary" aria-hidden="true">
                          {getInitials(doc.name)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-ink">{doc.name || "Doctor"}</h2>
                        <p className="mt-0.5 text-sm font-medium text-primary">{doc.speciality}</p>
                        <div className="mt-2 flex flex-col gap-1 text-xs text-muted">
                          {doc.address?.line1 && (
                            <span>{doc.address.line1}{doc.address.line2 ? `, ${doc.address.line2}` : ""}</span>
                          )}
                          <span>{formatSlotDate(item.slotDate) || item.slotDate} · {item.slotTime}</span>
                          <span>Fee: ₹{item.amount}</span>
                        </div>
                        <div className="mt-3"><StatusBadge appointment={item} /></div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:w-40">
                      {!closed && (
                        <>
                          <button
                            type="button"
                            onClick={() => startCall(item._id)}
                            disabled={actionId === item._id}
                            className="btn-primary w-full px-4 py-2 text-xs"
                          >
                            {actionId === item._id ? "Starting…" : "Join video call"}
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelAppointment(item._id)}
                            disabled={actionId === item._id}
                            className="inline-flex w-full items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                          >
                            Cancel appointment
                          </button>
                        </>
                      )}
                      {item.isCompleted && !item.reviewed && (
                        <Link to={`/appointment/${item.docId}`} className="btn-secondary w-full px-4 py-2 text-xs">
                          Leave a review
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => loadHistory(item._id)}
                        aria-expanded={openHistory === item._id}
                        className={`inline-flex w-full items-center justify-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                          openHistory === item._id
                            ? "border-primary-200 bg-primary-50 text-primary"
                            : "border-line bg-white text-muted hover:bg-slate-50"
                        }`}
                      >
                        {openHistory === item._id ? "Hide call history" : "Call history"}
                      </button>
                    </div>
                  </div>

                  {openHistory === item._id && (
                    <div className="border-t border-line bg-surface px-5 py-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Call history</h3>
                      {history.length === 0 ? (
                        <p className="mt-2 text-xs text-muted">No calls recorded for this appointment.</p>
                      ) : (
                        <ul className="mt-2 flex flex-col gap-2">
                          {history.map((call, index) => (
                            <li key={`${call.startedAt}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
                              <div>
                                <p className="text-xs font-medium text-ink">
                                  {new Date(call.startedAt).toLocaleString()}
                                </p>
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
    </div>
  );
};

export default MyAppointments;
