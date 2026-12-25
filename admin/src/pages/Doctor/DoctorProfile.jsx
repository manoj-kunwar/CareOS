import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import { apiError } from "../../context/api";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../../utils/images";
import { formatAddress } from "../../utils/display";
import Icon from "../../components/Icon";

const ProfileSkeleton = () => (
  <div className="mx-auto max-w-6xl" role="status" aria-live="polite">
    <div className="skeleton h-9 w-52" aria-hidden="true" />
    <div className="skeleton mt-3 h-4 w-80 max-w-full" aria-hidden="true" />
    <div className="mt-7 grid items-start gap-5 lg:grid-cols-[20rem_1fr]" aria-hidden="true">
      <div className="flex flex-col gap-4">
        <div className="skeleton h-[26rem]" />
        <div className="skeleton h-24" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="skeleton h-64" />
        <div className="skeleton h-56" />
      </div>
    </div>
    <span className="sr-only">Loading profile…</span>
  </div>
);

const DoctorProfile = () => {
  const { dToken, profileData, setProfileData, getProfileData, backendUrl } =
    useContext(DoctorContext);
  const { currency } = useContext(AppContext);
  const [isEdit, setIsEdit] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (dToken) getProfileData();
  }, [dToken, getProfileData]);

  // Release the blob URL when the preview changes or the page unmounts.
  useEffect(() => {
    return () => {
      if (previewImage) URL.revokeObjectURL(previewImage);
    };
  }, [previewImage]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isAllowedImageFile(file)) {
      toast.error("Please select a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be under 5MB.");
      return;
    }
    setImageFile(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const { data } = await axios.post(`${backendUrl}/api/doctor/upload-image`, formData, {
      headers: { dtoken: dToken },
    });
    if (!data.success || !data.imageUrl) throw new Error(data.message || "Image upload failed.");
    return data.imageUrl;
  };

  const updateProfile = async () => {
    if (!profileData.name?.trim()) return toast.error("Name is required.");
    if (!profileData.degree?.trim()) return toast.error("Degree is required.");
    if (!profileData.speciality?.trim()) return toast.error("Speciality is required.");
    if (!profileData.about?.trim()) return toast.error("About is required.");
    const fees = Number(profileData.fees);
    if (!Number.isFinite(fees) || fees < 0) return toast.error("Enter a valid fee.");

    setUploading(true);
    try {
      let imageUrl = profileData.image;
      if (imageFile) imageUrl = await uploadImage(imageFile);

      const { data } = await axios.post(
        `${backendUrl}/api/doctor/update-profile`,
        {
          name: profileData.name.trim(),
          degree: profileData.degree.trim(),
          speciality: profileData.speciality.trim(),
          about: profileData.about.trim(),
          experience: profileData.experience?.trim() || "",
          fees,
          available: Boolean(profileData.available),
          licenceNo: profileData.licenceNo?.trim() || "",
          image: imageUrl,
          address: {
            line1: profileData.address?.line1?.trim() || "",
            line2: profileData.address?.line2?.trim() || "",
          },
        },
        { headers: { dtoken: dToken } }
      );

      if (data.success) {
        toast.success("Profile updated");
        setIsEdit(false);
        setImageFile(null);
        setPreviewImage(null);
        getProfileData();
      } else {
        toast.error(data.message || "Could not update your profile.");
      }
    } catch (error) {
      toast.error(apiError(error, "Could not update your profile."));
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setIsEdit(false);
    setImageFile(null);
    setPreviewImage(null);
    getProfileData();
  };

  if (!profileData) return <ProfileSkeleton />;

  const address = profileData.address || {};
  const set = (key, value) => setProfileData((previous) => ({ ...previous, [key]: value }));
  const photo = previewImage || profileData.image;
  const addressLine = formatAddress(address);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Profile</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">My profile</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Manage the details patients see when they book you.
          </p>
        </div>
        {!isEdit ? (
          <button type="button" onClick={() => setIsEdit(true)} className="btn-secondary btn-sm">
            <Icon name="pencil" className="h-3.5 w-3.5" />
            Edit profile
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleCancel} disabled={uploading} className="btn-secondary btn-sm">
              Cancel
            </button>
            <button type="button" onClick={updateProfile} disabled={uploading} className="btn-primary btn-sm">
              {uploading ? (
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-on-primary/30 border-t-on-primary"
                  aria-hidden="true"
                />
              ) : (
                <Icon name="check" className="h-3.5 w-3.5" />
              )}
              {uploading ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </header>

      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
        <div className="flex flex-col gap-4">
          <div className="card overflow-hidden">
            <div className="relative aspect-[4/5] bg-primary-50">
              {photo ? (
                <img
                  src={photo}
                  alt={`Portrait of ${profileData.name || "doctor"}`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div
                  className="flex h-full items-center justify-center font-display text-5xl font-semibold text-primary"
                  aria-hidden="true"
                >
                  {profileData.name?.[0]?.toUpperCase() || "D"}
                </div>
              )}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08100f]/70 to-transparent"
              />

              {isEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute inset-x-3 bottom-3 inline-flex items-center justify-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#0b1a18] shadow-lg backdrop-blur transition-colors hover:bg-white"
                  >
                    <Icon name="camera" className="h-3.5 w-3.5" />
                    {imageFile ? "Choose a different photo" : "Change photo"}
                  </button>
                  <input
                    ref={fileRef}
                    id="doctor-photo"
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={handleImageChange}
                    className="sr-only"
                    aria-label="Profile photo"
                  />
                </>
              )}

              {imageFile && (
                <span className="badge badge-success absolute right-3 top-3 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  New photo
                </span>
              )}
            </div>

            <div className="p-5">
              {isEdit ? (
                <>
                  <label htmlFor="doctor-name" className="label">Name</label>
                  <input
                    id="doctor-name"
                    type="text"
                    value={profileData.name || ""}
                    onChange={(event) => set("name", event.target.value)}
                    className="input"
                  />
                </>
              ) : (
                <p className="font-display text-xl font-medium leading-tight tracking-tight text-ink">
                  {profileData.name}
                </p>
              )}
              <p className="mt-1.5 text-xs font-semibold text-primary">{profileData.speciality}</p>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">Accepting patients</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-muted">
                    {profileData.available ? "Visible for new bookings" : "Hidden from new bookings"}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(profileData.available)}
                  aria-label="Accepting patients"
                  disabled={!isEdit}
                  onClick={() => set("available", !profileData.available)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-60 ${
                    profileData.available ? "bg-primary" : "bg-line-strong"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      profileData.available ? "translate-x-5" : "translate-x-0"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              <Icon name="badge-check" className="h-4 w-4 text-primary" />
              {isEdit ? (
                <label htmlFor="doctor-licence">Licence number</label>
              ) : (
                <span>Licence number</span>
              )}
            </div>
            {isEdit ? (
              <input
                id="doctor-licence"
                type="text"
                value={profileData.licenceNo || ""}
                onChange={(event) => set("licenceNo", event.target.value)}
                placeholder="e.g. MCI-12345-2019"
                className="input mt-2 font-mono"
              />
            ) : (
              <p
                className={`mt-2 font-mono text-sm font-semibold ${
                  profileData.licenceNo ? "text-ink" : "italic font-normal text-muted"
                }`}
              >
                {profileData.licenceNo || "Not provided"}
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <section className="card p-5 sm:p-6" aria-labelledby="professional-info">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
              <div className="flex items-center gap-3">
                <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
                  <Icon name="stethoscope" className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 id="professional-info" className="font-display text-xl font-medium tracking-tight text-ink">
                    Professional info
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-muted">Shown on your public doctor profile.</p>
                </div>
              </div>
              {isEdit ? (
                <div className="flex items-center gap-2">
                  <label htmlFor="doctor-experience" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Experience
                  </label>
                  <input
                    id="doctor-experience"
                    type="text"
                    value={profileData.experience || ""}
                    onChange={(event) => set("experience", event.target.value)}
                    placeholder="e.g. 3 Year"
                    className="input w-32 !px-3 !py-1.5 text-center text-xs"
                  />
                </div>
              ) : (
                <span className="badge badge-primary">
                  <Icon name="clock" className="h-3.5 w-3.5" />
                  {profileData.experience} experience
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="doctor-degree" className="label">Degree</label>
                {isEdit ? (
                  <input
                    id="doctor-degree"
                    type="text"
                    value={profileData.degree || ""}
                    onChange={(event) => set("degree", event.target.value)}
                    placeholder="e.g. MBBS"
                    className="input"
                  />
                ) : (
                  <p className="text-sm font-medium text-ink">{profileData.degree}</p>
                )}
              </div>
              <div>
                <label htmlFor="doctor-speciality" className="label">Speciality</label>
                {isEdit ? (
                  <input
                    id="doctor-speciality"
                    type="text"
                    value={profileData.speciality || ""}
                    onChange={(event) => set("speciality", event.target.value)}
                    placeholder="e.g. Gynaecologist"
                    className="input"
                  />
                ) : (
                  <p className="text-sm font-medium text-ink">{profileData.speciality}</p>
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-5">
              <label htmlFor="doctor-about" className="label">About</label>
              {isEdit ? (
                <>
                  <textarea
                    id="doctor-about"
                    rows={4}
                    value={profileData.about || ""}
                    onChange={(event) => set("about", event.target.value)}
                    placeholder="A short summary patients will read before booking…"
                    className="input resize-y"
                  />
                  <p className="mt-1.5 text-[11px] leading-5 text-muted">
                    Keep it concise and patient-friendly — this appears on your public profile.
                  </p>
                </>
              ) : (
                <p className="whitespace-pre-line text-sm leading-6 text-muted">{profileData.about}</p>
              )}
            </div>
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="practice-details">
            <div className="flex items-center gap-3 border-b border-line pb-5">
              <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
                <Icon name="map-pin" className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h2 id="practice-details" className="font-display text-xl font-medium tracking-tight text-ink">
                  Practice details
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted">Consultation fee and clinic address.</p>
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-[11rem_1fr]">
              <div>
                <label htmlFor="doctor-fees" className="label">Appointment fee</label>
                {isEdit ? (
                  <div className="relative">
                    <span
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted"
                      aria-hidden="true"
                    >
                      {currency}
                    </span>
                    <input
                      id="doctor-fees"
                      type="number"
                      min="0"
                      value={profileData.fees ?? ""}
                      onChange={(event) => set("fees", event.target.value)}
                      className="input pl-8"
                    />
                  </div>
                ) : (
                  <p className="font-display text-3xl font-medium leading-none tracking-tight text-ink tabular-nums">
                    {currency}{profileData.fees}
                  </p>
                )}
              </div>

              <div className="sm:border-l sm:border-line sm:pl-5">
                <p className="label">Clinic address</p>
                {isEdit ? (
                  <div className="flex flex-col gap-2.5">
                    <label htmlFor="doctor-address1" className="sr-only">Street address</label>
                    <input
                      id="doctor-address1"
                      type="text"
                      value={address.line1 || ""}
                      placeholder="Street address, clinic name…"
                      onChange={(event) => set("address", { ...address, line1: event.target.value })}
                      className="input"
                    />
                    <label htmlFor="doctor-address2" className="sr-only">City, state and pin code</label>
                    <input
                      id="doctor-address2"
                      type="text"
                      value={address.line2 || ""}
                      placeholder="City, state, pin code…"
                      onChange={(event) => set("address", { ...address, line2: event.target.value })}
                      className="input"
                    />
                  </div>
                ) : (
                  <p className="flex items-start gap-2 text-sm leading-6 text-muted">
                    <Icon name="map-pin" className="mt-1 h-4 w-4 shrink-0 text-primary" />
                    <span>{addressLine || "Not provided"}</span>
                  </p>
                )}
              </div>
            </div>
          </section>

          {isEdit ? (
            <p className="alert alert-info flex items-start gap-2.5">
              <Icon name="shield-check" className="mt-0.5 h-4 w-4 shrink-0" />
              Changes go live as soon as you save. Photos must be JPG, PNG, WebP or GIF and under 5 MB.
            </p>
          ) : (
            <p className="flex items-center gap-2 px-1 text-[11px] leading-5 text-muted">
              <Icon name="shield-check" className="h-3.5 w-3.5 shrink-0 text-primary" />
              Your profile is visible to patients in the doctor directory.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
