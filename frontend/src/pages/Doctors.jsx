import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { LuSearch, LuSlidersHorizontal, LuStethoscope, LuX } from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { specialities } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";
import { filterDoctors } from "../utils/doctorFilters";
import DoctorCard from "../components/ui/DoctorCard";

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
  const [filtersOpen, setFiltersOpen] = useState(false);

  // React Router already decodes route params; calling decodeURIComponent again
  // throws URIError for values such as "100%".
  const activeSpeciality = speciality || "";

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

  const filteredDoctors = useMemo(
    () =>
      filterDoctors(doctors, {
        speciality: activeSpeciality,
        search,
        city,
        minRating,
        minFee,
        maxFee,
      }),
    [doctors, activeSpeciality, search, city, minRating, minFee, maxFee]
  );

  const hasFilters = Boolean(search || city || minRating || minFee || maxFee || activeSpeciality);
  const activeFilterCount = [city, minRating, minFee || maxFee].filter(Boolean).length + (activeSpeciality ? 1 : 0);

  const clearFilters = () => {
    setSearch("");
    setCity("");
    setMinRating("");
    setMinFee("");
    setMaxFee("");
    if (activeSpeciality) navigate("/doctors");
  };

  return (
    <div className="bg-canvas pb-16 sm:pb-20">
      {/* Page header */}
      <section className="relative overflow-hidden border-b border-line bg-surface-2/50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgb(var(--hero-glow-a)),transparent_70%)]"
        />
        <div className="container-page relative py-12 text-center sm:py-16">
          <p className="eyebrow justify-center">Find a doctor</p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            {activeSpeciality ? `${activeSpeciality}s` : "Find your specialist"}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted">
            Search by name, speciality or qualification, then filter by rating, fee or city.
          </p>

          <form
            role="search"
            onSubmit={(event) => event.preventDefault()}
            className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5 shadow-card transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15"
          >
            <label htmlFor="doctor-search" className="sr-only">Search doctors</label>
            <LuSearch className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
            <input
              id="doctor-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, speciality or qualification"
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="btn-icon h-9 w-9 border-transparent bg-transparent"
              >
                <LuX className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </form>
        </div>
      </section>

      <div className="container-page pt-8 sm:pt-10">
        <div className="grid gap-8 lg:grid-cols-[284px_1fr]">
          {/* Filters */}
          <aside aria-label="Filters">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="doctor-filters"
              className="btn-secondary mb-4 w-full justify-between lg:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <LuSlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-on-primary">{activeFilterCount}</span>
                )}
              </span>
              <span className="text-xs text-muted">{filtersOpen ? "Hide" : "Show"}</span>
            </button>

            <div
              id="doctor-filters"
              className={`card p-5 lg:sticky lg:top-24 lg:block ${filtersOpen ? "block" : "hidden"}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-ink">
                  <LuSlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
                  Filters
                </h2>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="text-xs font-semibold text-primary hover:text-primary-hover">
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
                <div className="flex items-center gap-2">
                  <label htmlFor="filter-min-fee" className="sr-only">Minimum fee</label>
                  <input id="filter-min-fee" type="number" min="0" placeholder="Min" value={minFee} onChange={(event) => setMinFee(event.target.value)} className="input" />
                  <span className="text-muted" aria-hidden="true">–</span>
                  <label htmlFor="filter-max-fee" className="sr-only">Maximum fee</label>
                  <input id="filter-max-fee" type="number" min="0" placeholder="Max" value={maxFee} onChange={(event) => setMaxFee(event.target.value)} className="input" />
                </div>
              </fieldset>

              <div className="mt-5 border-t border-line pt-5">
                <p className="label">Popular specialities</p>
                <div className="flex flex-wrap gap-1.5">
                  {quickPicks.map((item) => (
                    <Link
                      key={item}
                      to={`/doctors/${encodeURIComponent(item)}`}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeSpeciality === item
                          ? "border-primary bg-primary text-on-primary"
                          : "border-line bg-surface text-muted hover:border-primary/50 hover:text-primary"
                      }`}
                    >
                      {item}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <section aria-live="polite" aria-busy={doctorsLoading}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold tracking-tight text-ink">
                  {doctorsLoading ? "Loading doctors…" : `${filteredDoctors.length} doctor${filteredDoctors.length === 1 ? "" : "s"} found`}
                </h2>
                {activeSpeciality && (
                  <span className="badge badge-primary">
                    {activeSpeciality}
                  </span>
                )}
              </div>
              {hasFilters && !doctorsLoading && (
                <button type="button" onClick={clearFilters} className="text-xs font-semibold text-primary hover:text-primary-hover">
                  Reset filters
                </button>
              )}
            </div>

            {doctorsLoading ? (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="skeleton h-[24rem]" />
                ))}
              </div>
            ) : filteredDoctors.length === 0 ? (
              <div className="card mt-6 flex flex-col items-center px-6 py-16 text-center">
                <span className="icon-tile h-14 w-14 rounded-2xl" aria-hidden="true">
                  <LuStethoscope className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-medium tracking-tight text-ink">No doctors match your filters</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                  Try a different search term, or clear the filters to see everyone.
                </p>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="btn-primary mt-6">
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {filteredDoctors.map((item) => (
                  <li key={item._id}>
                    <DoctorCard doctor={item} />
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
