import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import Icon from "./Icon";

const adminLinks = [
  { to: "/admin-dashboard", label: "Dashboard", icon: "layout-dashboard", end: true },
  { to: "/all-appointments", label: "Appointments", icon: "calendar" },
  { to: "/doctor-list", label: "Doctors", icon: "stethoscope" },
  { to: "/add-doctor", label: "Add doctor", icon: "plus" },
  { to: "/messages", label: "Messages", icon: "mail" },
  { to: "/reviews", label: "Reviews", icon: "star" },
];

const doctorLinks = [
  { to: "/doctor-dashboard", label: "Dashboard", icon: "layout-dashboard", end: true },
  { to: "/doctor-appointments", label: "Appointments", icon: "calendar" },
  { to: "/doctor-profile", label: "Profile", icon: "user-round" },
];

const linkClass = ({ isActive }) => `side-link ${isActive ? "side-link-active" : ""}`;

const Sidebar = () => {
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  if (!aToken && !dToken) return null;

  const isAdmin = Boolean(aToken);
  const links = isAdmin ? adminLinks : doctorLinks;

  return (
    <nav
      aria-label={isAdmin ? "Admin navigation" : "Doctor navigation"}
      className="sidebar-surface sticky top-16 flex h-[calc(100vh-4rem)] w-16 shrink-0 flex-col overflow-y-auto border-r px-2 py-4 md:w-60 md:px-3"
    >
      <p className="side-label hidden pb-3 pt-1 md:block">{isAdmin ? "Manage" : "Practice"}</p>

      <ul className="flex flex-col gap-1">
        {links.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} title={item.label} className={linkClass}>
              <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
              <span className="hidden truncate md:inline">{item.label}</span>
              <span className="sr-only md:hidden">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="mt-auto hidden md:block">
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "rgb(var(--sidebar-line))", background: "rgb(var(--sidebar-active) / 0.45)" }}
        >
          <p className="flex items-center gap-2 text-xs font-semibold text-[rgb(var(--sidebar-ink))]">
            <Icon name="shield-check" className="h-4 w-4 shrink-0 text-[rgb(var(--sidebar-accent))]" />
            {isAdmin ? "Admin workspace" : "Doctor workspace"}
          </p>
          <p className="mt-1.5 text-[11px] leading-5 text-[rgb(var(--sidebar-muted))]">
            {isAdmin
              ? "Manage bookings, doctors, patient messages and reviews from one place."
              : "Review your schedule, consult patients over video and keep your profile current."}
          </p>
        </div>
      </div>
    </nav>
  );
};

export default Sidebar;
