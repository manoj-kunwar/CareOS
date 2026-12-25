import { useContext, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../../utils/images";
import { SPECIALITIES } from "../../utils/specialities";
import Icon from "../../components/Icon";

const EXPERIENCE = ["1 Year", "2 Years", "3 Years", "4 Years", "5 Years", "6 Years", "8 Years", "10+ Years"];

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  experience: "1 Year",
  fees: "",
  about: "",
  speciality: "General physician",
  degree: "",
  address1: "",
  address2: "",
};

const FormSection = ({ id, icon, title, description, children }) => (
  <section className="card p-5 sm:p-6" aria-labelledby={id}>
    <div className="flex items-start gap-3.5 border-b border-line pb-5">
      <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
        <Icon name={icon} className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-xl font-medium tracking-tight text-ink">{title}</h2>
        <p className="mt-0.5 text-xs leading-5 text-muted">{description}</p>
      </div>
    </div>
    <div className="pt-5">{children}</div>
  </section>
);

const AddDoctor = () => {
  const { backendUrl, aToken } = useContext(AdminContext);
  const [form, setForm] = useState(EMPTY_FORM);
  const [docImg, setDocImg] = useState(null);
  const [preview, setPreview] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const onImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!isAllowedImageFile(file)) {
      toast.error("Please choose a JPG, PNG, WebP or GIF image.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be under 5MB.");
      event.target.value = "";
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setDocImg(file);
    setPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    if (preview) URL.revokeObjectURL(preview);
    setDocImg(null);
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const clearForm = () => {
    if (preview) URL.revokeObjectURL(preview);
    setForm(EMPTY_FORM);
    setDocImg(null);
    setPreview("");
    setShowPass(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (!docImg) return toast.error("Please choose a profile photo.");
    if (form.password.length < 8) return toast.error("Password must be at least 8 characters.");
    if (form.fees === "" || Number(form.fees) < 0) return toast.error("Enter a valid consultation fee.");
    if (!form.address1.trim()) return toast.error("Street address is required.");

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("image", docImg);
      payload.append("name", form.name.trim());
      payload.append("email", form.email.trim());
      payload.append("password", form.password);
      payload.append("experience", form.experience);
      payload.append("fees", String(Number(form.fees)));
      payload.append("about", form.about.trim());
      payload.append("speciality", form.speciality);
      payload.append("degree", form.degree.trim());
      payload.append("address", JSON.stringify({ line1: form.address1.trim(), line2: form.address2.trim() }));

      const { data } = await axios.post(`${backendUrl}/api/admin/add-doctor`, payload, {
        headers: { atoken: aToken },
      });
      if (data.success) {
        toast.success(data.message || "Doctor added");
        clearForm();
      } else {
        toast.error(data.message || "Could not add the doctor.");
      }
    } catch (error) {
      toast.error(apiError(error, "Could not add the doctor."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <header>
        <p className="eyebrow">Doctors</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Add doctor</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Create a doctor account and public profile. They can sign in to the doctor portal immediately.
        </p>
      </header>

      <form onSubmit={onSubmitHandler} className="mt-6 grid items-start gap-5 xl:grid-cols-[300px_1fr]" noValidate>
        {/* Photo + guidance */}
        <aside className="card p-5 sm:p-6 xl:sticky xl:top-24">
          <h2 className="text-sm font-semibold text-ink">Profile photo</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Shown on the public doctor directory and booking page.
          </p>

          <div className="mx-auto mt-4 aspect-square w-full max-w-[15rem] overflow-hidden rounded-[1.5rem] border border-dashed border-line-strong bg-surface-2 xl:max-w-none">
            {preview ? (
              <img src={preview} alt="Selected doctor photo preview" className="h-full w-full object-cover object-top" />
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-muted">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-muted shadow-sm" aria-hidden="true">
                  <Icon name="camera" className="h-5 w-5" />
                </span>
                No photo selected
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label htmlFor="add-doctor-photo" className="btn-secondary btn-sm cursor-pointer">
              <Icon name="camera" className="h-3.5 w-3.5" />
              {preview ? "Change photo" : "Upload photo"}
            </label>
            <input
              ref={fileRef}
              id="add-doctor-photo"
              type="file"
              accept={IMAGE_ACCEPT}
              onChange={onImageChange}
              className="sr-only"
              aria-label="Doctor profile photo"
            />
            {docImg && (
              <button type="button" onClick={removePhoto} className="btn-danger">
                <Icon name="trash" className="h-3.5 w-3.5" />
                Remove photo
              </button>
            )}
          </div>

          <p className="mt-3 text-[11px] leading-5 text-muted">
            JPG, PNG, WebP or GIF · up to 5 MB · square crop works best.
          </p>

          <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-[11px] leading-5 text-muted">
            <li className="flex gap-2">
              <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              A photo is required before the profile can be created.
            </li>
            <li className="flex gap-2">
              <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              Use a temporary password of at least 8 characters and share it securely.
            </li>
            <li className="flex gap-2">
              <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              Doctors appear in the patient directory as soon as the account is saved.
            </li>
          </ul>
        </aside>

        {/* Fields */}
        <div className="flex min-w-0 flex-col gap-5">
          <FormSection
            id="add-account-heading"
            icon="user-round"
            title="Account"
            description="Sign-in credentials and the name patients will see."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="add-name" className="label">Full name</label>
                <input
                  id="add-name"
                  type="text"
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder="Dr. Aarav Sharma"
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="add-email" className="label">Email</label>
                <input
                  id="add-email"
                  type="email"
                  autoComplete="off"
                  value={form.email}
                  onChange={(event) => set("email", event.target.value)}
                  placeholder="doctor@careos.example"
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="add-password" className="label">Temporary password</label>
                <div className="relative">
                  <input
                    id="add-password"
                    type={showPass ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => set("password", event.target.value)}
                    placeholder="At least 8 characters"
                    className="input pr-12"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((visible) => !visible)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Icon name={showPass ? "eye-off" : "eye"} className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection
            id="add-professional-heading"
            icon="stethoscope"
            title="Professional details"
            description="Speciality, qualifications and consultation fee."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-speciality" className="label">Speciality</label>
                <select
                  id="add-speciality"
                  value={form.speciality}
                  onChange={(event) => set("speciality", event.target.value)}
                  className="input"
                >
                  {SPECIALITIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-degree" className="label">Degree</label>
                <input
                  id="add-degree"
                  type="text"
                  value={form.degree}
                  onChange={(event) => set("degree", event.target.value)}
                  placeholder="MBBS, MD"
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="add-experience" className="label">Experience</label>
                <select
                  id="add-experience"
                  value={form.experience}
                  onChange={(event) => set("experience", event.target.value)}
                  className="input"
                >
                  {EXPERIENCE.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-fees" className="label">Consultation fee (₹)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true">₹</span>
                  <input
                    id="add-fees"
                    type="number"
                    min="0"
                    value={form.fees}
                    onChange={(event) => set("fees", event.target.value)}
                    placeholder="500"
                    className="input pl-8"
                    required
                  />
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection
            id="add-clinic-heading"
            icon="map-pin"
            title="Clinic and about"
            description="Where the doctor practises and the summary patients read."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-address1" className="label">Street address</label>
                <input
                  id="add-address1"
                  type="text"
                  value={form.address1}
                  onChange={(event) => set("address1", event.target.value)}
                  placeholder="Clinic name, street"
                  className="input"
                  required
                />
              </div>
              <div>
                <label htmlFor="add-address2" className="label">City, state and pin code</label>
                <input
                  id="add-address2"
                  type="text"
                  value={form.address2}
                  onChange={(event) => set("address2", event.target.value)}
                  placeholder="Bengaluru, Karnataka 560001"
                  className="input"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="add-about" className="label">About</label>
                <textarea
                  id="add-about"
                  rows={4}
                  value={form.about}
                  onChange={(event) => set("about", event.target.value)}
                  placeholder="A short summary patients will see on your profile…"
                  className="input resize-y"
                  required
                />
              </div>
            </div>
          </FormSection>

          <div className="card flex flex-col-reverse gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="flex items-start gap-2 text-xs leading-5 text-muted">
              <Icon name="shield-check" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              All fields are required. The account is created immediately after you submit.
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button type="button" onClick={clearForm} disabled={submitting} className="btn-secondary">
                Reset form
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                <Icon name="plus" className="h-4 w-4" />
                {submitting ? "Adding doctor…" : "Add doctor"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddDoctor;
