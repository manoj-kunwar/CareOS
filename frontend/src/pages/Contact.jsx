import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuCircleCheck,
  LuClock,
  LuMailCheck,
  LuSend,
  LuShieldAlert,
} from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";

const subjectOptions = [
  "Appointment issue",
  "Doctor verification",
  "Technical support",
  "Feedback",
  "Other",
];

const Contact = () => {
  const { sendMessage, userData, token } = useContext(AppContext);

  const [form, setForm] = useState({
    name: userData?.name || "",
    email: userData?.email || "",
    subject: "",
    message: "",
  });
  const [sentTo, setSentTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  usePageMeta({
    title: "Contact us",
    description: "Questions about an appointment, a doctor profile or your account? Send the CareOS team a message and we'll get back to you.",
    path: "/contact",
  });

  const handleChange = (event) => {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Please enter a valid email.";
    if (!form.subject) next.subject = "Please choose a topic.";
    if (form.message.trim().length < 10) next.message = "Please add a little more detail (at least 10 characters).";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    const ok = await sendMessage({
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject,
      message: form.message.trim(),
      userId: userData?._id,
    });
    setLoading(false);

    if (ok) {
      setSentTo(form.email.trim());
      setForm({ name: userData?.name || "", email: userData?.email || "", subject: "", message: "" });
      setErrors({});
    }
  };

  const inputClass = (field) => `input ${errors[field] ? "input-error" : ""}`;
  const fieldError = (field) =>
    errors[field] ? <p className="mt-1.5 text-xs font-medium text-danger">{errors[field]}</p> : null;

  return (
    <div className="bg-canvas pb-16 pt-10 sm:pb-20 sm:pt-12">
      <div className="container-page">
        <header className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">Get in touch</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">Contact CareOS</h1>
          <p className="mt-4 text-base leading-7 text-muted">
            Have a question about an appointment, a doctor profile or your account? Send us a message.
          </p>
        </header>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-5">
          <div className="flex flex-col gap-5 lg:col-span-2">
            <div className="overflow-hidden rounded-[1.75rem] border border-line bg-surface-2">
              <img
                src={assets.contact_image}
                alt="A CareOS support team member ready to help"
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
            </div>

            <div className="card p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-ink">Before you write</h2>
              <ul className="mt-4 flex flex-col gap-3.5 text-sm leading-6 text-muted">
                <li className="flex gap-3">
                  <LuClock className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>We usually reply within one to two working days.</span>
                </li>
                <li className="flex gap-3">
                  <LuMailCheck className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {token ? (
                      <>Your messages are saved to your account — follow replies in{" "}
                        <Link to="/my-messages" className="link">My messages</Link>.</>
                    ) : (
                      <>Sign in before sending if you want a copy saved to{" "}
                        <Link to="/login" className="link">My messages</Link>.</>
                    )}
                  </span>
                </li>
                <li className="flex gap-3">
                  <LuShieldAlert className="mt-1 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
                  <span>
                    Not for emergencies — contact your local emergency services instead. Consultations
                    happen inside your booked video appointment, so avoid sharing sensitive medical
                    details here.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="card overflow-hidden lg:col-span-3">
            <div className="border-b border-line bg-surface-2/60 px-6 py-5 sm:px-8">
              <h2 className="font-display text-2xl font-medium tracking-tight text-ink">Send us a message</h2>
              <p className="mt-1 text-sm text-muted">All fields are required.</p>
            </div>

            <div className="p-6 sm:p-8">
              {sentTo && (
                <div role="status" className="alert alert-success mb-6 flex items-start gap-3">
                  <LuCircleCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Message sent</p>
                    <p className="mt-0.5">We&apos;ll reply to {sentTo} as soon as we can.</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="label">Full name</label>
                    <input id="contact-name" name="name" value={form.name} onChange={handleChange} placeholder="Jane Doe" aria-invalid={Boolean(errors.name)} className={inputClass("name")} />
                    {fieldError("name")}
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="label">Email address</label>
                    <input id="contact-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} className={inputClass("email")} />
                    {fieldError("email")}
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="label">Subject</label>
                  <select id="contact-subject" name="subject" value={form.subject} onChange={handleChange} aria-invalid={Boolean(errors.subject)} className={inputClass("subject")}>
                    <option value="">Select a topic…</option>
                    {subjectOptions.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                  {fieldError("subject")}
                </div>

                <div>
                  <label htmlFor="contact-message" className="label">Message</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    maxLength={2000}
                    value={form.message}
                    onChange={handleChange}
                    placeholder="How can we help?"
                    aria-invalid={Boolean(errors.message)}
                    className={`${inputClass("message")} resize-y`}
                  />
                  {fieldError("message")}
                </div>

                <button type="submit" disabled={loading} className="btn-primary mt-1 w-full py-3">
                  <LuSend className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Sending…" : "Send message"}
                </button>

                <p className="text-center text-xs leading-5 text-muted">
                  By submitting you agree to our{" "}
                  <Link to="/privacy-policy" className="font-semibold text-primary hover:text-primary-hover">Privacy policy</Link>.
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
