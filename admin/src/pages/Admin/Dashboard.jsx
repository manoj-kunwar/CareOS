import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";

const STATUS_COLORS = ["#2563eb", "#059669", "#dc2626"];

const ChartCard = ({ title, description, children }) => (
  <figure className="card p-5">
    <figcaption className="mb-4">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-muted">{description}</p>
    </figcaption>
    <div className="h-56 w-full" role="img" aria-label={`${title}: ${description}`}>
      {children}
    </div>
  </figure>
);

const Dashboard = () => {
  const { aToken, getDashData, dashData, toggleAppointmentStatus, completeAppointment } =
    useContext(AdminContext);
  const { slotDateFormat } = useContext(AppContext);

  useEffect(() => {
    if (aToken) getDashData();
  }, [aToken, getDashData]);

  if (!dashData) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="sr-only">Loading dashboard…</span>
      </div>
    );
  }

  const monthly = dashData.monthly || [];
  const latest = dashData.latestAppointments || [];
  const statusData = [
    { name: "Upcoming", value: dashData.upcoming || 0 },
    { name: "Completed", value: dashData.completed || 0 },
    { name: "Cancelled", value: dashData.cancelled || 0 },
  ].filter((item) => item.value > 0);

  const cards = [
    { label: "Patients", value: dashData.patients ?? 0, hint: "Registered accounts" },
    { label: "Doctors", value: dashData.doctors ?? 0, hint: "Listed specialists" },
    { label: "Appointments", value: dashData.appointments ?? 0, hint: `${dashData.completed ?? 0} completed` },
    { label: "Revenue", value: `₹${(dashData.revenue ?? 0).toLocaleString("en-IN")}`, hint: "Completed consultations" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">A live overview of appointments, doctors and revenue.</p>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card p-5">
            <dt className="text-xs font-medium text-muted">{card.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-ink">{card.value}</dd>
            <p className="mt-1 text-[11px] text-muted">{card.hint}</p>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Revenue" description="Completed consultation fees over the last six months">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`₹${value}`, "Revenue"]} />
              <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Appointment status" description="Share of upcoming, completed and cancelled bookings">
          {statusData.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-muted">No appointments yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={76} innerRadius={44} paddingAngle={2}>
                  {statusData.map((entry, index) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value} appointments`, name]} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {statusData.length > 0 && (
            <ul className="sr-only">
              {statusData.map((item, index) => (
                <li key={item.name}>{item.name}: {item.value} ({STATUS_COLORS[index % STATUS_COLORS.length]})</li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Bookings per month" description="All appointments created in the last six months">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="appointments" name="Appointments" fill="#93c5fd" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Quick actions</h2>
          <p className="mt-0.5 text-xs text-muted">Jump to the most common admin tasks.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { to: "/all-appointments", label: "All appointments" },
              { to: "/doctor-list", label: "Manage doctors" },
              { to: "/add-doctor", label: "Add a doctor" },
              { to: "/messages", label: "Patient messages" },
              { to: "/reviews", label: "Moderate reviews" },
            ].map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-primary hover:bg-primary-50 hover:text-primary"
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <section className="card mt-6 overflow-hidden" aria-labelledby="latest-bookings">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="latest-bookings" className="text-base font-semibold text-ink">Latest bookings</h2>
          <span className="text-xs text-muted">{latest.length} records</span>
        </div>

        {latest.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">No appointments yet. New bookings will appear here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((item) => {
              const doctor = item.docData || {};
              const patient = item.userData || {};
              return (
                <li key={item._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {doctor.image ? (
                      <img src={doctor.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary" aria-hidden="true">
                        {doctor.name?.[0]?.toUpperCase() || "D"}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{doctor.name || "Doctor"}</p>
                      <p className="truncate text-xs text-muted">
                        {patient.name || "Patient"} · {slotDateFormat(item.slotDate)}, {item.slotTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.cancelled ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">Cancelled</span>
                    ) : item.isCompleted ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Completed</span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => completeAppointment(item._id)}
                          className="btn-primary px-3.5 py-1.5 text-xs"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleAppointmentStatus(item._id)}
                          className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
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
