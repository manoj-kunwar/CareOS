import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const points = [
  "Book appointments with specialists",
  "Join consultations over video",
  "Track appointments and messages in one place",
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
    `input ${errors[field] ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""}`;

  return (
    <div className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-2">
      <div className="flex flex-col justify-center bg-white px-4 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="inline-block rounded-lg" aria-label="CareOS home">
            <img src={assets.logo} alt="CareOS" width="206" height="200" className="h-11 w-auto" />
          </Link>

          <div className="mt-8">
            <h1 className="text-3xl font-bold tracking-tight text-ink">
              {isSignUp ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isSignUp ? "Sign up to start booking appointments." : "Sign in to manage your appointments and profile."}
            </p>
          </div>

          <div className="mt-6 flex items-center gap-1 rounded-xl bg-surface p-1" role="tablist" aria-label="Authentication mode">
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
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  mode === item ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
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
                {errors.name && <p id="login-name-error" className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="label">Email</label>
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
              {errors.email && <p id="login-email-error" className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="label">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={isSignUp ? "At least 8 characters" : "Enter your password"}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "login-password-error" : undefined}
                  className={`${inputClass("password")} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((visible) => !visible)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-ink"
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && <p id="login-password-error" className="mt-1 text-xs text-red-600">{errors.password}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
              {loading ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
            </button>

            <p className="text-center text-sm text-muted">
              {isSignUp ? "Already have an account? " : "New to CareOS? "}
              <button
                type="button"
                onClick={() => {
                  setMode(isSignUp ? "Login" : "Sign Up");
                  setErrors({});
                }}
                className="font-semibold text-primary hover:text-primary-700"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          </form>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-primary px-12 py-16 lg:flex lg:flex-col lg:justify-center">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-white/10" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-100">CareOS patient portal</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight text-white">
            {isSignUp ? "Your care, all in one place." : "Good to see you again."}
          </h2>
          <p className="mt-4 text-sm leading-6 text-primary-100">
            {isSignUp
              ? "Create an account to book appointments with specialists and join video consultations."
              : "Sign in to book appointments, join consultations and manage your profile."}
          </p>

          <ul className="mt-8 flex flex-col gap-3">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-medium text-white">
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
};

export default Login;
