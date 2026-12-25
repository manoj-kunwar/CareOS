import { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { assets } from "../assets/assets";

const Login = () => {
  const [role, setRole] = useState("Admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { setAToken, backendUrl } = useContext(AdminContext);
  const { setDToken } = useContext(DoctorContext);

  const isAdmin = role === "Admin";

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isAdmin ? "/api/admin/login" : "/api/doctor/login";
      const { data } = await axios.post(`${backendUrl}${endpoint}`, {
        email: email.trim(),
        password,
      });

      if (data.success) {
        if (isAdmin) setAToken(data.token);
        else setDToken(data.token);
        toast.success(isAdmin ? "Signed in as administrator" : "Signed in as doctor");
      } else {
        toast.error(data.message || "Sign in failed.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen">
      <section className="flex flex-1 flex-col justify-center bg-white px-4 py-12 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <img src={assets.admin_logo} alt="CareOS" width="206" height="200" className="h-11 w-auto object-contain" />

          <h1 className="mt-8 text-2xl font-bold tracking-tight text-ink">Sign in to CareOS</h1>
          <p className="mt-1 text-sm text-muted">
            Access your {isAdmin ? "admin panel" : "doctor portal"} below.
          </p>

          <div className="mt-6 flex items-center gap-1 rounded-xl bg-surface p-1" role="tablist" aria-label="Sign-in role">
            {["Admin", "Doctor"].map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={role === item}
                onClick={() => {
                  setRole(item);
                  setEmail("");
                  setPassword("");
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  role === item ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmitHandler} className="mt-6 flex flex-col gap-4">
            <div>
              <label htmlFor="staff-email" className="label">Email</label>
              <input
                id="staff-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={isAdmin ? "admin@careos.example" : "doctor@careos.example"}
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="staff-password" className="label">Password</label>
              <div className="relative">
                <input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="input pr-16"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-ink"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </section>

      <aside className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-ink px-12 py-16 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/30" aria-hidden="true" />
        <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-primary/20" aria-hidden="true" />

        <div className="relative z-10 mx-auto max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-300">CareOS staff</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight">
            One calm place to run appointments, doctors and patient messages.
          </h2>
          <ul className="mt-8 flex flex-col gap-3 text-sm text-slate-300">
            <li>· Review and manage every appointment</li>
            <li>· Keep doctor profiles and availability up to date</li>
            <li>· Reply to patient messages and moderate reviews</li>
          </ul>
          <p className="mt-10 text-xs text-slate-400">
            This panel is for authorised staff only. Patient accounts sign in on the main CareOS site.
          </p>
        </div>
      </aside>
    </main>
  );
};

export default Login;
