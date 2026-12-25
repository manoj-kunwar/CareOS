import { createElement, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LuCalendarDays,
  LuChevronDown,
  LuLogOut,
  LuMail,
  LuMenu,
  LuUserRound,
  LuX,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { getInitials } from "../utils/display";
import Brand from "./ui/Brand";
import ThemeToggle from "./ui/ThemeToggle";

const navLinkClass = ({ isActive }) =>
  `relative whitespace-nowrap rounded-full px-4 py-2 text-sm transition-colors duration-200 ${
    isActive
      ? "bg-primary-50 font-semibold text-primary-700"
      : "font-medium text-muted hover:bg-surface-2 hover:text-ink"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
    isActive ? "bg-primary-50 text-primary-700" : "text-ink hover:bg-surface-2"
  }`;

const accountLinks = [
  { to: "/my-profile", label: "My profile", icon: LuUserRound },
  { to: "/my-appointments", label: "My appointments", icon: LuCalendarDays },
  { to: "/my-messages", label: "My messages", icon: LuMail },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, userData, logout } = useContext(AppContext);

  const [menuOpen, setMenuOpen] = useState(false); // mobile drawer
  const [userMenuOpen, setUserMenuOpen] = useState(false); // profile dropdown
  const userMenuRef = useRef(null);

  // Close any open menu when the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Close the profile dropdown on outside click or Escape.
  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onClick = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (event) => {
      if (event.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  // Lock page scroll and close the mobile drawer with Escape.
  useEffect(() => {
    if (!menuOpen) {
      document.body.style.overflow = "";
      return undefined;
    }
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleLogout = useCallback(() => {
    logout();
    setUserMenuOpen(false);
    setMenuOpen(false);
    navigate("/");
  }, [logout, navigate]);

  const firstName = userData?.name ? userData.name.split(" ")[0] : "Account";

  return (
    <header className="glass-nav fixed inset-x-0 top-0 z-50">
      <div className="container-page flex h-20 items-center justify-between gap-3">
        <Brand />

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <li><NavLink to="/" end className={navLinkClass}>Home</NavLink></li>
            <li><NavLink to="/doctors" className={navLinkClass}>Find doctors</NavLink></li>
            <li><NavLink to="/about" className={navLinkClass}>About</NavLink></li>
            <li><NavLink to="/contact" className={navLinkClass}>Contact</NavLink></li>
          </ul>
        </nav>

        {/* Right-hand actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />

          {token ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-controls="account-menu"
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface-2 sm:pr-3"
              >
                {userData?.image ? (
                  <img
                    src={userData.image}
                    alt=""
                    className="h-8 w-8 rounded-full border border-line object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700" aria-hidden="true">
                    {getInitials(userData?.name || firstName)}
                  </span>
                )}
                <span className="hidden max-w-[7rem] truncate sm:inline">{firstName}</span>
                <LuChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 text-muted transition-transform duration-200 ${userMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {userMenuOpen && (
                <div
                  id="account-menu"
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 top-full mt-3 w-60 origin-top-right rounded-2xl border border-line bg-surface p-2 shadow-lift"
                >
                  <p className="px-3 pb-2 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    {userData?.name || "Your account"}
                  </p>
                  {accountLinks.map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      role="menuitem"
                      to={to}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      {createElement(Icon, { className: "h-4 w-4 text-muted", "aria-hidden": true })}
                      {label}
                    </Link>
                  ))}
                  <hr className="my-1.5 border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-danger transition-colors hover:bg-danger-soft"
                  >
                    <LuLogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 lg:flex">
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/login" state={{ mode: "Sign Up" }} className="btn-primary">Create account</Link>
            </div>
          )}

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="btn-icon lg:hidden"
          >
            <LuMenu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/45 backdrop-blur-sm"
            tabIndex={-1}
          />
          <div
            id="mobile-menu"
            className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col border-l border-line bg-canvas shadow-lift"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Brand compact onClick={() => setMenuOpen(false)} />
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="btn-icon"
                >
                  <LuX className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 py-5">
              <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Explore</p>
              <ul className="flex flex-col gap-1">
                <li><NavLink to="/" end className={mobileLinkClass}>Home</NavLink></li>
                <li><NavLink to="/doctors" className={mobileLinkClass}>Find doctors</NavLink></li>
                <li><NavLink to="/about" className={mobileLinkClass}>About</NavLink></li>
                <li><NavLink to="/contact" className={mobileLinkClass}>Contact</NavLink></li>
                <li><NavLink to="/careers" className={mobileLinkClass}>Careers</NavLink></li>
              </ul>

              <div className="mt-6 border-t border-line pt-5">
                {token ? (
                  <>
                    <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Your care</p>
                    <ul className="flex flex-col gap-1">
                      <li><NavLink to="/my-profile" className={mobileLinkClass}>My profile</NavLink></li>
                      <li><NavLink to="/my-appointments" className={mobileLinkClass}>My appointments</NavLink></li>
                      <li><NavLink to="/my-messages" className={mobileLinkClass}>My messages</NavLink></li>
                      <li>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="block w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold text-danger transition-colors hover:bg-danger-soft"
                        >
                          Sign out
                        </button>
                      </li>
                    </ul>
                  </>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link to="/login" className="btn-secondary w-full">Sign in</Link>
                    <Link to="/login" state={{ mode: "Sign Up" }} className="btn-primary w-full">
                      Create account
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
