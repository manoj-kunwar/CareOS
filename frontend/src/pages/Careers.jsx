import { Link } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";

const Careers = () => {
  usePageMeta({
    title: "Careers at CareOS",
    description: "Learn about working on CareOS and how to get in touch about future opportunities.",
    path: "/careers",
  });

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page max-w-3xl">
        <header className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Careers</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Work on CareOS</h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-muted">
            CareOS is an educational telemedicine project. We don&apos;t have open paid roles right now,
            but we&apos;re always happy to hear from people interested in healthcare technology.
          </p>
        </header>

        <section className="card mt-10 p-6 sm:p-8" aria-labelledby="open-roles">
          <h2 id="open-roles" className="text-lg font-semibold text-ink">Current openings</h2>
          <div className="mt-4 rounded-xl border border-line bg-surface px-5 py-8 text-center">
            <p className="text-base font-semibold text-ink">No open roles at the moment</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              When positions open up, they&apos;ll be listed here. In the meantime you can explore the
              code on GitHub or get in touch with the team.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/contact" className="btn-primary">Contact the team</Link>
            <a
              href="https://github.com/manoj-kunwar/CareOS"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              View source on GitHub
            </a>
          </div>
        </section>

        <section className="mt-8 card p-6 sm:p-8" aria-labelledby="careers-note">
          <h2 id="careers-note" className="text-lg font-semibold text-ink">A note on this project</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            CareOS is a demonstration application for learning how a telemedicine product fits
            together: a patient web app, an admin and doctor panel, and an API. Contributions,
            bug reports and suggestions are welcome through the contact page.
          </p>
        </section>
      </div>
    </div>
  );
};

export default Careers;
