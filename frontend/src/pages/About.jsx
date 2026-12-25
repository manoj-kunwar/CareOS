import { createElement } from "react";
import { Link } from "react-router-dom";
import {
  LuArrowRight,
  LuBadgeCheck,
  LuCalendarCheck,
  LuHeartPulse,
  LuQuote,
  LuVideo,
} from "react-icons/lu";
import { assets, specialities } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";

const highlights = [
  {
    icon: LuCalendarCheck,
    title: "Simple booking",
    desc: "Pick a doctor, choose a day and time, and confirm your appointment online in a few taps.",
  },
  {
    icon: LuBadgeCheck,
    title: "Doctor profiles",
    desc: "See each doctor's speciality, qualifications, experience, consultation fee and patient reviews before you book.",
  },
  {
    icon: LuVideo,
    title: "Video consultations",
    desc: "Join your appointment from the “My appointments” page over a secure video room.",
  },
];

const About = () => {
  usePageMeta({
    title: "About CareOS",
    description: "CareOS is a telemedicine platform that helps patients find specialists, book appointments online and join video consultations from one calm, simple place.",
    path: "/about",
  });

  return (
    <div className="bg-canvas pb-16 sm:pb-20">
      <section className="relative overflow-hidden border-b border-line bg-surface-2/50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgb(var(--hero-glow-a)),transparent_70%)]"
        />
        <div className="container-page relative py-14 text-center sm:py-20">
          <p className="eyebrow justify-center">Who we are</p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl sm:leading-[1.06]">
            About CareOS
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            Connecting patients with doctors — simply, clearly and without the phone queues.
          </p>
        </div>
      </section>

      <div className="container-page pt-14 sm:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] border border-line bg-surface shadow-card">
              <img
                src={assets.about_image}
                alt="A doctor reviewing a patient's appointment on CareOS"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-5 py-4 shadow-lift backdrop-blur sm:left-8 sm:right-auto sm:gap-8">
              <div>
                <p className="font-display text-2xl font-semibold leading-none text-ink">{specialities.length}</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Specialities</p>
              </div>
              <div className="h-8 w-px bg-line" aria-hidden="true" />
              <div>
                <p className="font-display text-2xl font-semibold leading-none text-ink">Video</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Consultations</p>
              </div>
              <div className="h-8 w-px bg-line" aria-hidden="true" />
              <div>
                <p className="font-display text-2xl font-semibold leading-none text-ink">Online</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Booking</p>
              </div>
            </div>
          </div>

          <div className="pt-6 lg:pt-0">
            <p className="eyebrow">Our story</p>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink">
              A platform built around patients and doctors
            </h2>
            <p className="mt-5 text-base leading-7 text-muted">
              CareOS brings appointment booking and video consultations into one place. Patients
              can browse specialists, compare fees and reviews, and book a time that suits them.
              Doctors get a clear schedule and a simple way to meet patients online.
            </p>
            <p className="mt-4 text-base leading-7 text-muted">
              This project is an educational demonstration of a telemedicine workflow. It does
              not provide medical advice, prescriptions or emergency care.
            </p>

            <div className="mt-7 rounded-3xl border border-primary-100 bg-primary-50 p-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-primary-800">
                <LuHeartPulse className="h-4 w-4" aria-hidden="true" />
                Our goal
              </p>
              <p className="mt-2 text-sm leading-7 text-muted">
                Make it easy to find the right doctor and get an appointment on the calendar —
                with transparent fees, honest doctor profiles and accessible design.
              </p>
            </div>
          </div>
        </div>

        <section className="mt-20" aria-labelledby="about-highlights">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">What you can do</p>
            <h2 id="about-highlights" className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.5rem]">
              What you can do on CareOS
            </h2>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {highlights.map(({ icon: Icon, title, desc }, index) => (
              <li key={title} className="card relative overflow-hidden p-7">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-1 -top-4 select-none font-display text-[5.5rem] font-medium leading-none text-primary/[0.08]"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="icon-tile" aria-hidden="true">
                  {createElement(Icon, { className: "h-5 w-5", "aria-hidden": true })}
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{desc}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="relative mt-16 overflow-hidden rounded-[2rem] bg-[rgb(var(--footer))] px-6 py-12 text-center text-[rgb(var(--footer-ink))] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.26),transparent_65%)]"
          />
          <LuQuote className="mx-auto h-8 w-8 text-[rgb(var(--footer-accent))]" aria-hidden="true" />
          <h2 className="relative mt-5 font-display text-3xl font-medium tracking-tight sm:text-4xl">Ready to book your appointment?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-7 text-[rgb(var(--footer-muted))]">
            Create a free account and find a specialist who fits your schedule.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/doctors"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0b1a18] transition-transform hover:-translate-y-0.5"
            >
              Browse doctors
              <LuArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Contact us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
