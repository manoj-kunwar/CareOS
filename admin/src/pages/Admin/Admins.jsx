import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";

const EMPTY_FORM = { name: "", email: "", password: "" };

const formatJoined = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const Admins = () => {
  const { aToken, backendUrl, logout } = useContext(AdminContext);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAuthError = useCallback(
    (error, fallback) => {
      if (error?.response?.status === 401) {
        logout();
        toast.error("Your admin session has expired. Please sign in again.");
        return;
      }
      toast.error(apiError(error, fallback));
    },
    [logout]
  );

  const loadAdmins = useCallback(async () => {
    if (!aToken) return;
    try {
      const { data } = await axios.get(`${backendUrl}/api/admin/admins`, {
        headers: { atoken: aToken },
      });
      if (data.success) setAdmins(data.admins || []);
      else toast.error(data.message || "Could not load admin accounts.");
    } catch (error) {
      handleAuthError(error, "Could not load admin accounts.");
    } finally {
      setLoading(false);
    }
  }, [aToken, backendUrl, handleAuthError]);

  useEffect(() => {
    if (aToken) loadAdmins();
    else setLoading(false);
  }, [aToken, loadAdmins]);

  const setField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const onCreate = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email || !form.password) {
      toast.error("Enter a name, email and password.");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      toast.error("Password must be 72 bytes or fewer.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/admin/admins`,
        { name, email, password: form.password },
        { headers: { atoken: aToken } }
      );
      if (data.success) {
        toast.success(data.message || "Admin account created");
        setForm(EMPTY_FORM);
        setShowPassword(false);
        await loadAdmins();
      } else {
        toast.error(data.message || "Could not create the admin account.");
      }
    } catch (error) {
      handleAuthError(error, "Could not create the admin account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <p className="eyebrow">Access</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Admin accounts
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Create and review who can sign in to the CareOS admin panel. New accounts work immediately.
        </p>
      </header>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card overflow-hidden" aria-labelledby="admin-list-heading">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
                <Icon name="users" className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h2 id="admin-list-heading" className="text-base font-semibold tracking-tight text-ink">
                  Administrators
                </h2>
                <p className="text-xs text-muted">People with full access to this panel.</p>
              </div>
            </div>
            <span className="badge badge-neutral !px-3 !py-1.5 !text-xs tabular-nums">
              {admins.length} {admins.length === 1 ? "account" : "accounts"}
            </span>
          </div>

          {loading && admins.length === 0 ? (
            <div className="flex flex-col gap-3 p-5 sm:p-6" role="status" aria-live="polite">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="skeleton h-16" aria-hidden="true" />
              ))}
              <span className="sr-only">Loading admin accounts…</span>
            </div>
          ) : admins.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="icon-tile h-12 w-12" aria-hidden="true">
                <Icon name="users" className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-semibold text-ink">No admin accounts yet</p>
              <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
                Create an administrator using the form to give someone access to this panel.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {admins.map((admin) => (
                <li key={admin._id} className="flex flex-wrap items-center gap-3.5 px-5 py-4 sm:px-6">
                  <Avatar
                    name={admin.name}
                    fallback="A"
                    className="h-11 w-11 rounded-2xl text-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold tracking-tight text-ink">
                      {admin.name}
                    </p>
                    <p className="truncate text-xs text-muted">{admin.email}</p>
                  </div>
                  <div className="text-right">
                    <span className="badge badge-primary">
                      <Icon name="shield-check" className="h-3 w-3" />
                      Admin
                    </span>
                    <p className="mt-1 text-[11px] text-muted">Joined {formatJoined(admin.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6 xl:sticky xl:top-24" aria-labelledby="create-admin-heading">
          <div className="flex items-start gap-3.5 border-b border-line pb-5">
            <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
              <Icon name="shield-check" className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <h2 id="create-admin-heading" className="font-display text-xl font-medium tracking-tight text-ink">
                Create admin account
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-muted">
                Share the email and temporary password with the new administrator securely.
              </p>
            </div>
          </div>

          <form onSubmit={onCreate} className="flex flex-col gap-4 pt-5" noValidate>
            <div>
              <label htmlFor="admin-name" className="label">Full name</label>
              <input
                id="admin-name"
                type="text"
                autoComplete="off"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                placeholder="Asha Rai"
                className="input"
                maxLength={80}
                required
              />
            </div>

            <div>
              <label htmlFor="admin-email" className="label">Email</label>
              <input
                id="admin-email"
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(event) => setField("email", event.target.value)}
                placeholder="admin@careos.example"
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="label">Temporary password</label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => setField("password", event.target.value)}
                  placeholder="At least 8 characters"
                  className="input pr-12"
                  minLength={8}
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

            <button type="submit" disabled={submitting} className="btn-primary mt-1 w-full py-3">
              {submitting ? "Creating account…" : "Create admin account"}
              {!submitting && <Icon name="plus" className="h-4 w-4" />}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default Admins;
