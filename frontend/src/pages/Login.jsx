import { createElement, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuCalendarCheck,
  LuEye,
  LuEyeOff,
  LuLock,
  LuMail,
  LuShieldCheck,
  LuUserRound,
  LuVideo,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";
import Brand from "../components/ui/Brand";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const points = [
  { icon: LuCalendarCheck, text: "Book appointments with specialists" },
  { icon: LuVideo, text: "Join consultations over video" },
  { icon: LuShieldCheck, text: "Track appointments and messages in one place" },
];

const Login = () => {
  const { backendUrl, token, setToken } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const [mode, setMode] = useState(location.state?.mode === "Sign Up" ? "Sign Up" : "Login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const isSignUp = mode === "Sign Up";

  usePageMeta({
    title: isSignUp ? "Create your CareOS account" : "Sign in to CareOS",
    description: "Sign in or create a CareOS account to book appointments and join video consultations with verified specialists.",
    path: "/login",
    noindex: true,
  });

  useEffect(() => {
    if (token) navigate(redirectTo, { replace: true });
  }, [token, navigate, redirectTo]);

  const validate = () => {
    const next = {};
    if (isSignUp && name.trim().length < 2) next.name = "Please enter your full name.";
    if (!EMAIL_PATTERN.test(email.trim())) next.email = "Please enter a valid email address.";
    if (password.length < 8) next.password = "Password must be at least 8 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const endpoint = isSignUp ? "/api/user/register" : "/api/user/login";
      const body = isSignUp
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };
      const { data } = await axios.post(`${backendUrl}${endpoint}`, body);

      if (data.success) {
        setToken(data.token);
        toast.success(isSignUp ? "Account created. Welcome to CareOS!" : "Welcome back!");
        navigate(redirectTo, { replace: true });
      } else {
        toast.error(data.message || "Something went wrong. Please try again.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field) =>
    `input pl-11 ${errors[field] ? "input-error" : ""}`;

  return (
    <div className="grid min-h-[calc(100vh-5rem)] bg-canvas lg:grid-cols-[1.05fr_0.95fr]">
      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Brand />

          <div className="mt-9">
            <p className="eyebrow">{isSignUp ? "Join CareOS" : "Patient portal"}</p>
            <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
              {isSignUp ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              {isSignUp ? "Sign up to start booking appointments." : "Sign in to manage your appointments and profile."}
            </p>
          </div>

          <div className="mt-7 flex items-center gap-1 rounded-full border border-line bg-surface p-1" role="tablist" aria-label="Authentication mode">
            {["Login", "Sign Up"].map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => {
                  setMode(item);
                  setErrors({});
                }}
                className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-all duration-200 ${
                  mode === item ? "bg-primary text-on-primary shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {item === "Login" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmitHandler} noValidate className="mt-6 flex flex-col gap-4">
            {isSignUp && (
              <div>
                <label htmlFor="login-name" className="label">Full name</label>
                <div className="relative">
                  <LuUserRound className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input
                    id="login-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Jane Doe"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "login-name-error" : undefined}
                    className={inputClass("name")}
                  />
                </div>
                {errors.name && <p id="login-name-error" className="mt-1.5 text-xs font-medium text-danger">{errors.name}</p>}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="label">Email</label>
              <div className="relative">
                <LuMail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "login-email-error" : undefined}
                  className={inputClass("email")}
                />
              </div>
              {errors.email && <p id="login-email-error" className="mt-1.5 text-xs font-medium text-danger">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="label">Password</label>
              <div className="relative">
                <LuLock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isSignUp ? "At least 8 characters" : "Enter your password"}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "login-password-error" : undefined}
                  className={`${inputClass("password")} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((visible) => !visible)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  {showPass ? <LuEyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <LuEye className="h-[18px] w-[18px]" aria-hidden="true" />}
                </button>
              </div>
              {errors.password && <p id="login-password-error" className="mt-1.5 text-xs font-medium text-danger">{errors.password}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
              {loading ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
              {!loading && <LuArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>

            <p className="text-center text-sm text-muted">
              {isSignUp ? "Already have an account? " : "New to CareOS? "}
              <button
                type="button"
                onClick={() => {
                  setMode(isSignUp ? "Login" : "Sign Up");
                  setErrors({});
                }}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          </form>

          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
            <LuShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Your health information stays private and secure.
          </p>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-[rgb(var(--footer))] px-12 py-16 text-[rgb(var(--footer-ink))] lg:flex lg:flex-col lg:justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.26),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(219,84,62,0.2),transparent_65%)]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 400 120"
          className="pointer-events-none absolute right-10 top-10 h-24 w-72 opacity-30"
          fill="none"
          stroke="rgb(var(--footer-accent))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M0 70h70l18-44 26 86 22-64 14 22h50l16-30 20 60 16-44 12 14h126" />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-md">
          <p className="eyebrow text-[rgb(var(--footer-accent))] before:bg-[rgb(var(--footer-accent))]">CareOS patient portal</p>
          <h2 className="mt-5 font-display text-4xl font-medium leading-[1.1] tracking-tight text-white">
            {isSignUp ? "Your care, all in one place." : "Good to see you again."}
          </h2>
          <p className="mt-4 text-sm leading-7 text-[rgb(var(--footer-muted))]">
            {isSignUp
              ? "Create an account to book appointments with specialists and join video consultations."
              : "Sign in to book appointments, join consultations and manage your profile."}
          </p>

          <ul className="mt-9 flex flex-col gap-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 text-sm font-medium text-white backdrop-blur">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[rgb(var(--footer-accent))]" aria-hidden="true">
                  {createElement(Icon, { className: "h-[18px] w-[18px]", "aria-hidden": true })}
                </span>
                {text}
              </li>
            ))}
          </ul>

          <p className="mt-10 text-xs leading-6 text-[rgb(var(--footer-muted))]">
            New here?{" "}
            <Link to="/doctors" className="font-semibold text-white underline-offset-4 hover:underline">
              Browse specialists first
            </Link>{" "}
            — no account needed to explore.
          </p>
        </div>
      </aside>
    </div>
  );
};

export default Login;
