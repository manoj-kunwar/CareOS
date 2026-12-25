import { createElement, useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuCalendarCheck,
  LuSearch,
  LuShieldCheck,
  LuStethoscope,
  LuUserRoundCheck,
  LuVideo,
} from "react-icons/lu";
import { assets, specialities } from "../assets/assets";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";

const quickSpecialities = ["Cardiologist", "Dermatologist", "Neurologist", "Pediatricians"];

const Header = () => {
  const { token, userData, doctors, doctorsLoading } = useContext(AppContext);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  usePageMeta({
    title: "Book online doctor appointments and video consultations",
    description:
      "Find a specialist, pick a time that suits you and book an appointment in minutes. CareOS keeps your appointments, messages and doctor reviews in one place.",
    path: "/",
  });

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      navigate("/doctors");
      return;
    }

    const matched = specialities.find((item) =>
      item.toLowerCase().includes(query.toLowerCase())
    );

    if (matched) {
      navigate(`/doctors/${encodeURIComponent(matched)}`);
    } else {
      navigate(`/doctors?search=${encodeURIComponent(query)}`);
    }
  };

  const stats = [
    { icon: LuUserRoundCheck, value: doctorsLoading ? "…" : doctors.length, label: "Specialists listed" },
    { icon: LuStethoscope, value: specialities.length, label: "Specialities covered" },
    { icon: LuCalendarCheck, value: "Online", label: "Booking, any time" },
    { icon: LuVideo, value: "Video", label: "Consultations" },
  ];

  const featured = !doctorsLoading ? doctors.find((doctor) => doctor.available && doctor.image) : null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-canvas">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgb(var(--hero-glow-a)),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgb(var(--hero-glow-b)),transparent_65%)]"
        />

        <div className="container-page relative grid items-center gap-12 pb-14 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-20 lg:pt-20">
          <div className="flex flex-col items-start">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted shadow-sm">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              Online doctor appointments
            </p>

            <h1 className="mt-6 font-display text-[2.65rem] font-medium leading-[1.04] tracking-[-0.02em] text-ink sm:text-6xl">
              Find the right doctor.
              <span className="mt-1 block italic text-primary">Book in minutes.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-[17px]">
              Browse verified specialists, choose a time that works for you and manage
              every consultation from one calm, simple place. New patients can
              create an account in seconds.
            </p>

            <form onSubmit={handleSearch} role="search" className="mt-8 w-full max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search doctors by name, speciality or symptom
              </label>
              <div className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4 shadow-card transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 sm:pl-5">
                <LuSearch className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search speciality, doctor or symptom"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                />
                <button type="submit" className="btn-primary shrink-0 px-5 py-2.5">
                  Search
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted">Popular:</span>
                {quickSpecialities.map((item) => (
                  <Link
                    key={item}
                    to={`/doctors/${encodeURIComponent(item)}`}
                    className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {item}
                  </Link>
                ))}
              </div>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {token && userData ? (
                <Link to="/doctors" className="btn-primary btn-lg">
                  Book an appointment
                  <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <>
                  <Link to="/login" state={{ mode: "Sign Up" }} className="btn-primary btn-lg">
                    Create account
                    <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/doctors" className="btn-secondary btn-lg">
                    Browse doctors
                  </Link>
                </>
              )}
            </div>

            <p className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-muted">
              <LuShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              Verified profiles, transparent fees and secure video consultations.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="surface-grid relative overflow-hidden rounded-[2.25rem] border border-line bg-surface p-5 shadow-card sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-primary-50 to-transparent"
              />
              <img
                src={assets.header_img}
                alt="Illustration of a doctor ready for an online consultation"
                width="734"
                height="596"
                fetchPriority="high"
                className="relative h-auto w-full select-none object-contain"
              />
            </div>

            {featured && (
              <Link
                to={`/appointment/${featured._id}`}
                className="absolute -bottom-5 left-4 right-4 flex items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-lift backdrop-blur sm:left-auto sm:right-6 sm:w-72"
              >
                {featured.image ? (
                  <img src={featured.image} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-primary-50 object-cover" />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-bold text-primary" aria-hidden="true">
                    {featured.name?.[0] || "D"}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{featured.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {featured.speciality} · ₹{featured.fees}
                  </span>
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700" aria-hidden="true">
                  <LuArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section aria-label="CareOS at a glance" className="border-b border-line bg-surface">
        <div className="container-page grid grid-cols-2 gap-x-6 gap-y-8 py-9 md:grid-cols-4 md:py-10">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex items-center gap-3.5">
              <span className="icon-tile" aria-hidden="true">
                {createElement(Icon, { className: "h-5 w-5", "aria-hidden": true })}
              </span>
              <div className="min-w-0">
                <p className="font-display text-[1.75rem] font-semibold leading-none tracking-tight text-ink">{value}</p>
                <p className="mt-1.5 text-xs font-medium leading-snug text-muted">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default Header;
