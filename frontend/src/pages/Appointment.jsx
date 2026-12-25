import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
  LuBadgeCheck,
  LuCalendarDays,
  LuChevronRight,
  LuClock,
  LuMapPin,
  LuShieldCheck,
  LuStar,
  LuStethoscope,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";
import RelatedDoctor from "../components/RelatedDoctor";
import ReviewSection from "../components/ReviewSection";
import { buildDays, buildSlotsForDay, isSlotTaken } from "../utils/slots";
import { formatAddress, getInitials } from "../utils/display";

const Appointment = () => {
  const { docId } = useParams();
  const navigate = useNavigate();
  const { doctors, currencySymbol, backendUrl, token, getDoctorsData } = useContext(AppContext);

  const [docInfo, setDocInfo] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [bookedSlots, setBookedSlots] = useState({});
  const [slotIndex, setSlotIndex] = useState(0);
  const [slotTime, setSlotTime] = useState("");
  const [booking, setBooking] = useState(false);

  const days = useMemo(() => buildDays(), []);

  usePageMeta({
    title: docInfo ? `Book an appointment with ${docInfo.name}` : "Book an appointment",
    description: docInfo
      ? `Consult ${docInfo.name}, ${docInfo.speciality}, online. View fees, patient reviews and pick an appointment time that works for you.`
      : "Choose a doctor and book an online appointment on CareOS.",
    path: `/appointment/${docId}`,
  });

  const fetchDocInfo = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/list`);
      if (data.success) {
        const match = data.doctors.find((doc) => doc._id === docId || doc.id === docId);
        if (match) {
          setDocInfo(match);
          setNotFound(false);
          return;
        }
      }
      // Fallback to the cached list in case the request failed quietly.
      const cached = doctors.find((doc) => doc._id === docId || doc.id === docId) || null;
      setDocInfo(cached);
      setNotFound(!cached);
    } catch {
      const cached = doctors.find((doc) => doc._id === docId || doc.id === docId) || null;
      setDocInfo(cached);
      setNotFound(!cached);
      if (!cached) toast.error("Could not load this doctor's profile.");
    }
  }, [backendUrl, docId, doctors]);

  const fetchBookedSlots = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/${docId}/slots`);
      if (data.success) setBookedSlots(data.slots_booked || {});
    } catch {
      // Without availability data every slot is still validated server-side.
    }
  }, [backendUrl, docId]);

  useEffect(() => {
    fetchDocInfo();
    fetchBookedSlots();
  }, [fetchDocInfo, fetchBookedSlots]);

  // Reset the chosen time whenever the day changes.
  useEffect(() => {
    setSlotTime("");
  }, [slotIndex]);

  const selectedDay = days[slotIndex];
  const slots = useMemo(() => {
    if (!selectedDay) return [];
    const now = new Date();
    const taken = bookedSlots[selectedDay.key] || [];
    return buildSlotsForDay(selectedDay.date, now).map((slot) => ({
      ...slot,
      // Legacy stored times ("07:30 PM", lower-case) still match their slot.
      isBooked: isSlotTaken(taken, slot.time),
    }));
  }, [selectedDay, bookedSlots]);

  const bookAppointment = async () => {
    if (!token) {
      toast.warn("Please sign in to book an appointment.");
      navigate("/login", { state: { from: `/appointment/${docId}` } });
      return;
    }
    if (!selectedDay) return;

    const chosen = slots.find((slot) => slot.time === slotTime);
    if (!chosen) {
      toast.warn("Please select a time slot first.");
      return;
    }
    if (chosen.isBooked || chosen.isPast) {
      toast.warn("That time is no longer available. Please pick another slot.");
      return;
    }

    setBooking(true);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/user/book-appointment`,
        { docId, slotDate: selectedDay.key, slotTime: chosen.time },
        { headers: { token } }
      );
      if (data.success) {
        toast.success(data.message || "Appointment booked");
        getDoctorsData({ silent: true });
        navigate("/my-appointments");
      } else {
        toast.error(data.message || "Could not book the appointment.");
      }
    } catch (error) {
      if (error?.response?.status === 409) {
        toast.error(error.response.data.message || "That slot has just been booked.");
        fetchBookedSlots();
        setSlotTime("");
      } else {
        toast.error(error?.response?.data?.message || "Could not book the appointment.");
      }
    } finally {
      setBooking(false);
    }
  };

  if (notFound) {
    return (
      <div className="bg-canvas py-20">
        <div className="container-page">
          <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
            <span className="icon-tile h-14 w-14 rounded-2xl" aria-hidden="true">
              <LuStethoscope className="h-6 w-6" />
            </span>
            <p className="eyebrow mt-5 justify-center">Not found</p>
            <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink">We couldn&apos;t find that doctor</h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">
              The profile may have been removed. Browse the full directory to find another specialist.
            </p>
            <Link to="/doctors" className="btn-primary mt-6">
              Browse doctors
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!docInfo) {
    return (
      <div role="status" aria-live="polite" className="bg-canvas py-10 sm:py-12">
        <div className="container-page grid gap-8 lg:grid-cols-3">
          <div className="skeleton h-[28rem] lg:col-span-2" />
          <div className="skeleton h-[28rem]" />
          <span className="sr-only">Loading doctor profile…</span>
        </div>
      </div>
    );
  }

  const address = formatAddress(docInfo.address);
  const selectedSlot = slots.find((slot) => slot.time === slotTime);
  const availableCount = slots.filter((slot) => !slot.isBooked && !slot.isPast).length;

  return (
    <div className="bg-canvas py-8 sm:py-12">
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <li><Link to="/" className="transition-colors hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><LuChevronRight className="h-3.5 w-3.5" /></li>
            <li><Link to="/doctors" className="transition-colors hover:text-primary">Doctors</Link></li>
            <li aria-hidden="true"><LuChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">{docInfo.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Doctor details */}
          <article className="card overflow-hidden lg:col-span-2">
            <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgb(var(--hero-glow-a)),transparent_65%)]"
              />
              <div className="relative w-full shrink-0 sm:w-56">
                {docInfo.image ? (
                  <img
                    src={docInfo.image}
                    alt={`Portrait of ${docInfo.name}`}
                    className="h-72 w-full rounded-[1.5rem] border border-line bg-primary-50 object-cover object-top sm:h-[17rem]"
                  />
                ) : (
                  <div className="flex h-72 w-full items-center justify-center rounded-[1.5rem] border border-line bg-primary-50 font-display text-5xl font-semibold text-primary sm:h-[17rem]" aria-hidden="true">
                    {getInitials(docInfo.name)}
                  </div>
                )}
              </div>

              <div className="relative min-w-0 flex-1">
                <p className="eyebrow">{docInfo.speciality}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">{docInfo.name}</h1>
                  <LuBadgeCheck className="h-6 w-6 shrink-0 text-primary" aria-label="Verified doctor profile" />
                </div>

                <p className="mt-2 text-sm text-muted">
                  {docInfo.degree} <span className="mx-1 text-line-strong" aria-hidden="true">·</span>
                  <span className="font-medium text-primary">{docInfo.speciality}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {docInfo.experience && (
                    <span className="badge badge-neutral">
                      <LuStethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                      {docInfo.experience} experience
                    </span>
                  )}
                  {docInfo.averageRating > 0 && (
                    <span className="badge badge-warn">
                      <LuStar className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {docInfo.averageRating}
                      <span className="font-normal opacity-80">({docInfo.totalReviews} reviews)</span>
                    </span>
                  )}
                </div>

                <div className="mt-6 rounded-2xl border border-line bg-surface-2/60 p-4">
                  <h2 className="text-sm font-semibold text-ink">About the doctor</h2>
                  <p className="mt-1.5 text-sm leading-6 text-muted">{docInfo.about}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Consultation fee</p>
                    <p className="mt-1 font-display text-3xl font-medium leading-none tracking-tight text-ink">
                      {currencySymbol}{docInfo.fees}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`badge ${docInfo.available ? "badge-success" : "badge-danger"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${docInfo.available ? "bg-success" : "bg-danger"}`} aria-hidden="true" />
                      {docInfo.available ? "Accepting appointments" : "Not accepting appointments"}
                    </span>
                    {address && (
                      <span className="badge badge-neutral max-w-full normal-case tracking-normal">
                        <LuMapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{address}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Booking card */}
          <aside className="card h-fit overflow-hidden lg:sticky lg:top-24">
            <div className="border-b border-line bg-surface-2/60 px-6 py-5">
              <h2 className="flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-ink">
                <LuCalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
                Book appointment
              </h2>
              <p className="mt-1 text-xs text-muted">Pick a day and a free time slot that suits you.</p>
            </div>

            <div className="p-6">
              {!docInfo.available ? (
                <p className="alert alert-danger">
                  This doctor is not accepting new appointments right now. Please choose another specialist.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">Select day</p>
                    <span className="text-[11px] font-medium text-muted">{days.length} days</span>
                  </div>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Appointment day">
                    {days.map((day, index) => (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => setSlotIndex(index)}
                        aria-pressed={slotIndex === index}
                        className={`min-w-[4.25rem] rounded-2xl border px-3 py-2.5 text-center transition-all duration-200 ${
                          slotIndex === index
                            ? "border-primary bg-primary text-on-primary shadow-[0_10px_20px_-12px_rgb(var(--primary)/0.9)]"
                            : "border-line bg-surface text-muted hover:border-primary/50 hover:text-ink"
                        }`}
                      >
                        <span className="block text-[11px] font-medium uppercase tracking-wide opacity-80">{day.label}</span>
                        <span className="mt-0.5 block text-lg font-semibold leading-none">{day.dayNumber}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink">Select time</p>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
                      <LuClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {availableCount} free
                    </span>
                  </div>

                  {slots.every((slot) => slot.isBooked || slot.isPast) ? (
                    <p className="alert alert-warn mt-3">
                      No free slots on this day. Please choose another day.
                    </p>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Appointment time">
                      {slots.map((slot) => {
                        const disabled = slot.isBooked || slot.isPast;
                        const selected = slotTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={disabled}
                            onClick={() => setSlotTime(slot.time)}
                            aria-pressed={selected}
                            className={`rounded-full border px-2 py-2 text-xs font-medium transition-all duration-150 ${
                              selected
                                ? "border-primary bg-primary text-on-primary"
                                : disabled
                                ? "cursor-not-allowed border-line bg-surface-2 text-muted/50 line-through"
                                : "border-line bg-surface text-muted hover:border-primary/60 hover:text-primary"
                            }`}
                          >
                            {slot.time.toLowerCase()}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {selectedSlot && selectedDay && (
                    <div className="mt-5 rounded-2xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-700">Your selection</p>
                      <p className="mt-1 font-semibold text-ink">
                        {selectedDay.label} {selectedDay.dayNumber} · {selectedSlot.time}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={bookAppointment}
                    disabled={booking || !slotTime}
                    className="btn-primary mt-6 w-full py-3"
                  >
                    {booking ? "Booking…" : token ? "Confirm appointment" : "Sign in to book"}
                  </button>
                  <p className="mt-3 flex items-start gap-1.5 text-xs leading-5 text-muted">
                    <LuShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    You can cancel free of charge from “My appointments” before your consultation.
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>

        <ReviewSection doctorId={docId} onReviewChange={fetchDocInfo} />

        <div className="mt-14">
          <RelatedDoctor docId={docId} speciality={docInfo.speciality} />
        </div>
      </div>
    </div>
  );
};

export default Appointment;
