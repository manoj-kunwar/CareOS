import { Suspense, lazy, useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import {
  LuCalendarDays,
  LuChevronDown,
  LuClock,
  LuHistory,
  LuMapPin,
  LuPhoneOff,
  LuStar,
  LuStethoscope,
  LuVideo,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { formatSlotDate } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";
import StatusBadge from "../components/ui/StatusBadge";
import { formatCallDuration, getInitials } from "../utils/display";

const VideoCallRoom = lazy(() => import("../components/VideoCallRoom"));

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

  const summary = useMemo(() => {
    const counts = { upcoming: 0, completed: 0, cancelled: 0 };
    for (const item of appointments) {
      if (item.cancelled) counts.cancelled += 1;
      else if (item.isCompleted) counts.completed += 1;
      else counts.upcoming += 1;
    }
    return counts;
  }, [appointments]);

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
    toast.success(`Call ended — ${formatCallDuration(duration)}`);
    getUserAppointments();
  };

  if (callData) {
    return (
      <Suspense
        fallback={
          <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center bg-canvas">
            <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-primary/25 border-t-primary" />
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
    <div className="bg-canvas pb-16 pt-10 sm:pb-20 sm:pt-12">
      <div className="container-page max-w-4xl">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Your care</p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
              My appointments
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Join video consultations and manage your upcoming and past visits.
            </p>
          </div>

          {!loading && appointments.length > 0 && (
            <dl className="flex flex-wrap gap-2">
              {[
                { label: "Upcoming", value: summary.upcoming, tone: "badge-primary" },
                { label: "Completed", value: summary.completed, tone: "badge-success" },
                { label: "Cancelled", value: summary.cancelled, tone: "badge-danger" },
              ].map((item) => (
                <div key={item.label} className={`badge ${item.tone} !gap-1.5 !px-3 !py-1.5 !text-xs`}>
                  <dt className="font-medium opacity-80">{item.label}</dt>
                  <dd className="font-bold">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </header>

        {loading ? (
          <div role="status" aria-live="polite" className="mt-8 flex flex-col gap-4">
            <div className="skeleton h-44" aria-hidden="true" />
            <div className="skeleton h-44" aria-hidden="true" />
            <span className="sr-only">Loading appointments…</span>
          </div>
        ) : appointments.length === 0 ? (
          <div className="card mt-8 flex flex-col items-center px-6 py-16 text-center">
            <span className="icon-tile h-14 w-14 rounded-2xl" aria-hidden="true">
              <LuCalendarDays className="h-6 w-6" />
            </span>
            <h2 className="mt-5 font-display text-2xl font-medium tracking-tight text-ink">No appointments yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
              Find a specialist and book a time that works for you. Your appointments will appear here.
            </p>
            <Link to="/doctors" className="btn-primary mt-6">
              <LuStethoscope className="h-4 w-4" aria-hidden="true" />
              Find a doctor
            </Link>
          </div>
        ) : (
          <ul className="mt-8 flex flex-col gap-4">
            {appointments.map((item) => {
              const doc = item.docData || {};
              const closed = item.cancelled || item.isCompleted;
              const history = historyMap[item._id] || [];
              const historyOpen = openHistory === item._id;
              const address = [doc.address?.line1, doc.address?.line2].filter(Boolean).join(", ");

              return (
                <li key={item._id} className="card overflow-hidden transition-shadow duration-300 hover:shadow-lift">
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6">
                    <div className="flex min-w-0 flex-1 gap-4">
                      {doc.image ? (
                        <img
                          src={doc.image}
                          alt=""
                          className="h-20 w-20 shrink-0 rounded-2xl border border-line bg-primary-50 object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary-50 font-display text-xl font-semibold text-primary" aria-hidden="true">
                          {getInitials(doc.name)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-lg font-semibold tracking-tight text-ink">{doc.name || "Doctor"}</h2>
                          <StatusBadge appointment={item} />
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-primary">{doc.speciality}</p>

                        <dl className="mt-3 flex flex-col gap-1.5 text-xs text-muted">
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">Date and time</dt>
                            <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <dd>
                              <span className="font-medium text-ink">{formatSlotDate(item.slotDate) || item.slotDate}</span> · {item.slotTime}
                            </dd>
                          </div>
                          {address && (
                            <div className="flex items-start gap-2">
                              <dt className="sr-only">Location</dt>
                              <LuMapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <dd className="line-clamp-2">{address}</dd>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <dt className="sr-only">Fee</dt>
                            <LuStethoscope className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <dd>Fee: <span className="font-semibold text-ink">₹{item.amount}</span></dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:w-44 sm:flex-col">
                      {!closed && (
                        <>
                          <button
                            type="button"
                            onClick={() => startCall(item._id)}
                            disabled={actionId === item._id}
                            className="btn-primary w-full px-4 py-2 text-xs"
                          >
                            <LuVideo className="h-4 w-4" aria-hidden="true" />
                            {actionId === item._id ? "Starting…" : "Join video call"}
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelAppointment(item._id)}
                            disabled={actionId === item._id}
                            className="btn-danger w-full justify-center !py-2 !text-xs"
                          >
                            <LuPhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancel appointment
                          </button>
                        </>
                      )}
                      {item.isCompleted && !item.reviewed && (
                        <Link to={`/appointment/${item.docId}`} className="btn-secondary w-full px-4 py-2 text-xs">
                          <LuStar className="h-3.5 w-3.5" aria-hidden="true" />
                          Leave a review
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => loadHistory(item._id)}
                        aria-expanded={historyOpen}
                        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                          historyOpen
                            ? "border-primary-200 bg-primary-50 text-primary-700"
                            : "border-line bg-surface text-muted hover:bg-surface-2 hover:text-ink"
                        }`}
                      >
                        <LuHistory className="h-3.5 w-3.5" aria-hidden="true" />
                        {historyOpen ? "Hide call history" : "Call history"}
                        <LuChevronDown className={`h-3.5 w-3.5 transition-transform ${historyOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {historyOpen && (
                    <div className="border-t border-line bg-surface-2/50 px-5 py-4 sm:px-6">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Call history</h3>
                      {history.length === 0 ? (
                        <p className="mt-2 text-xs text-muted">No calls recorded for this appointment.</p>
                      ) : (
                        <ul className="mt-3 flex flex-col gap-2">
                          {history.map((call, index) => (
                            <li key={`${call.startedAt}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                              <div>
                                <p className="text-xs font-medium text-ink">
                                  {new Date(call.startedAt).toLocaleString()}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted">Initiated by {call.initiatedBy}</p>
                              </div>
                              <span className="badge badge-success">
                                {formatCallDuration(call.duration)}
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
