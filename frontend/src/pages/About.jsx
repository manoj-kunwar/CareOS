import { Link } from "react-router-dom";
import { assets } from "../assets/assets";
import { usePageMeta } from "../hooks/usePageMeta";

const highlights = [
  {
    title: "Simple booking",
    desc: "Pick a doctor, choose a day and time, and confirm your appointment online in a few taps.",
  },
  {
    title: "Doctor profiles",
    desc: "See each doctor's speciality, qualifications, experience, consultation fee and patient reviews before you book.",
  },
  {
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
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Who we are</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">About CareOS</h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Connecting patients with doctors — simply, clearly and without the phone queues.
          </p>
        </header>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-2">
          <img
            src={assets.about_image}
            alt="A doctor reviewing a patient's appointment on CareOS"
            className="w-full rounded-2xl border border-line object-cover shadow-card"
          />

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">A platform built around patients and doctors</h2>
            <p className="mt-4 text-base leading-7 text-muted">
              CareOS brings appointment booking and video consultations into one place. Patients
              can browse specialists, compare fees and reviews, and book a time that suits them.
              Doctors get a clear schedule and a simple way to meet patients online.
            </p>
            <p className="mt-4 text-base leading-7 text-muted">
              This project is an educational demonstration of a telemedicine workflow. It does
              not provide medical advice, prescriptions or emergency care.
            </p>

            <div className="mt-6 rounded-2xl border border-primary-100 bg-primary-50 p-5">
              <h3 className="text-sm font-semibold text-primary-800">Our goal</h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                Make it easy to find the right doctor and get an appointment on the calendar —
                with transparent fees, honest doctor profiles and accessible design.
              </p>
            </div>
          </div>
        </div>

        <section className="mt-16" aria-labelledby="about-highlights">
          <h2 id="about-highlights" className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            What you can do on CareOS
          </h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {highlights.map((item) => (
              <li key={item.title} className="card p-6">
                <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.desc}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 rounded-[2rem] bg-ink px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Ready to book your appointment?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Create a free account and find a specialist who fits your schedule.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/doctors" className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink hover:bg-slate-100">
              Browse doctors
            </Link>
            <Link to="/contact" className="inline-flex items-center justify-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Contact us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
