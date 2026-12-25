import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";

const navLinkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-primary-50 text-primary-700" : "text-muted hover:bg-slate-100 hover:text-ink"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
    isActive ? "bg-primary-50 text-primary-700" : "text-ink hover:bg-slate-50"
  }`;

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
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg" aria-label="CareOS home">
          <img src={assets.logo} alt="CareOS" width="206" height="200" className="h-12 w-auto object-contain" />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            <li><NavLink to="/" end className={navLinkClass}>Home</NavLink></li>
            <li><NavLink to="/doctors" className={navLinkClass}>Find doctors</NavLink></li>
            <li><NavLink to="/about" className={navLinkClass}>About</NavLink></li>
            <li><NavLink to="/contact" className={navLinkClass}>Contact</NavLink></li>
          </ul>
        </nav>

        {/* Right-hand actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {token ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-controls="account-menu"
                className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-sm font-medium text-ink transition-colors hover:bg-slate-50"
              >
                <img
                  src={userData?.image || assets.profile_pic}
                  alt=""
                  className="h-8 w-8 rounded-full border border-line object-cover"
                />
                <span className="hidden max-w-[7rem] truncate sm:inline">{firstName}</span>
                <img
                  src={assets.dropdown_icon}
                  alt=""
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {userMenuOpen && (
                <div
                  id="account-menu"
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-card"
                >
                  <Link role="menuitem" to="/my-profile" className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-slate-50">
                    My profile
                  </Link>
                  <Link role="menuitem" to="/my-appointments" className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-slate-50">
                    My appointments
                  </Link>
                  <Link role="menuitem" to="/my-messages" className="block rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-slate-50">
                    My messages
                  </Link>
                  <hr className="my-1.5 border-line" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="block w-full rounded-xl px-3 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink md:hidden"
          >
            <img src={assets.menu_icon} alt="" aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/40"
            tabIndex={-1}
          />
          <div
            id="mobile-menu"
            className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <img src={assets.logo} alt="CareOS" width="206" height="200" className="h-10 w-auto" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line"
              >
                <img src={assets.cross_icon} alt="" aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-4 py-5">
              <ul className="flex flex-col gap-1">
                <li><NavLink to="/" end className={mobileLinkClass}>Home</NavLink></li>
                <li><NavLink to="/doctors" className={mobileLinkClass}>Find doctors</NavLink></li>
                <li><NavLink to="/about" className={mobileLinkClass}>About</NavLink></li>
                <li><NavLink to="/contact" className={mobileLinkClass}>Contact</NavLink></li>
                <li><NavLink to="/careers" className={mobileLinkClass}>Careers</NavLink></li>
              </ul>

              <div className="mt-6 border-t border-line pt-5">
                {token ? (
                  <ul className="flex flex-col gap-1">
                    <li><NavLink to="/my-profile" className={mobileLinkClass}>My profile</NavLink></li>
                    <li><NavLink to="/my-appointments" className={mobileLinkClass}>My appointments</NavLink></li>
                    <li><NavLink to="/my-messages" className={mobileLinkClass}>My messages</NavLink></li>
                    <li>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="block w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        Sign out
                      </button>
                    </li>
                  </ul>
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
