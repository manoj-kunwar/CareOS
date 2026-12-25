import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
    { value: doctorsLoading ? "…" : doctors.length, label: "Specialists listed" },
    { value: specialities.length, label: "Specialities covered" },
    { value: "24/7", label: "Book appointments online" },
    { value: "Video", label: "Online consultations" },
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-primary-50 via-white to-surface">
        <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <div className="flex flex-col items-start">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-muted shadow-sm">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              Online doctor appointments
            </p>

            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              Find the right doctor.
              <span className="block text-primary">Book in minutes.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-muted">
              Browse specialists, choose a time that works for you and manage
              every consultation from one calm, simple place. New patients can
              create an account in seconds.
            </p>

            <form onSubmit={handleSearch} role="search" className="mt-7 w-full max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search doctors by name, speciality or symptom
              </label>
              <div className="flex items-center gap-2 rounded-full border border-line bg-white p-1.5 pl-4 shadow-card transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 sm:pl-5">
                <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                </svg>
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search speciality, doctor or symptom"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none"
                />
                <button type="submit" className="btn-primary shrink-0 px-5 py-2">
                  Search
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted">Popular:</span>
                {quickSpecialities.map((item) => (
                  <Link
                    key={item}
                    to={`/doctors/${encodeURIComponent(item)}`}
                    className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted transition hover:border-primary hover:text-primary"
                  >
                    {item}
                  </Link>
                ))}
              </div>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {token && userData ? (
                <Link to="/doctors" className="btn-primary px-6 py-3">
                  Book an appointment
                </Link>
              ) : (
                <>
                  <Link to="/login" state={{ mode: "Sign Up" }} className="btn-primary px-6 py-3">
                    Create account
                  </Link>
                  <Link to="/doctors" className="btn-secondary px-6 py-3">
                    Browse doctors
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="relative">
            <div className="flex items-center justify-center rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-10">
              <img
                src={assets.header_img}
                alt="Illustration of a doctor ready for an online consultation"
                width="734"
                height="596"
                fetchPriority="high"
                className="h-auto w-full max-w-md select-none object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="CareOS at a glance" className="bg-ink py-8 text-white">
        <div className="container-page grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="text-2xl font-bold leading-tight">{stat.value}</p>
              <p className="mt-1 text-xs font-medium text-slate-300">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default Header;
