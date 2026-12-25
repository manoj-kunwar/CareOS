import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { assets } from "../assets/assets";

const PATIENT_APP_URL =
  import.meta.env.VITE_PATIENT_APP_URL ||
  (import.meta.env.DEV ? "http://localhost:5173" : "https://doctor-and-patient.vercel.app");

const Navbar = () => {
  const { aToken, logout: adminLogout } = useContext(AdminContext);
  const { dToken, logout: doctorLogout } = useContext(DoctorContext);
  const navigate = useNavigate();

  const isAdmin = Boolean(aToken);
  const isDoctor = Boolean(dToken);

  const handleLogout = () => {
    if (isAdmin) adminLogout();
    if (isDoctor) doctorLogout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <a href="/" className="rounded-lg" aria-label="CareOS dashboard home">
            <img className="h-10 w-auto object-contain" src={assets.admin_logo} alt="CareOS" width="206" height="200" />
          </a>
          <span className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
          <span className="hidden text-xs font-semibold uppercase tracking-widest text-muted sm:block">
            {isAdmin ? "Admin panel" : isDoctor ? "Doctor portal" : "Dashboard"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:flex ${
              isAdmin
                ? "border-primary-200 bg-primary-50 text-primary-800"
                : isDoctor
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-line bg-surface text-muted"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                isAdmin ? "bg-primary" : isDoctor ? "bg-emerald-500" : "bg-slate-400"
              }`}
              aria-hidden="true"
            />
            {isAdmin ? "Administrator" : isDoctor ? "Doctor" : "Guest"}
          </span>

          {(isAdmin || isDoctor) && (
            <>
              <a
                href={PATIENT_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-muted transition-colors hover:bg-slate-50 hover:text-ink md:inline-flex"
              >
                Patient site ↗
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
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
