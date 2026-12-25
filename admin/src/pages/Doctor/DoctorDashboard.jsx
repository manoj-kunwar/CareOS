import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";

const DoctorDashboard = () => {
  const { dToken, dashData, getDashData } = useContext(DoctorContext);
  const { currency, slotDateFormat } = useContext(AppContext);

  useEffect(() => {
    if (dToken) getDashData();
  }, [dToken, getDashData]);

  if (!dashData) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="sr-only">Loading dashboard…</span>
      </div>
    );
  }

  const cards = [
    { label: "Total earnings", value: `${currency}${dashData.earnings ?? 0}`, hint: "From completed consultations" },
    { label: "Appointments", value: dashData.appointments ?? 0, hint: "All time" },
    { label: "Patients", value: dashData.patients ?? 0, hint: "Unique patients seen" },
  ];

  const latest = dashData.latestAppointments || [];

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">Your practice at a glance.</p>
        </div>
        <Link to="/doctor-appointments" className="btn-primary px-4 py-2 text-xs">
          View all appointments
        </Link>
      </header>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="card p-5">
            <dt className="text-xs font-medium text-muted">{card.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-ink">{card.value}</dd>
            <p className="mt-1 text-xs text-muted">{card.hint}</p>
          </div>
        ))}
      </dl>

      <section className="card mt-8 overflow-hidden" aria-labelledby="latest-bookings">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="latest-bookings" className="text-base font-semibold text-ink">Latest bookings</h2>
          <span className="text-xs text-muted">{latest.length} records</span>
        </div>

        {latest.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">No appointments yet. New bookings will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((item) => {
              const patient = item.userData || {};
              return (
                <li key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {patient.image ? (
                      <img src={patient.image} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary" aria-hidden="true">
                        {patient.name?.[0]?.toUpperCase() || "P"}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{patient.name || "Patient"}</p>
                      <p className="text-xs text-muted">{slotDateFormat(item.slotDate)}, {item.slotTime}</p>
                    </div>
                  </div>
                  {item.cancelled ? (
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">Cancelled</span>
                  ) : item.isCompleted ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Completed</span>
                  ) : (
                    <span className="rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary">Upcoming</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default DoctorDashboard;
