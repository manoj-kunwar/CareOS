import { useContext } from "react";
import { Link } from "react-router-dom";
import { assets } from "../assets/assets";
import { AppContext } from "../context/AppContext";

const steps = [
  {
    step: "01",
    title: "Find your doctor",
    desc: "Filter specialists by speciality, rating, fee or location, and read reviews from other patients.",
  },
  {
    step: "02",
    title: "Pick a time slot",
    desc: "Choose a date and time that works for you and confirm your appointment online in a few taps.",
  },
  {
    step: "03",
    title: "Consult your way",
    desc: "Meet your doctor over a secure video call from your appointments page, then track everything in one place.",
  },
];

const Banner = () => {
  const { token } = useContext(AppContext);

  return (
    <>
      <section className="bg-surface py-16 sm:py-20" aria-labelledby="how-it-works">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">How it works</p>
            <h2 id="how-it-works" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Three simple steps to care
            </h2>
            <p className="mt-4 text-base leading-7 text-muted">
              No phone queues and no paperwork — everything happens online, from
              finding a specialist to joining your consultation.
            </p>
          </div>

          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((item) => (
              <li key={item.step} className="card p-7">
                <p className="text-sm font-bold tracking-wider text-primary">STEP {item.step}</p>
                <h3 className="mt-3 text-lg font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20" aria-labelledby="cta-heading">
        <div className="container-page">
          <div className="overflow-hidden rounded-[2rem] bg-primary px-6 py-10 text-white sm:px-12 sm:py-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full bg-primary-900/70 px-3.5 py-1.5 text-xs font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
                  Verified doctor profiles
                </p>
                <h2 id="cta-heading" className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
                  Ready to see a doctor?
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-6 text-primary-50 sm:text-base">
                  Create a free account, choose a specialist and book a time that
                  fits your day.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    to={token ? "/doctors" : "/login"}
                    state={token ? undefined : { mode: "Sign Up" }}
                    className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary transition hover:bg-primary-50"
                  >
                    {token ? "Book an appointment" : "Create account"}
                  </Link>
                  <Link
                    to="/doctors"
                    className="inline-flex items-center justify-center rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Browse doctors
                  </Link>
                </div>
              </div>

              <img
                src={assets.appointment_img}
                alt=""
                aria-hidden="true"
                width="700"
                height="560"
                loading="lazy"
                className="mx-auto hidden h-auto w-full max-w-xs object-contain lg:block"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Banner;
