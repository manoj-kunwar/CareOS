import { useContext, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../../utils/images";
import { SPECIALITIES } from "../../utils/specialities";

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
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be under 5MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setDocImg(file);
    setPreview(URL.createObjectURL(file));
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
    <div className="mx-auto max-w-5xl">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Add doctor</h1>
        <p className="mt-1 text-sm text-muted">Create a doctor account and public profile. They can sign in to the doctor portal immediately.</p>
      </header>

      <form onSubmit={onSubmitHandler} className="card mt-6 p-5 sm:p-7" noValidate>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-dashed border-line bg-surface">
            {preview ? (
              <img src={preview} alt="Selected doctor photo preview" className="h-full w-full object-cover object-top" />
            ) : (
              <span className="flex h-full w-full items-center justify-center px-3 text-center text-xs text-muted">
                No photo selected
              </span>
            )}
          </div>
          <div>
            <label htmlFor="add-doctor-photo" className="btn-secondary cursor-pointer px-4 py-2 text-xs">
              {preview ? "Change photo" : "Upload photo"}
            </label>
            <input ref={fileRef} id="add-doctor-photo" type="file" accept={IMAGE_ACCEPT} onChange={onImageChange} className="sr-only" />
            <p className="mt-2 text-xs text-muted">JPG, PNG, WebP or GIF, square crop works best, up to 5MB.</p>
            {docImg && (
              <button type="button" onClick={() => { if (preview) URL.revokeObjectURL(preview); setDocImg(null); setPreview(""); if (fileRef.current) fileRef.current.value = ""; }} className="mt-2 text-xs font-semibold text-red-700 underline-offset-2 hover:underline">
                Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="add-name" className="label">Full name</label>
            <input id="add-name" type="text" value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="Dr. Aarav Sharma" className="input" required />
          </div>
          <div>
            <label htmlFor="add-email" className="label">Email</label>
            <input id="add-email" type="email" autoComplete="off" value={form.email} onChange={(event) => set("email", event.target.value)} placeholder="doctor@careos.example" className="input" required />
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
                className="input pr-16"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-ink"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="add-speciality" className="label">Speciality</label>
            <select id="add-speciality" value={form.speciality} onChange={(event) => set("speciality", event.target.value)} className="input">
              {SPECIALITIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="add-degree" className="label">Degree</label>
            <input id="add-degree" type="text" value={form.degree} onChange={(event) => set("degree", event.target.value)} placeholder="MBBS, MD" className="input" required />
          </div>
          <div>
            <label htmlFor="add-experience" className="label">Experience</label>
            <select id="add-experience" value={form.experience} onChange={(event) => set("experience", event.target.value)} className="input">
              {EXPERIENCE.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="add-fees" className="label">Consultation fee (₹)</label>
            <input id="add-fees" type="number" min="0" value={form.fees} onChange={(event) => set("fees", event.target.value)} placeholder="500" className="input" required />
          </div>
          <div>
            <label htmlFor="add-address1" className="label">Street address</label>
            <input id="add-address1" type="text" value={form.address1} onChange={(event) => set("address1", event.target.value)} placeholder="Clinic name, street" className="input" required />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="add-address2" className="label">City, state and pin code</label>
            <input id="add-address2" type="text" value={form.address2} onChange={(event) => set("address2", event.target.value)} placeholder="Bengaluru, Karnataka 560001" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="add-about" className="label">About</label>
            <textarea id="add-about" rows={4} value={form.about} onChange={(event) => set("about", event.target.value)} placeholder="A short summary patients will see on your profile…" className="input resize-y" required />
          </div>
        </div>

        <div className="mt-7 flex justify-end border-t border-line pt-5">
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            {submitting ? "Adding doctor…" : "Add doctor"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddDoctor;
