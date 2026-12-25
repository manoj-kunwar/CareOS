import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { DoctorContext } from "../../context/DoctorContext";
import { AppContext } from "../../context/AppContext";
import { apiError } from "../../context/api";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../../utils/images";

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

  if (!profileData) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="sr-only">Loading profile…</span>
      </div>
    );
  }

  const address = profileData.address || {};
  const set = (key, value) => setProfileData((previous) => ({ ...previous, [key]: value }));

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">My profile</h1>
          <p className="mt-1 text-sm text-muted">Manage the details patients see when they book you.</p>
        </div>
        {!isEdit ? (
          <button type="button" onClick={() => setIsEdit(true)} className="btn-secondary px-4 py-2 text-xs">
            Edit profile
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleCancel} disabled={uploading} className="btn-secondary px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="button" onClick={updateProfile} disabled={uploading} className="btn-primary px-4 py-2 text-xs">
              {uploading ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5">
          <div className="card overflow-hidden">
            <div className="relative aspect-square bg-primary-50">
              {previewImage || profileData.image ? (
                <img
                  src={previewImage || profileData.image}
                  alt={`Portrait of ${profileData.name || "doctor"}`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-4xl font-bold text-primary">
                  {profileData.name?.[0]?.toUpperCase() || "D"}
                </div>
              )}
              {isEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="absolute inset-x-0 bottom-0 bg-ink/75 px-3 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-ink/90"
                  >
                    {imageFile ? "Choose a different photo" : "Change photo"}
                  </button>
                  <input ref={fileRef} id="doctor-photo" type="file" accept={IMAGE_ACCEPT} onChange={handleImageChange} className="sr-only" />
                </>
              )}
              {imageFile && (
                <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  New
                </span>
              )}
            </div>

            <div className="p-4">
              {isEdit ? (
                <>
                  <label htmlFor="doctor-name" className="label">Name</label>
                  <input id="doctor-name" type="text" value={profileData.name} onChange={(event) => set("name", event.target.value)} className="input" />
                </>
              ) : (
                <p className="text-base font-semibold text-ink">{profileData.name}</p>
              )}
              <p className="mt-1 text-xs font-medium text-primary">{profileData.speciality}</p>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                <div>
                  <p className="text-xs font-semibold text-ink">Accepting patients</p>
                  <p className="text-[11px] text-muted">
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
                  className={`relative h-5 w-10 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                    profileData.available ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      profileData.available ? "translate-x-5" : "translate-x-0"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <label htmlFor="doctor-licence" className="label">Licence number</label>
            {isEdit ? (
              <input
                id="doctor-licence"
                type="text"
                value={profileData.licenceNo || ""}
                onChange={(event) => set("licenceNo", event.target.value)}
                placeholder="e.g. MCI-12345-2019"
                className="input font-mono"
              />
            ) : (
              <p className={`font-mono text-sm font-semibold ${profileData.licenceNo ? "text-ink" : "italic text-muted"}`}>
                {profileData.licenceNo || "Not provided"}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-2">
          <section className="card p-5 sm:p-6" aria-labelledby="professional-info">
            <div className="flex items-center justify-between gap-3">
              <h2 id="professional-info" className="text-sm font-semibold text-ink">Professional info</h2>
              {isEdit ? (
                <div className="flex items-center gap-2">
                  <label htmlFor="doctor-experience" className="sr-only">Experience</label>
                  <input
                    id="doctor-experience"
                    type="text"
                    value={profileData.experience}
                    onChange={(event) => set("experience", event.target.value)}
                    placeholder="e.g. 3 Year"
                    className="input w-32 py-1.5 text-center text-xs"
                  />
                </div>
              ) : (
                <span className="rounded-full border border-primary-100 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary">
                  {profileData.experience} experience
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="doctor-degree" className="label">Degree</label>
                {isEdit ? (
                  <input id="doctor-degree" type="text" value={profileData.degree} onChange={(event) => set("degree", event.target.value)} placeholder="e.g. MBBS" className="input" />
                ) : (
                  <p className="text-sm text-ink">{profileData.degree}</p>
                )}
              </div>
              <div>
                <label htmlFor="doctor-speciality" className="label">Speciality</label>
                {isEdit ? (
                  <input id="doctor-speciality" type="text" value={profileData.speciality} onChange={(event) => set("speciality", event.target.value)} placeholder="e.g. Gynaecologist" className="input" />
                ) : (
                  <p className="text-sm text-ink">{profileData.speciality}</p>
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-5">
              <label htmlFor="doctor-about" className="label">About</label>
              {isEdit ? (
                <textarea id="doctor-about" rows={4} value={profileData.about} onChange={(event) => set("about", event.target.value)} className="input resize-y" />
              ) : (
                <p className="whitespace-pre-line text-sm leading-6 text-muted">{profileData.about}</p>
              )}
            </div>
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="practice-details">
            <h2 id="practice-details" className="text-sm font-semibold text-ink">Practice details</h2>

            <div className="mt-5">
              <label htmlFor="doctor-fees" className="label">Appointment fee</label>
              {isEdit ? (
                <div className="relative w-44">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">{currency}</span>
                  <input
                    id="doctor-fees"
                    type="number"
                    min="0"
                    value={profileData.fees}
                    onChange={(event) => set("fees", event.target.value)}
                    className="input pl-7"
                  />
                </div>
              ) : (
                <p className="text-lg font-bold text-ink">{currency}{profileData.fees}</p>
              )}
            </div>

            <div className="mt-5 border-t border-line pt-5">
              <p className="label">Clinic address</p>
              {isEdit ? (
                <div className="flex flex-col gap-2">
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
                <p className="text-sm leading-6 text-muted">
                  {[address.line1, address.line2].filter(Boolean).join(", ") || "Not provided"}
                </p>
              )}
            </div>
          </section>

          {isEdit && (
            <p className="rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-xs leading-5 text-primary-800">
              Changes go live as soon as you save. Photos must be JPG or PNG under 5MB.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
