import { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  LuCalendarDays,
  LuCamera,
  LuMail,
  LuMapPin,
  LuPencil,
  LuPhone,
  LuRefreshCw,
  LuShieldCheck,
  LuUserRound,
  LuX,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../utils/images";
import { profileContactValue } from "../utils/profile";
import { getInitials } from "../utils/display";

const PHONE_PATTERN = /^[+\d][\d\s-]{6,17}$/;

const emptyDraft = (user) => ({
  name: user?.name || "",
  phone: user?.phone || "",
  dob: user?.dob || "",
  gender: user?.gender || "",
  line1: user?.address?.line1 || "",
  line2: user?.address?.line2 || "",
});

const MyProfile = () => {
  const { userData, setUserData, token, backendUrl, profileLoading } = useContext(AppContext);

  const [isEdit, setIsEdit] = useState(false);
  const [draft, setDraft] = useState(() => emptyDraft(userData));
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  usePageMeta({
    title: "My profile",
    description: "View and update your CareOS patient profile details.",
    path: "/my-profile",
    noindex: true,
  });

  useEffect(() => {
    if (userData && !isEdit) setDraft(emptyDraft(userData));
  }, [userData, isEdit]);

  // Revoke the preview object URL whenever it changes or the page unmounts.
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const avatarSrc = useMemo(() => previewUrl || userData?.image || "", [previewUrl, userData]);

  const startEdit = () => {
    setDraft(emptyDraft(userData));
    setErrors({});
    setImage(null);
    setPreviewUrl("");
    setIsEdit(true);
  };

  const cancelEdit = () => {
    setDraft(emptyDraft(userData));
    setImage(null);
    setPreviewUrl("");
    setErrors({});
    setIsEdit(false);
  };

  const onPickImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!isAllowedImageFile(file)) {
      toast.error("Please choose a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const validate = () => {
    const next = {};
    if (draft.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!PHONE_PATTERN.test(draft.phone.trim())) next.phone = "Enter a valid phone number.";
    if (!draft.dob) next.dob = "Please add your date of birth.";
    if (!draft.gender) next.gender = "Please select a gender.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const updateUserProfileData = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", draft.name.trim());
      formData.append("phone", draft.phone.trim());
      formData.append("dob", draft.dob);
      formData.append("gender", draft.gender);
      formData.append("address", JSON.stringify({ line1: draft.line1.trim(), line2: draft.line2.trim() }));
      if (image) formData.append("image", image);

      const { data } = await axios.post(`${backendUrl}/api/user/update-profile`, formData, {
        headers: { token },
      });

      if (data.success) {
        toast.success(data.message || "Profile updated");
        setUserData(data.userData);
        setImage(null);
        setPreviewUrl("");
        setIsEdit(false);
      } else {
        toast.error(data.message || "Could not update your profile.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!userData) {
    if (profileLoading) {
      return (
        <div role="status" aria-live="polite" className="bg-canvas py-10 sm:py-12">
          <div className="container-page max-w-4xl">
            <div className="skeleton h-12 w-56" aria-hidden="true" />
            <div className="skeleton mt-8 h-80" aria-hidden="true" />
            <span className="sr-only">Loading your profile…</span>
          </div>
        </div>
      );
    }
    return (
      <div className="bg-canvas py-20">
        <div className="container-page">
          <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
            <span className="icon-tile h-14 w-14 rounded-2xl" aria-hidden="true">
              <LuUserRound className="h-6 w-6" />
            </span>
            <h1 className="mt-5 font-display text-3xl font-medium tracking-tight text-ink">Profile unavailable</h1>
            <p className="mt-2 text-sm leading-6 text-muted">We couldn&apos;t load your profile. Please refresh the page.</p>
            <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-6">
              <LuRefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }

  const contactRows = [
    { label: "Email", icon: LuMail, value: profileContactValue(userData, "email") },
    { label: "Phone", icon: LuPhone, key: "phone", value: profileContactValue(userData, "phone"), placeholder: "+91 98765 43210", error: errors.phone },
    { label: "Address line 1", icon: LuMapPin, key: "line1", value: profileContactValue(userData, "line1"), placeholder: "Street address", error: errors.line1 },
    { label: "Address line 2", icon: LuMapPin, key: "line2", value: profileContactValue(userData, "line2"), placeholder: "City, state", error: errors.line2 },
  ];

  const fieldError = (message) =>
    message ? <p className="mt-1.5 text-xs font-medium text-danger">{message}</p> : null;

  return (
    <div className="bg-canvas pb-16 pt-10 sm:pb-20 sm:pt-12">
      <div className="container-page max-w-4xl">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Account</p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
              My profile
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Keep your contact details up to date so appointments and updates reach you.
            </p>
          </div>
          {!isEdit && (
            <button type="button" onClick={startEdit} className="btn-secondary self-start sm:self-auto">
              <LuPencil className="h-4 w-4" aria-hidden="true" />
              Edit profile
            </button>
          )}
        </header>

        <div className="card mt-8 overflow-hidden">
          {/* Identity banner */}
          <div className="relative overflow-hidden border-b border-line bg-surface-2/60 px-6 py-8 sm:px-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(var(--hero-glow-a)),transparent_65%)]"
            />
            <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    className="h-24 w-24 rounded-[1.75rem] border-2 border-surface object-cover shadow-card sm:h-28 sm:w-28"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-primary-100 font-display text-3xl font-semibold text-primary-700 shadow-card sm:h-28 sm:w-28" aria-hidden="true">
                    {getInitials(userData.name)}
                  </div>
                )}
                {isEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface bg-primary text-on-primary shadow-md transition-transform hover:scale-105"
                      aria-label="Change profile photo"
                    >
                      <LuCamera className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={IMAGE_ACCEPT}
                      className="sr-only"
                      onChange={onPickImage}
                      aria-label="Profile photo"
                    />
                  </>
                )}
              </div>

              <div className="w-full min-w-0 flex-1 text-center sm:text-left">
                {isEdit ? (
                  <>
                    <label htmlFor="profile-name" className="sr-only">Full name</label>
                    <input
                      id="profile-name"
                      value={draft.name}
                      onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
                      className={`input mx-auto max-w-xs text-base font-semibold sm:mx-0 ${errors.name ? "input-error" : ""}`}
                      aria-invalid={Boolean(errors.name)}
                    />
                    {fieldError(errors.name)}
                    <p className="mt-2 text-xs text-muted">Photo: JPG, PNG, WebP or GIF up to 5 MB.</p>
                  </>
                ) : (
                  <>
                    <h2 className="font-display text-3xl font-medium tracking-tight text-ink">{userData.name}</h2>
                    <p className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-sm text-muted sm:justify-start">
                      <span className="badge badge-primary">{userData.role || "Patient"}</span>
                      <span className="break-all">{userData.email}</span>
                    </p>
                  </>
                )}
              </div>

              {!isEdit && (
                <span className="hidden shrink-0 items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-xs font-medium text-muted lg:flex">
                  <LuShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  Private to your account
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-2">
            <section aria-labelledby="profile-contact-heading">
              <h2 id="profile-contact-heading" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Contact information
              </h2>
              <dl className="mt-3 divide-y divide-line">
                {contactRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label} className={`py-4 ${isEdit && row.key ? "" : "sm:flex sm:items-start sm:justify-between sm:gap-4"}`}>
                      <dt className="flex items-center gap-2 text-sm text-muted">
                        <Icon className="h-4 w-4 shrink-0 text-muted/80" aria-hidden="true" />
                        {row.label}
                      </dt>
                      <dd className={`mt-1 min-w-0 text-sm text-ink sm:mt-0 sm:max-w-[62%] ${isEdit && row.key ? "" : "sm:text-right"}`}>
                        {isEdit && row.key ? (
                          <>
                            <label htmlFor={`profile-${row.key}`} className="sr-only">{row.label}</label>
                            <input
                              id={`profile-${row.key}`}
                              value={draft[row.key]}
                              onChange={(event) => setDraft((previous) => ({ ...previous, [row.key]: event.target.value }))}
                              placeholder={row.placeholder}
                              className={`input ${row.error ? "input-error" : ""}`}
                              aria-invalid={Boolean(row.error)}
                            />
                            {fieldError(row.error)}
                          </>
                        ) : (
                          <span className="break-words font-medium">{row.value ?? "—"}</span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>

            <section aria-labelledby="profile-basic-heading">
              <h2 id="profile-basic-heading" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Basic information
              </h2>
              <dl className="mt-3 divide-y divide-line">
                <div className={isEdit ? "py-4" : "py-4 sm:flex sm:items-start sm:justify-between sm:gap-4"}>
                  <dt className="flex items-center gap-2 text-sm text-muted">
                    <LuUserRound className="h-4 w-4 shrink-0 text-muted/80" aria-hidden="true" />
                    Gender
                  </dt>
                  <dd className={`mt-1 text-sm text-ink sm:mt-0 ${isEdit ? "" : "sm:text-right"}`}>
                    {isEdit ? (
                      <>
                        <label htmlFor="profile-gender" className="sr-only">Gender</label>
                        <select
                          id="profile-gender"
                          value={draft.gender}
                          onChange={(event) => setDraft((previous) => ({ ...previous, gender: event.target.value }))}
                          className={`input max-w-xs ${errors.gender ? "input-error" : ""}`}
                          aria-invalid={Boolean(errors.gender)}
                        >
                          <option value="">Select…</option>
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                        {fieldError(errors.gender)}
                      </>
                    ) : (
                      <span className="font-medium">{userData.gender || "—"}</span>
                    )}
                  </dd>
                </div>
                <div className={isEdit ? "py-4" : "py-4 sm:flex sm:items-start sm:justify-between sm:gap-4"}>
                  <dt className="flex items-center gap-2 text-sm text-muted">
                    <LuCalendarDays className="h-4 w-4 shrink-0 text-muted/80" aria-hidden="true" />
                    Date of birth
                  </dt>
                  <dd className={`mt-1 text-sm text-ink sm:mt-0 ${isEdit ? "" : "sm:text-right"}`}>
                    {isEdit ? (
                      <>
                        <label htmlFor="profile-dob" className="sr-only">Date of birth</label>
                        <input
                          id="profile-dob"
                          type="date"
                          value={draft.dob}
                          max={new Date().toISOString().split("T")[0]}
                          onChange={(event) => setDraft((previous) => ({ ...previous, dob: event.target.value }))}
                          className={`input max-w-xs ${errors.dob ? "input-error" : ""}`}
                          aria-invalid={Boolean(errors.dob)}
                        />
                        {fieldError(errors.dob)}
                      </>
                    ) : (
                      <span className="font-medium">{userData.dob || "—"}</span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 rounded-2xl border border-primary-100 bg-primary-50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-primary-800">
                  <LuShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Your details are safe
                </p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  We only use your contact details to manage appointments and reply to your messages.
                </p>
              </div>
            </section>
          </div>

          {isEdit && (
            <div className="flex flex-wrap justify-end gap-3 border-t border-line bg-surface-2/40 px-6 py-5 sm:px-8">
              <button type="button" onClick={cancelEdit} className="btn-secondary" disabled={saving}>
                <LuX className="h-4 w-4" aria-hidden="true" />
                Cancel
              </button>
              <button type="button" onClick={updateUserProfileData} className="btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
