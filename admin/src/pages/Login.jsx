import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import Brand from "../components/Brand";
import Icon from "../components/Icon";

const points = [
  { icon: "calendar-check", title: "Run the schedule", text: "Review and manage every appointment across all doctors." },
  { icon: "stethoscope", title: "Keep profiles current", text: "Add doctors and control who is accepting bookings." },
  { icon: "message-square", title: "Stay responsive", text: "Answer patient messages and moderate reviews." },
];

const passwordBytes = (value) => new TextEncoder().encode(value).length;

const Login = () => {
  const [role, setRole] = useState("Admin");
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const { setAToken, backendUrl } = useContext(AdminContext);
  const { setDToken } = useContext(DoctorContext);

  const isAdmin = role === "Admin";
  const isRegister = isAdmin && mode === "register";

  // Public admin registration is only available while no admin account exists.
  useEffect(() => {
    let active = true;
    const loadRegistrationStatus = async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/admin/registration-status`);
        if (active && data?.success) setRegistrationOpen(Boolean(data.registrationOpen));
      } catch {
        if (active) setRegistrationOpen(false);
      }
    };
    loadRegistrationStatus();
    return () => {
      active = false;
    };
  }, [backendUrl]);

  const switchRole = (item) => {
    setRole(item);
    setMode("login");
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setName("");
    setPassword("");
    setShowPassword(false);
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    const cleanName = name.trim();

    if (isRegister) {
      if (!cleanName || !cleanEmail || !password) {
        toast.error("Enter your name, email and password.");
        return;
      }
      if (password.length < 8) {
        toast.error("Password must be at least 8 characters.");
        return;
      }
      if (passwordBytes(password) > 72) {
        toast.error("Password must be 72 bytes or fewer.");
        return;
      }
    } else if (!cleanEmail || !password) {
      toast.error("Enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isRegister
        ? "/api/admin/register"
        : isAdmin
          ? "/api/admin/login"
          : "/api/doctor/login";
      const payload = isRegister
        ? { name: cleanName, email: cleanEmail, password }
        : { email: cleanEmail, password };
      const { data } = await axios.post(`${backendUrl}${endpoint}`, payload);

      if (data.success) {
        if (isAdmin) {
          setAToken(data.token);
          if (isRegister) setRegistrationOpen(false);
        } else {
          setDToken(data.token);
        }
        toast.success(
          isRegister
            ? "Administrator account created"
            : isAdmin
              ? "Signed in as administrator"
              : "Signed in as doctor"
        );
      } else {
        toast.error(
          data.message || (isRegister ? "Could not create the admin account." : "Sign in failed.")
        );
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[1.02fr_0.98fr]">
      <section className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <header>
            <Brand to="/" anchor label="CareOS staff sign in" />

            <div className="mt-9">
              <p className="eyebrow">
                {isRegister ? "Admin setup" : isAdmin ? "Admin panel" : "Doctor portal"}
              </p>
              <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
                {isRegister ? "Create your admin account" : "Sign in to CareOS"}
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted">
                {isRegister
                  ? "No administrator exists yet. Create the first admin account to start managing CareOS."
                  : `Access your ${isAdmin ? "admin panel" : "doctor portal"} below.`}
              </p>
            </div>
          </header>

          <div
            className="mt-7 flex items-center gap-1 rounded-full border border-line bg-surface p-1"
            role="tablist"
            aria-label="Sign-in role"
          >
            {["Admin", "Doctor"].map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={role === item}
                onClick={() => switchRole(item)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                  role === item ? "bg-primary text-on-primary shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                <Icon name={item === "Admin" ? "shield-check" : "stethoscope"} className="h-4 w-4" />
                {item}
              </button>
            ))}
          </div>

          {isAdmin && mode === "login" && registrationOpen && (
            <div className="card-muted mt-5 flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-muted">
                <span className="block font-semibold text-ink">First-time setup</span>
                No admin account exists yet. Create the first administrator to get started.
              </p>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="btn-secondary btn-sm shrink-0"
              >
                Create the first admin account
              </button>
            </div>
          )}

          <form onSubmit={onSubmitHandler} className="mt-6 flex flex-col gap-4" noValidate>
            {isRegister && (
              <div>
                <label htmlFor="staff-name" className="label">Full name</label>
                <div className="relative">
                  <Icon
                    name="user-round"
                    className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
                  />
                  <input
                    id="staff-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Dr. Asha Rai"
                    className="input pl-11"
                    maxLength={80}
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="staff-email" className="label">Email</label>
              <div className="relative">
                <Icon
                  name="mail"
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
                />
                <input
                  id="staff-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={isAdmin ? "admin@careos.example" : "doctor@careos.example"}
                  className="input pl-11"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-password" className="label">Password</label>
              <div className="relative">
                <Icon
                  name="lock"
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
                />
                <input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                  className="input pl-11 pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <Icon name={showPassword ? "eye-off" : "eye"} className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
              {loading
                ? isRegister
                  ? "Creating account…"
                  : "Signing in…"
                : isRegister
                  ? "Create admin account"
                  : "Sign in"}
              {!loading && <Icon name="arrow-right" className="h-4 w-4" />}
            </button>

            {isRegister && (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="btn-ghost w-full"
              >
                <Icon name="arrow-left" className="h-4 w-4" />
                Back to sign in
              </button>
            )}
          </form>

          <p className="mt-8 flex items-start gap-2 text-xs leading-5 text-muted">
            <Icon name="shield-check" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {isRegister
              ? "Only the first admin can be created here. Once you are signed in, add more administrators from the Admins page."
              : "This panel is for authorised staff only. Patient accounts sign in on the main CareOS site."}
          </p>
        </div>
      </section>

      <aside className="relative hidden flex-col justify-center overflow-hidden bg-[rgb(var(--sidebar))] px-12 py-16 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.28),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(219,84,62,0.22),transparent_65%)]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 400 120"
          className="pointer-events-none absolute right-10 top-10 h-24 w-72 opacity-30"
          fill="none"
          stroke="#5fd8c4"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M0 70h70l18-44 26 86 22-64 14 22h50l16-30 20 60 16-44 12 14h126" />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-md">
          <p className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5fd8c4]">
            <span className="block h-[2px] w-5 rounded-full bg-[#db543e]" aria-hidden="true" />
            CareOS staff workspace
          </p>
          <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] tracking-tight text-white">
            One calm place to run appointments, doctors and patient care.
          </h2>
          <p className="mt-4 text-sm leading-7 text-white/70">
            The admin panel and doctor portal share one secure workspace. Pick your role to sign in.
          </p>

          <ul className="mt-9 flex flex-col gap-3">
            {points.map((point) => (
              <li
                key={point.icon}
                className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 backdrop-blur"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#5fd8c4]"
                  aria-hidden="true"
                >
                  <Icon name={point.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{point.title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-white/60">{point.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
};

export default Login;
