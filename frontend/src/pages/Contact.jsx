import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuArrowUpRight,
  LuBriefcase,
  LuCircleCheck,
  LuClock,
  LuMailCheck,
  LuSend,
  LuShieldAlert,
  LuUserRoundCheck,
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
            <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface-2">
              <img
                src={assets.contact_image}
                alt="A CareOS support team member ready to help"
                className="h-60 w-full object-cover sm:h-72"
                loading="lazy"
              />
              <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-2xl border border-line/70 bg-surface/95 px-4 py-3 text-xs font-medium text-ink shadow-card backdrop-blur">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700" aria-hidden="true">
                  <LuUserRoundCheck className="h-4 w-4" />
                </span>
                Messages go straight to the CareOS care team.
              </div>
            </div>

            <div className="card divide-y divide-line">
              <div className="flex gap-3.5 p-5">
                <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
                  <LuMailCheck className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Signed-in patients</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Messages sent while signed in are saved to your account so you can follow the
                    conversation from <Link to="/my-messages" className="link">My messages</Link>.
                  </p>
                </div>
              </div>
              <div className="flex gap-3.5 p-5">
                <span className="icon-tile h-10 w-10 rounded-xl" aria-hidden="true">
                  <LuClock className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Response times</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    We usually reply within one to two working days. For urgent medical concerns,
                    please contact your local emergency services instead of using this form.
                  </p>
                </div>
              </div>
              <div className="flex gap-3.5 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-warn-line bg-warn-soft text-warn" aria-hidden="true">
                  <LuShieldAlert className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink">Not an emergency channel</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Do not share sensitive medical details here. Consultations happen inside your
                    booked video appointment.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl bg-[rgb(var(--footer))] p-6 text-[rgb(var(--footer-ink))]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.25),transparent_65%)]"
              />
              <p className="flex items-center gap-2 text-sm font-semibold">
                <LuBriefcase className="h-4 w-4 text-[rgb(var(--footer-accent))]" aria-hidden="true" />
                Interested in working with us?
              </p>
              <p className="mt-1.5 text-xs leading-5 text-[rgb(var(--footer-muted))]">See current openings on the careers page.</p>
              <Link
                to="/careers"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0b1a18] transition-transform hover:-translate-y-0.5"
              >
                View careers
                <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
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
                  {!token && " Sign in first if you want a copy saved in your account."}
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
