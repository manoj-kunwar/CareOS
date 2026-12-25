import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import Brand from "./Brand";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";

const PATIENT_APP_URL =
  import.meta.env.VITE_PATIENT_APP_URL ||
  (import.meta.env.DEV ? "http://localhost:5173" : "https://doctor-and-patient.vercel.app");

const Navbar = () => {
  const { aToken, logout: adminLogout } = useContext(AdminContext);
  const { dToken, logout: doctorLogout } = useContext(DoctorContext);
  const navigate = useNavigate();

  const isAdmin = Boolean(aToken);
  const isDoctor = Boolean(dToken);
  const signedIn = isAdmin || isDoctor;

  const handleLogout = () => {
    if (isAdmin) adminLogout();
    if (isDoctor) doctorLogout();
    navigate("/login");
  };

  return (
    <header className="glass-nav sticky top-0 z-50">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Brand to="/" />
          <span className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
          <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-muted md:block">
            {isAdmin ? "Admin panel" : isDoctor ? "Doctor portal" : "Staff access"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />

          {signedIn && (
            <>
              <span
                className={`badge hidden sm:inline-flex ${
                  isAdmin ? "badge-primary" : "badge-success"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isAdmin ? "bg-primary" : "bg-success"}`} aria-hidden="true" />
                {isAdmin ? "Administrator" : "Doctor"}
              </span>

              <a
                href={PATIENT_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost hidden md:inline-flex"
              >
                Patient site
                <Icon name="external-link" className="h-3.5 w-3.5" />
              </a>

              <button type="button" onClick={handleLogout} className="btn-secondary btn-sm">
                <Icon name="log-out" className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
