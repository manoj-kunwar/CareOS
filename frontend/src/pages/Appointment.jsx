import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FaStar } from "react-icons/fa";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";
import RelatedDoctor from "../components/RelatedDoctor";
import ReviewSection from "../components/ReviewSection";

const DAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/** Build the next 7 days; each day carries its own date and its display label. */
const buildDays = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    date.setHours(0, 0, 0, 0);
    return {
      date,
      key: `${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}`,
      label: DAY_LABELS[date.getDay()],
      dayNumber: date.getDate(),
      isToday: offset === 0,
    };
  });
};

/** Half-hour slots between 10:00 and 21:00, formatted like the API stores them. */
const buildSlotsForDay = (date, now) => {
  const slots = [];
  const cursor = new Date(date);
  cursor.setHours(10, 0, 0, 0);
  const end = new Date(date);
  end.setHours(21, 0, 0, 0);

  while (cursor < end) {
    const time = cursor.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const isPast = cursor.getTime() <= now.getTime();
    slots.push({ time, isPast });
    cursor.setMinutes(cursor.getMinutes() + 30);
  }
  return slots;
};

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
      isBooked: taken.includes(slot.time),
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
      <div className="container-page py-20 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Not found</p>
        <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">We couldn&apos;t find that doctor</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
          The profile may have been removed. Browse the full directory to find another specialist.
        </p>
        <Link to="/doctors" className="btn-primary mt-6">
          Browse doctors
        </Link>
      </div>
    );
  }

  if (!docInfo) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="sr-only">Loading doctor profile…</span>
      </div>
    );
  }

  const address = [docInfo.address?.line1, docInfo.address?.line2].filter(Boolean).join(", ");

  return (
    <div className="bg-surface py-8 sm:py-12">
      <div className="container-page">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link to="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to="/doctors" className="hover:text-primary">Doctors</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-ink">{docInfo.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Doctor details */}
          <article className="card p-6 md:p-8 lg:col-span-2">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="w-full shrink-0 sm:w-60">
                {docInfo.image ? (
                  <img
                    src={docInfo.image}
                    alt={`Portrait of ${docInfo.name}`}
                    className="h-72 w-full rounded-2xl bg-primary-50 object-cover sm:h-64"
                  />
                ) : (
                  <div className="flex h-72 w-full items-center justify-center rounded-2xl bg-primary-50 text-4xl font-semibold text-primary sm:h-64">
                    {docInfo.name?.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{docInfo.name}</h1>
                  <img className="h-5 w-5 shrink-0" src={assets.verified_icon} alt="Verified doctor profile" />
                </div>

                <p className="mt-2 text-sm text-muted">
                  {docInfo.degree} · <span className="font-medium text-primary">{docInfo.speciality}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {docInfo.experience && (
                    <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary">
                      {docInfo.experience} experience
                    </span>
                  )}
                  {docInfo.averageRating > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-sm text-ink">
                      <FaStar className="text-amber-500" aria-hidden="true" />
                      <span className="font-semibold">{docInfo.averageRating}</span>
                      <span className="text-xs text-muted">({docInfo.totalReviews} reviews)</span>
                    </span>
                  )}
                </div>

                <div className="mt-6">
                  <h2 className="text-base font-semibold text-ink">About the doctor</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{docInfo.about}</p>
                </div>

                <p className="mt-6 text-base font-semibold text-ink">
                  Consultation fee:{" "}
                  <span className="text-primary">{currencySymbol}{docInfo.fees}</span>
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                      docInfo.available
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${docInfo.available ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden="true" />
                    {docInfo.available ? "Accepting appointments" : "Not accepting appointments"}
                  </span>
                  {address && (
                    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
                      {address}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* Booking card */}
          <aside className="card h-fit p-6 lg:sticky lg:top-24">
            <h2 className="text-xl font-bold text-ink">Book appointment</h2>

            {!docInfo.available ? (
              <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                This doctor is not accepting new appointments right now. Please choose another specialist.
              </p>
            ) : (
              <>
                <p className="mt-5 text-sm font-semibold text-ink">Select day</p>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Appointment day">
                  {days.map((day, index) => (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setSlotIndex(index)}
                      aria-pressed={slotIndex === index}
                      className={`min-w-[64px] rounded-2xl px-3 py-2.5 text-center text-sm font-semibold transition-colors ${
                        slotIndex === index
                          ? "bg-primary text-white"
                          : "border border-line bg-white text-muted hover:border-primary hover:text-primary"
                      }`}
                    >
                      <span className="block text-[11px]">{day.label}</span>
                      <span className="block text-base">{day.dayNumber}</span>
                    </button>
                  ))}
                </div>

                <p className="mt-6 text-sm font-semibold text-ink">Select time</p>
                {slots.every((slot) => slot.isBooked || slot.isPast) ? (
                  <p className="mt-3 rounded-xl bg-surface px-4 py-3 text-sm text-muted">
                    No free slots on this day. Please choose another day.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Appointment time">
                    {slots.map((slot) => {
                      const disabled = slot.isBooked || slot.isPast;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSlotTime(slot.time)}
                          aria-pressed={slotTime === slot.time}
                          className={`rounded-full px-2 py-2 text-xs font-medium transition-colors ${
                            slotTime === slot.time
                              ? "bg-primary text-white"
                              : disabled
                              ? "cursor-not-allowed border border-line bg-surface text-slate-400 line-through"
                              : "border border-line bg-white text-muted hover:border-primary hover:text-primary"
                          }`}
                        >
                          {slot.time.toLowerCase()}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={bookAppointment}
                  disabled={booking || !slotTime}
                  className="btn-primary mt-8 w-full py-3"
                >
                  {booking ? "Booking…" : token ? "Confirm appointment" : "Sign in to book"}
                </button>
                <p className="mt-3 text-center text-xs text-muted">
                  You can cancel free of charge from “My appointments” before your consultation.
                </p>
              </>
            )}
          </aside>
        </div>

        <ReviewSection doctorId={docId} onReviewChange={fetchDocInfo} />

        <div className="mt-12">
          <RelatedDoctor docId={docId} speciality={docInfo.speciality} />
        </div>
      </div>
    </div>
  );
};

export default Appointment;
