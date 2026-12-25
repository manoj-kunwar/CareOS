import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import StatusBadge from "../../components/StatusBadge";

const DashboardSkeleton = () => (
  <div className="mx-auto max-w-6xl" role="status" aria-live="polite">
    <div className="skeleton h-9 w-48" aria-hidden="true" />
    <div className="skeleton mt-3 h-4 w-72 max-w-full" aria-hidden="true" />
    <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="skeleton h-32" />
      ))}
    </div>
    <div className="skeleton mt-5 h-80" aria-hidden="true" />
    <span className="sr-only">Loading dashboard…</span>
  </div>
);

const DoctorDashboard = () => {
  const { dToken, dashData, getDashData } = useContext(DoctorContext);
  const { currency, slotDateFormat } = useContext(AppContext);

  useEffect(() => {
    if (dToken) getDashData();
  }, [dToken, getDashData]);

  if (!dashData) return <DashboardSkeleton />;

  const completed = dashData.completed ?? 0;
  const upcoming = dashData.upcoming ?? 0;

  const cards = [
    {
      label: "Total earnings",
      value: `${currency}${Number(dashData.earnings ?? 0).toLocaleString("en-IN")}`,
      hint: "From completed consultations",
      icon: "indian-rupee",
      tile: "border-success-line bg-success-soft text-success",
    },
    {
      label: "Appointments",
      value: Number(dashData.appointments ?? 0).toLocaleString("en-IN"),
      hint: `${completed} completed`,
      icon: "calendar-check",
      tile: "border-primary-100 bg-primary-50 text-primary-700",
    },
    {
      label: "Upcoming",
      value: upcoming.toLocaleString("en-IN"),
      hint: upcoming === 0 ? "Nothing on the schedule" : "Awaiting consultation",
      icon: "clock",
      tile: "border-info-line bg-info-soft text-info",
    },
    {
      label: "Patients",
      value: Number(dashData.patients ?? 0).toLocaleString("en-IN"),
      hint: "Unique patients seen",
      icon: "users",
      tile: "border-accent-100 bg-accent-50 text-accent-700",
    },
  ];

  const latest = dashData.latestAppointments || [];

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Your practice at a glance.</p>
        </div>
        <Link to="/doctor-appointments" className="btn-primary btn-sm">
          View all appointments
          <Icon name="arrow-right" className="h-3.5 w-3.5" />
        </Link>
      </header>

      <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <dt className="pt-1 text-[11px] font-semibold leading-4 tracking-wide text-muted sm:text-xs">
                {card.label}
              </dt>
              <span
                className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:flex ${card.tile}`}
                aria-hidden="true"
              >
                <Icon name={card.icon} className="h-[18px] w-[18px]" />
              </span>
            </div>
            <dd className="mt-2 truncate font-display text-[1.55rem] font-medium leading-none tracking-tight text-ink tabular-nums sm:text-[2rem]">
              {card.value}
            </dd>
            <p className="mt-2.5 text-[11px] leading-4 text-muted">{card.hint}</p>
          </div>
        ))}
      </dl>

      <section className="card mt-5 overflow-hidden" aria-labelledby="latest-bookings">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id="latest-bookings" className="font-display text-xl font-medium tracking-tight text-ink">
              Latest bookings
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {latest.length} most recent booking{latest.length === 1 ? "" : "s"}
            </p>
          </div>
          <Link to="/doctor-appointments" className="link inline-flex items-center gap-1.5 text-xs">
            Open schedule
            <Icon name="arrow-up-right" className="h-3.5 w-3.5" />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="icon-tile h-12 w-12" aria-hidden="true">
              <Icon name="calendar-plus" className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink">No appointments yet</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
              New bookings will appear here as soon as patients schedule a consultation.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((item) => {
              const patient = item.userData || {};
              return (
                <li key={item._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={patient.image} name={patient.name} fallback="P" className="h-11 w-11 rounded-xl" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{patient.name || "Patient"}</p>
                      <p className="mt-0.5 truncate text-xs leading-5 text-muted">
                        {slotDateFormat(item.slotDate)}, {item.slotTime}
                        {item.amount !== undefined && (
                          <>
                            <span className="mx-1.5 text-line-strong" aria-hidden="true">·</span>
                            <span className="font-semibold text-ink">{currency}{item.amount}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge item={item} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Link
          to="/doctor-appointments"
          className="card group flex items-start gap-3.5 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
        >
          <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
            <Icon name="video" className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">Start a consultation</span>
            <span className="mt-0.5 block text-xs leading-5 text-muted">
              Join upcoming video calls and review call history.
            </span>
          </span>
          <Icon
            name="arrow-up-right"
            className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </Link>
        <Link
          to="/doctor-profile"
          className="card group flex items-start gap-3.5 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
        >
          <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
            <Icon name="user-round" className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">Keep your profile fresh</span>
            <span className="mt-0.5 block text-xs leading-5 text-muted">
              Update your fee, bio and whether you are accepting patients.
            </span>
          </span>
          <Icon
            name="arrow-up-right"
            className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </Link>
      </div>
    </div>
  );
};

export default DoctorDashboard;
