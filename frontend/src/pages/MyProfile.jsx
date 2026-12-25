import { useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../utils/images";
import { profileContactValue } from "../utils/profile";

const PHONE_PATTERN = /^[+\d][\d\s-]{6,17}$/;

const emptyDraft = (user) => ({
  name: user?.name || "",
  phone: user?.phone || "",
  dob: user?.dob || "",
  gender: user?.gender || "",
  line1: user?.address?.line1 || "",
  line2: user?.address?.line2 || "",
});

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).map((part) => part[0]).join("").toUpperCase().slice(0, 2) || "P";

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
        <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <span className="sr-only">Loading your profile…</span>
        </div>
      );
    }
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-ink">Profile unavailable</h1>
        <p className="mt-2 text-sm text-muted">We couldn&apos;t load your profile. Please refresh the page.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-5">Reload</button>
      </div>
    );
  }

  const rows = [
    { label: "Email", value: profileContactValue(userData, "email") },
    { label: "Phone", key: "phone", value: profileContactValue(userData, "phone"), placeholder: "+91 98765 43210", error: errors.phone },
    { label: "Address line 1", key: "line1", value: profileContactValue(userData, "line1"), placeholder: "Street address", error: errors.line1 },
    { label: "Address line 2", key: "line2", value: profileContactValue(userData, "line2"), placeholder: "City, state", error: errors.line2 },
  ];

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page max-w-3xl">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My profile</h1>
          <p className="mt-1 text-sm text-muted">Keep your contact details up to date so appointments and updates reach you.</p>
        </header>

        <div className="card mt-8 overflow-hidden">
          <div className="flex flex-col items-center gap-4 border-b border-line bg-gradient-to-b from-primary-50 to-white px-6 py-8 sm:flex-row sm:items-center">
            <div className="relative">
              {avatarSrc ? (
                <img src={avatarSrc} alt="" className="h-24 w-24 rounded-full border-2 border-white object-cover shadow-card" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-100 text-2xl font-semibold text-primary">
                  {getInitials(userData.name)}
                </div>
              )}
              {isEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-md hover:bg-primary-700"
                    aria-label="Change profile photo"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </button>
                  <input ref={fileInputRef} type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={onPickImage} aria-label="Profile photo" />
                </>
              )}
            </div>

            <div className="w-full min-w-0 text-center sm:text-left">
              {isEdit ? (
                <>
                  <label htmlFor="profile-name" className="sr-only">Full name</label>
                  <input
                    id="profile-name"
                    value={draft.name}
                    onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
                    className="input mx-auto max-w-xs text-center text-base font-semibold sm:mx-0 sm:text-left"
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                </>
              ) : (
                <p className="text-xl font-semibold text-ink">{userData.name}</p>
              )}
              <p className="mt-1 text-sm text-muted">Patient · {userData.email}</p>
            </div>
          </div>

          <div className="p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Contact information</h2>
            <dl className="mt-3 divide-y divide-line">
              {rows.map((row) => (
                <div key={row.label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[160px_1fr] sm:items-center sm:gap-4">
                  <dt className="text-sm text-muted">{row.label}</dt>
                  <dd className="min-w-0 text-sm text-ink">
                    {isEdit && row.key ? (
                      <>
                        <label htmlFor={`profile-${row.key}`} className="sr-only">{row.label}</label>
                        <input
                          id={`profile-${row.key}`}
                          value={draft[row.key]}
                          onChange={(event) => setDraft((previous) => ({ ...previous, [row.key]: event.target.value }))}
                          placeholder={row.placeholder}
                          className={`input ${row.error ? "border-red-400" : ""}`}
                          aria-invalid={Boolean(row.error)}
                        />
                        {row.error && <p className="mt-1 text-xs text-red-600">{row.error}</p>}
                      </>
                    ) : (
                      <span className="break-words">{row.value ?? "—"}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <h2 className="mt-8 text-xs font-semibold uppercase tracking-wider text-muted">Basic information</h2>
            <dl className="mt-3 divide-y divide-line">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[160px_1fr] sm:items-center sm:gap-4">
                <dt className="text-sm text-muted">Gender</dt>
                <dd className="text-sm text-ink">
                  {isEdit ? (
                    <>
                      <label htmlFor="profile-gender" className="sr-only">Gender</label>
                      <select
                        id="profile-gender"
                        value={draft.gender}
                        onChange={(event) => setDraft((previous) => ({ ...previous, gender: event.target.value }))}
                        className={`input max-w-xs ${errors.gender ? "border-red-400" : ""}`}
                        aria-invalid={Boolean(errors.gender)}
                      >
                        <option value="">Select…</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                      {errors.gender && <p className="mt-1 text-xs text-red-600">{errors.gender}</p>}
                    </>
                  ) : (
                    userData.gender || "—"
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[160px_1fr] sm:items-center sm:gap-4">
                <dt className="text-sm text-muted">Date of birth</dt>
                <dd className="text-sm text-ink">
                  {isEdit ? (
                    <>
                      <label htmlFor="profile-dob" className="sr-only">Date of birth</label>
                      <input
                        id="profile-dob"
                        type="date"
                        value={draft.dob}
                        max={new Date().toISOString().split("T")[0]}
                        onChange={(event) => setDraft((previous) => ({ ...previous, dob: event.target.value }))}
                        className={`input max-w-xs ${errors.dob ? "border-red-400" : ""}`}
                        aria-invalid={Boolean(errors.dob)}
                      />
                      {errors.dob && <p className="mt-1 text-xs text-red-600">{errors.dob}</p>}
                    </>
                  ) : (
                    userData.dob || "—"
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-line pt-5">
              {isEdit ? (
                <>
                  <button type="button" onClick={cancelEdit} className="btn-secondary" disabled={saving}>
                    Cancel
                  </button>
                  <button type="button" onClick={updateUserProfileData} className="btn-primary" disabled={saving}>
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </>
              ) : (
                <button type="button" onClick={startEdit} className="btn-secondary">
                  Edit profile
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
