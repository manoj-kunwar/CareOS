import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FaRegStar, FaStar } from "react-icons/fa";
import { AppContext } from "../context/AppContext";
import { specialities } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";

const quickPicks = ["Cardiologist", "Dermatologist", "Neurologist", "Orthopedic", "Pediatricians"];

const Doctors = () => {
  const { speciality } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { doctors, doctorsLoading } = useContext(AppContext);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState("");
  const [minRating, setMinRating] = useState("");
  const [minFee, setMinFee] = useState("");
  const [maxFee, setMaxFee] = useState("");

  const activeSpeciality = speciality ? decodeURIComponent(speciality) : "";

  // Keep the search box in sync when arriving from the header with ?search=.
  useEffect(() => {
    const query = searchParams.get("search");
    if (query !== null) setSearch(query);
  }, [searchParams]);

  usePageMeta({
    title: activeSpeciality ? `${activeSpeciality}s` : "Find doctors and specialists",
    description: activeSpeciality
      ? `Browse ${activeSpeciality.toLowerCase()} profiles on CareOS, compare fees and patient ratings, and book an appointment online.`
      : "Browse verified specialists on CareOS. Filter by speciality, rating, fee or city and book an appointment online.",
    path: activeSpeciality ? `/doctors/${encodeURIComponent(activeSpeciality)}` : "/doctors",
  });

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (activeSpeciality && doc.speciality !== activeSpeciality) return false;
      if (
        query &&
        !doc.name?.toLowerCase().includes(query) &&
        !doc.speciality?.toLowerCase().includes(query) &&
        !doc.degree?.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (city && !doc.address?.city?.toLowerCase().includes(city.trim().toLowerCase())) return false;
      if (minRating && (doc.averageRating || 0) < Number(minRating)) return false;
      if (minFee && doc.fees < Number(minFee)) return false;
      if (maxFee && doc.fees > Number(maxFee)) return false;
      return true;
    });
  }, [doctors, activeSpeciality, search, city, minRating, minFee, maxFee]);

  const hasFilters = Boolean(search || city || minRating || minFee || maxFee || activeSpeciality);

  const clearFilters = () => {
    setSearch("");
    setCity("");
    setMinRating("");
    setMinFee("");
    setMaxFee("");
    if (activeSpeciality) navigate("/doctors");
  };

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Find a doctor</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {activeSpeciality ? `${activeSpeciality}s` : "Find your specialist"}
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Search by name, speciality or qualification, then filter by rating, fee or city.
          </p>
        </header>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-full border border-line bg-white p-1.5 pl-4 shadow-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
        >
          <label htmlFor="doctor-search" className="sr-only">Search doctors</label>
          <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
          </svg>
          <input
            id="doctor-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, speciality or qualification"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="rounded-full px-2 py-1 text-xs font-semibold text-muted hover:text-ink"
            >
              Clear
            </button>
          )}
        </form>

        <div className="mt-10 grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside aria-label="Filters">
            <div className="card p-5 lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Filters</h2>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="text-xs font-semibold text-primary hover:text-primary-700">
                    Clear all
                  </button>
                )}
              </div>

              <div className="mt-5">
                <label htmlFor="filter-speciality" className="label">Speciality</label>
                <select
                  id="filter-speciality"
                  className="input"
                  value={activeSpeciality}
                  onChange={(event) =>
                    navigate(event.target.value ? `/doctors/${encodeURIComponent(event.target.value)}` : "/doctors")
                  }
                >
                  <option value="">All specialities</option>
                  {specialities.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <label htmlFor="filter-city" className="label">City</label>
                <input
                  id="filter-city"
                  type="text"
                  placeholder="e.g. Mumbai"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="input"
                />
              </div>

              <div className="mt-4">
                <label htmlFor="filter-rating" className="label">Minimum rating</label>
                <select id="filter-rating" value={minRating} onChange={(event) => setMinRating(event.target.value)} className="input">
                  <option value="">Any rating</option>
                  <option value="4">4 stars &amp; up</option>
                  <option value="3">3 stars &amp; up</option>
                  <option value="2">2 stars &amp; up</option>
                </select>
              </div>

              <fieldset className="mt-4">
                <legend className="label">Fee range (₹)</legend>
                <div className="flex gap-2">
                  <label htmlFor="filter-min-fee" className="sr-only">Minimum fee</label>
                  <input id="filter-min-fee" type="number" min="0" placeholder="Min" value={minFee} onChange={(event) => setMinFee(event.target.value)} className="input" />
                  <label htmlFor="filter-max-fee" className="sr-only">Maximum fee</label>
                  <input id="filter-max-fee" type="number" min="0" placeholder="Max" value={maxFee} onChange={(event) => setMaxFee(event.target.value)} className="input" />
                </div>
              </fieldset>

              <div className="mt-5">
                <p className="label">Popular specialities</p>
                <div className="flex flex-wrap gap-1.5">
                  {quickPicks.map((item) => (
                    <Link
                      key={item}
                      to={`/doctors/${encodeURIComponent(item)}`}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        activeSpeciality === item
                          ? "border-primary bg-primary text-white"
                          : "border-line bg-white text-muted hover:border-primary hover:text-primary"
                      }`}
                    >
                      {item}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <section aria-live="polite" aria-busy={doctorsLoading}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-ink">
                {doctorsLoading ? "Loading doctors…" : `${filteredDoctors.length} doctor${filteredDoctors.length === 1 ? "" : "s"} found`}
              </h2>
              {activeSpeciality && (
                <span className="rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary">
                  {activeSpeciality}
                </span>
              )}
            </div>

            {doctorsLoading ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-96 animate-pulse rounded-2xl border border-line bg-white" />
                ))}
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="card mt-6 px-6 py-14 text-center">
                <h3 className="text-lg font-semibold text-ink">No doctors match your filters</h3>
                <p className="mt-1 text-sm text-muted">Try a different search term, or clear the filters to see everyone.</p>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="btn-primary mt-5">
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredDoctors.map((item) => (
                  <li key={item._id}>
                    <article className="card flex h-full flex-col overflow-hidden">
                      <Link to={`/appointment/${item._id}`} className="relative block h-52 overflow-hidden bg-primary-50">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={`Portrait of ${item.name}`}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-3xl font-semibold text-primary">
                            {item.name?.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                          </div>
                        )}
                        <span
                          className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            item.available
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {item.available ? "Available" : "Unavailable"}
                        </span>
                      </Link>

                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-base font-semibold text-ink">{item.name}</h3>
                        <p className="mt-0.5 text-sm font-medium text-primary">{item.speciality}</p>
                        <p className="mt-1 text-xs text-muted">{item.degree}</p>

                        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                          {item.averageRating > 0 ? (
                            <span className="flex items-center gap-1 text-xs text-muted">
                              <span className="flex gap-0.5" aria-hidden="true">
                                {[1, 2, 3, 4, 5].map((star) =>
                                  star <= Math.round(item.averageRating) ? (
                                    <FaStar key={star} className="text-amber-500" size={11} />
                                  ) : (
                                    <FaRegStar key={star} className="text-slate-300" size={11} />
                                  )
                                )}
                              </span>
                              <span className="font-semibold text-ink">{item.averageRating}</span>
                              <span>({item.totalReviews || 0})</span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted">No reviews yet</span>
                          )}
                          <span className="text-sm font-bold text-ink">₹{item.fees}</span>
                        </div>

                        <Link to={`/appointment/${item._id}`} className="btn-primary mt-4 w-full">
                          Book appointment
                        </Link>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Doctors;
