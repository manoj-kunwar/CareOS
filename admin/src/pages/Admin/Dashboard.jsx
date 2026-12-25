import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";
import { useTheme } from "../../context/ThemeContext";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";
import StatusBadge from "../../components/StatusBadge";

/**
 * Recharts draws to SVG, so it cannot read the CSS-variable tokens directly.
 * These palettes mirror the "Clinical Calm" tokens in src/index.css for each
 * theme; the dashboard re-renders when the theme toggle flips.
 */
const CHART_THEMES = {
  light: {
    primary: "#0c5f57",
    area: "#1e8072",
    bar: "#a8d7cc",
    grid: "#e0dcd1",
    axis: "#50615d",
    tooltipBg: "#ffffff",
    tooltipBorder: "#e0dcd1",
    tooltipText: "#0e1b19",
    upcoming: "#2a6fb8",
    completed: "#0f7a55",
    cancelled: "#b83a2a",
  },
  dark: {
    primary: "#40beaa",
    area: "#40beaa",
    bar: "#1f665d",
    grid: "#1f2e2a",
    axis: "#9aaca7",
    tooltipBg: "#0f1917",
    tooltipBorder: "#1f2e2a",
    tooltipText: "#ecf3f0",
    upcoming: "#86b9f5",
    completed: "#5fd3a6",
    cancelled: "#ff9382",
  },
};

const QUICK_ACTIONS = [
  { to: "/all-appointments", label: "All appointments", hint: "Filter and update bookings", icon: "calendar" },
  { to: "/doctor-list", label: "Manage doctors", hint: "Availability and profiles", icon: "stethoscope" },
  { to: "/add-doctor", label: "Add a doctor", hint: "Create a new specialist profile", icon: "plus" },
  { to: "/messages", label: "Patient messages", hint: "Reply to contact enquiries", icon: "mail" },
  { to: "/reviews", label: "Moderate reviews", hint: "Hide or remove reviews", icon: "star" },
];

const compactRupees = (value) => {
  const amount = Number(value) || 0;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  return `₹${amount}`;
};

const formatRupees = (value) => `₹${(Number(value) || 0).toLocaleString("en-IN")}`;

const ChartCard = ({ title, description, className = "", children }) => (
  <figure className={`card flex min-w-0 flex-col p-5 sm:p-6 ${className}`}>
    <figcaption className="mb-5">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-xs leading-5 text-muted">{description}</p>
    </figcaption>
    <div className="h-56 w-full min-w-0" role="img" aria-label={`${title}: ${description}`}>
      {children}
    </div>
  </figure>
);

const DashboardSkeleton = () => (
  <div role="status" aria-live="polite" className="mx-auto max-w-7xl">
    <div className="skeleton h-9 w-48" aria-hidden="true" />
    <div className="skeleton mt-3 h-4 w-72 max-w-full" aria-hidden="true" />
    <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="skeleton h-32" />
      ))}
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-3" aria-hidden="true">
      <div className="skeleton h-80 lg:col-span-2" />
      <div className="skeleton h-80" />
    </div>
    <div className="mt-5 skeleton h-72" aria-hidden="true" />
    <span className="sr-only">Loading dashboard…</span>
  </div>
);

const Dashboard = () => {
  const { aToken, getDashData, dashData, toggleAppointmentStatus, completeAppointment } =
    useContext(AdminContext);
  const { slotDateFormat } = useContext(AppContext);
  const { theme } = useTheme();
  const palette = CHART_THEMES[theme] || CHART_THEMES.light;

  useEffect(() => {
    if (aToken) getDashData();
  }, [aToken, getDashData]);

  if (!dashData) return <DashboardSkeleton />;

  const monthly = dashData.monthly || [];
  const latest = dashData.latestAppointments || [];
  const statusRows = [
    { name: "Upcoming", value: dashData.upcoming || 0, color: palette.upcoming },
    { name: "Completed", value: dashData.completed || 0, color: palette.completed },
    { name: "Cancelled", value: dashData.cancelled || 0, color: palette.cancelled },
  ];
  const statusData = statusRows.filter((item) => item.value > 0);
  const statusTotal = statusRows.reduce((sum, item) => sum + item.value, 0);
  const cancelled = dashData.cancelled ?? 0;

  const cards = [
    {
      label: "Patients",
      value: (dashData.patients ?? 0).toLocaleString("en-IN"),
      hint: "Registered accounts",
      icon: "users",
      tile: "border-primary-100 bg-primary-50 text-primary-700",
    },
    {
      label: "Doctors",
      value: (dashData.doctors ?? 0).toLocaleString("en-IN"),
      hint: "Listed specialists",
      icon: "stethoscope",
      tile: "border-info-line bg-info-soft text-info",
    },
    {
      label: "Appointments",
      value: (dashData.appointments ?? 0).toLocaleString("en-IN"),
      hint: `${(dashData.completed ?? 0).toLocaleString("en-IN")} completed`,
      icon: "calendar-check",
      tile: "border-accent-100 bg-accent-50 text-accent-700",
    },
    {
      label: "Revenue",
      value: formatRupees(dashData.revenue ?? 0),
      hint: "Completed consultations",
      icon: "indian-rupee",
      tile: "border-success-line bg-success-soft text-success",
    },
  ];

  const tooltipProps = {
    contentStyle: {
      backgroundColor: palette.tooltipBg,
      border: `1px solid ${palette.tooltipBorder}`,
      borderRadius: 14,
      fontSize: 12,
      color: palette.tooltipText,
      boxShadow: "0 18px 40px -24px rgba(0,0,0,0.45)",
    },
    labelStyle: { color: palette.axis, marginBottom: 4, fontWeight: 600 },
    itemStyle: { color: palette.tooltipText },
    cursor: { fill: "rgb(var(--surface-2) / 0.6)" },
  };

  return (
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            A live overview of appointments, doctors and revenue.
          </p>
        </div>
        <span className="badge badge-neutral !px-3 !py-1.5 !text-xs">
          <Icon name="clock" className="h-3.5 w-3.5" />
          Last 6 months
        </span>
      </header>

      <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <dt className="pt-1 text-[11px] font-semibold leading-4 tracking-wide text-muted sm:text-xs">
                {card.label}
              </dt>
              <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:flex ${card.tile}`} aria-hidden="true">
                <Icon name={card.icon} className="h-[18px] w-[18px]" />
              </span>
            </div>
            <dd className="mt-2 truncate font-display text-[1.55rem] font-medium leading-none tracking-tight text-ink tabular-nums sm:text-[2rem] 2xl:text-[2.35rem]">
              {card.value}
            </dd>
            <p className="mt-2.5 text-[11px] leading-4 text-muted">{card.hint}</p>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard
          title="Revenue"
          description="Completed consultation fees over the last six months"
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="careos-revenue-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.area} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={palette.area} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: palette.axis }} axisLine={false} tickLine={false} tickMargin={8} />
              <YAxis
                tickFormatter={compactRupees}
                tick={{ fontSize: 11, fill: palette.axis }}
                axisLine={false}
                tickLine={false}
                width={58}
                allowDecimals={false}
              />
              <Tooltip {...tooltipProps} formatter={(value) => [formatRupees(value), "Revenue"]} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={palette.primary}
                strokeWidth={2.5}
                fill="url(#careos-revenue-fill)"
                dot={{ r: 3, fill: palette.primary, strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <figure className="card flex min-w-0 flex-col p-5 sm:p-6">
          <figcaption className="mb-5">
            <p className="text-sm font-semibold text-ink">Appointment status</p>
            <p className="mt-0.5 text-xs leading-5 text-muted">Share of upcoming, completed and cancelled bookings</p>
          </figcaption>

          {statusData.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line px-4 py-10 text-center">
              <span className="icon-tile" aria-hidden="true">
                <Icon name="calendar" className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">No appointments yet</p>
              <p className="mt-1 text-xs leading-5 text-muted">Status breakdown appears after the first booking.</p>
            </div>
          ) : (
            <>
              <div className="h-44 w-full min-w-0" role="img" aria-label="Appointment status distribution">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipProps.contentStyle}
                      itemStyle={tooltipProps.itemStyle}
                      formatter={(value, name) => [`${value} appointment${value === 1 ? "" : "s"}`, name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="mt-4 flex flex-col gap-2.5">
                {statusRows.map((row) => (
                  <li key={row.name} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-muted">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: row.color }} aria-hidden="true" />
                      {row.name}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-ink">
                      {row.value}
                      <span className="ml-1.5 text-xs font-normal text-muted">
                        {statusTotal ? `${Math.round((row.value / statusTotal) * 100)}%` : "0%"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </figure>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard
          title="Bookings per month"
          description="All appointments created in the last six months"
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: palette.axis }} axisLine={false} tickLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: palette.axis }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipProps} formatter={(value) => [`${value} appointment${value === 1 ? "" : "s"}`, "Bookings"]} />
              <Bar dataKey="appointments" name="Appointments" fill={palette.bar} radius={[7, 7, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <section className="card min-w-0 p-5 sm:p-6" aria-labelledby="quick-actions-heading">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="quick-actions-heading" className="text-sm font-semibold text-ink">Quick actions</h2>
              <p className="mt-0.5 text-xs leading-5 text-muted">Jump to the most common admin tasks.</p>
            </div>
            <span className="icon-tile h-9 w-9 rounded-xl" aria-hidden="true">
              <Icon name="sparkles" className="h-[18px] w-[18px]" />
            </span>
          </div>

          <ul className="mt-5 flex flex-col gap-2">
            {QUICK_ACTIONS.map((action) => (
              <li key={action.to}>
                <Link
                  to={action.to}
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-50"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted transition-colors group-hover:bg-surface group-hover:text-primary" aria-hidden="true">
                    <Icon name={action.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{action.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted">{action.hint}</span>
                  </span>
                  <Icon name="arrow-up-right" className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card mt-5 overflow-hidden" aria-labelledby="latest-bookings">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id="latest-bookings" className="font-display text-xl font-medium tracking-tight text-ink">Latest bookings</h2>
            <p className="mt-0.5 text-xs text-muted">
              {latest.length} most recent booking{latest.length === 1 ? "" : "s"}
              {cancelled > 0 ? ` · ${cancelled} cancelled overall` : ""}
            </p>
          </div>
          <Link to="/all-appointments" className="link inline-flex items-center gap-1.5 text-xs">
            View all
            <Icon name="arrow-right" className="h-3.5 w-3.5" />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="icon-tile h-12 w-12" aria-hidden="true">
              <Icon name="calendar-plus" className="h-5 w-5" />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink">No appointments yet</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">New bookings will appear here as soon as patients book.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((item) => {
              const doctor = item.docData || {};
              const patient = item.userData || {};
              const open = !item.cancelled && !item.isCompleted;

              return (
                <li key={item._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={doctor.image} name={doctor.name} fallback="D" className="h-10 w-10 rounded-xl" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{doctor.name || "Doctor"}</p>
                      <p className="truncate text-xs leading-5 text-muted">
                        {patient.name || "Patient"} · {slotDateFormat(item.slotDate)}, {item.slotTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <StatusBadge item={item} />
                    {open && (
                      <>
                        <button
                          type="button"
                          onClick={() => completeAppointment(item._id)}
                          className="btn-primary btn-sm"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAppointmentStatus(item._id)}
                          className="btn-danger"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

    </div>
  );
};

export default Dashboard;
