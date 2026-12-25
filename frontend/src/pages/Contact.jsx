import { useContext, useState } from "react";
import { Link } from "react-router-dom";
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

  const inputClass = (field) => `input ${errors[field] ? "border-red-400" : ""}`;

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Get in touch</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Contact CareOS</h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Have a question about an appointment, a doctor profile or your account? Send us a message.
          </p>
        </header>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-5">
          <div className="flex flex-col gap-5 lg:col-span-2">
            <img
              src={assets.contact_image}
              alt="A CareOS support team member ready to help"
              className="h-56 w-full rounded-2xl border border-line object-cover sm:h-64"
              loading="lazy"
            />

            <div className="card divide-y divide-line">
              <div className="p-5">
                <h2 className="text-sm font-semibold text-ink">Signed-in patients</h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Messages sent while signed in are saved to your account so you can follow the
                  conversation from <Link to="/my-messages" className="font-semibold text-primary hover:text-primary-700">My messages</Link>.
                </p>
              </div>
              <div className="p-5">
                <h2 className="text-sm font-semibold text-ink">Response times</h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  We usually reply within one to two working days. For urgent medical concerns,
                  please contact your local emergency services instead of using this form.
                </p>
              </div>
              <div className="p-5">
                <h2 className="text-sm font-semibold text-ink">Not an emergency channel</h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Do not share sensitive medical details here. Consultations happen inside your
                  booked video appointment.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-ink p-5 text-white">
              <p className="text-sm font-semibold">Interested in working with us?</p>
              <p className="mt-1 text-xs leading-5 text-slate-300">See current openings on the careers page.</p>
              <Link to="/careers" className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-slate-100">
                View careers
              </Link>
            </div>
          </div>

          <div className="card p-6 sm:p-8 lg:col-span-3">
            <h2 className="text-lg font-bold text-ink">Send us a message</h2>
            <p className="mt-1 text-sm text-muted">All fields are required.</p>

            {sentTo && (
              <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <p className="font-semibold">Message sent</p>
                <p className="mt-0.5 text-emerald-700">We&apos;ll reply to {sentTo} as soon as we can.</p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="label">Full name</label>
                  <input id="contact-name" name="name" value={form.name} onChange={handleChange} placeholder="Jane Doe" aria-invalid={Boolean(errors.name)} className={inputClass("name")} />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="contact-email" className="label">Email address</label>
                  <input id="contact-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} className={inputClass("email")} />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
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
                {errors.subject && <p className="mt-1 text-xs text-red-600">{errors.subject}</p>}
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
                {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                {loading ? "Sending…" : "Send message"}
              </button>

              <p className="text-center text-xs leading-5 text-muted">
                By submitting you agree to our{" "}
                <Link to="/privacy-policy" className="font-semibold text-primary hover:text-primary-700">Privacy policy</Link>.
                {!token && " Sign in first if you want a copy saved in your account."}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
