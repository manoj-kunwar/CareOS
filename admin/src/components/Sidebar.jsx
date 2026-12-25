import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { assets } from "../assets/assets";

const adminLinks = [
  { to: "/admin-dashboard", label: "Dashboard", icon: assets.home_icon, end: true },
  { to: "/all-appointments", label: "Appointments", icon: assets.appointment_icon },
  { to: "/add-doctor", label: "Add doctor", icon: assets.add_icon },
  { to: "/doctor-list", label: "Doctors", icon: assets.people_icon },
  { to: "/messages", label: "Messages", icon: assets.appointments_icon },
  { to: "/reviews", label: "Reviews", icon: assets.list_icon },
];

const doctorLinks = [
  { to: "/doctor-dashboard", label: "Dashboard", icon: assets.home_icon, end: true },
  { to: "/doctor-appointments", label: "Appointments", icon: assets.appointment_icon },
  { to: "/doctor-profile", label: "Profile", icon: assets.people_icon },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors md:px-4 ${
    isActive ? "bg-primary-50 text-primary" : "text-muted hover:bg-slate-50 hover:text-ink"
  }`;

const Sidebar = () => {
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  if (!aToken && !dToken) return null;

  const links = aToken ? adminLinks : doctorLinks;

  return (
    <nav
      aria-label={aToken ? "Admin navigation" : "Doctor navigation"}
      className="sticky top-[65px] h-[calc(100vh-65px)] w-16 shrink-0 overflow-y-auto border-r border-line bg-white px-2 py-4 md:w-60 md:px-3"
    >
      <ul className="flex flex-col gap-1">
        {links.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className={linkClass}>
              <img src={item.icon} alt="" aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="hidden md:inline">{item.label}</span>
              <span className="sr-only md:hidden">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default Sidebar;
