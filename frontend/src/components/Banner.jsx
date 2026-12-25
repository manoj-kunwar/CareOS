import { createElement, useContext } from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuCalendarCheck, LuSearch, LuShieldCheck, LuVideo } from "react-icons/lu";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";

const steps = [
  {
    step: "01",
    icon: LuSearch,
    title: "Find your doctor",
    desc: "Filter specialists by speciality, rating, fee or location, and read reviews from other patients.",
  },
  {
    step: "02",
    icon: LuCalendarCheck,
    title: "Pick a time slot",
    desc: "Choose a date and time that works for you and confirm your appointment online in a few taps.",
  },
  {
    step: "03",
    icon: LuVideo,
    title: "Consult your way",
    desc: "Meet your doctor over a secure video call from your appointments page, then track everything in one place.",
  },
];

const Banner = () => {
  const { token } = useContext(AppContext);

  return (
    <>
      <section className="border-t border-line bg-surface-2/60 py-16 sm:py-24" aria-labelledby="how-it-works">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">How it works</p>
          <h2 id="how-it-works" className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
            Three simple steps to care
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">
            No phone queues and no paperwork — everything happens online, from
            finding a specialist to joining your consultation.
          </p>
        </div>

        <ol className="relative mt-14 grid gap-5 md:grid-cols-3">
          {steps.map(({ step, icon: Icon, title, desc }) => (
            <li key={step} className="card relative overflow-hidden p-7">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-1 -top-4 select-none font-display text-[5.5rem] font-medium leading-none text-primary/[0.08]"
              >
                {step}
              </span>
              <span className="icon-tile" aria-hidden="true">
                {createElement(Icon, { className: "h-5 w-5", "aria-hidden": true })}
              </span>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Step {step}</p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-canvas py-16 sm:py-24" aria-labelledby="cta-heading">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-[rgb(var(--footer))] px-6 py-12 text-[rgb(var(--footer-ink))] shadow-lift sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.28),transparent_65%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(219,84,62,0.22),transparent_65%)]"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold">
                <LuShieldCheck className="h-4 w-4 text-[rgb(var(--footer-accent))]" aria-hidden="true" />
                Verified doctor profiles
              </p>
              <h2 id="cta-heading" className="mt-6 font-display text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl">
                Ready to see a doctor?
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-[rgb(var(--footer-muted))] sm:text-base">
                Create a free account, choose a specialist and book a time that
                fits your day.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={token ? "/doctors" : "/login"}
                  state={token ? undefined : { mode: "Sign Up" }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0b1a18] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  {token ? "Book an appointment" : "Create account"}
                  <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/doctors"
                  className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Browse doctors
                </Link>
              </div>
            </div>

            <div className="relative hidden justify-center lg:flex">
              <div aria-hidden="true" className="absolute inset-0 m-auto h-64 w-64 rounded-full border border-white/10 bg-white/5" />
              <img
                src={assets.appointment_img}
                alt=""
                aria-hidden="true"
                width="700"
                height="560"
                loading="lazy"
                className="relative h-auto w-full max-w-xs object-contain drop-shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Banner;
