import { Link } from "react-router-dom";
import { LuArrowUpRight, LuBriefcase, LuGithub, LuMail } from "react-icons/lu";
import { usePageMeta } from "../hooks/usePageMeta";

const Careers = () => {
  usePageMeta({
    title: "Careers at CareOS",
    description: "Learn about working on CareOS and how to get in touch about future opportunities.",
    path: "/careers",
  });

  return (
    <div className="bg-canvas pb-16 pt-12 sm:pb-20 sm:pt-16">
      <div className="container-page max-w-3xl">
        <header className="text-center">
          <p className="eyebrow justify-center">Careers</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">Work on CareOS</h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted">
            CareOS is an educational telemedicine project. We don&apos;t have open paid roles right now,
            but we&apos;re always happy to hear from people interested in healthcare technology.
          </p>
        </header>

        <section className="card mt-10 overflow-hidden" aria-labelledby="open-roles">
          <div className="border-b border-line bg-surface-2/60 px-6 py-5 sm:px-8">
            <h2 id="open-roles" className="flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-ink">
              <LuBriefcase className="h-5 w-5 text-primary" aria-hidden="true" />
              Current openings
            </h2>
          </div>
          <div className="px-6 py-8 sm:px-8">
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface-2/50 px-5 py-10 text-center">
              <span className="icon-tile mx-auto" aria-hidden="true">
                <LuBriefcase className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-semibold text-ink">No open roles at the moment</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                When positions open up, they&apos;ll be listed here. In the meantime you can explore the
                code on GitHub or get in touch with the team.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/contact" className="btn-primary">
                <LuMail className="h-4 w-4" aria-hidden="true" />
                Contact the team
              </Link>
              <a
                href="https://github.com/manoj-kunwar/CareOS"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                <LuGithub className="h-4 w-4" aria-hidden="true" />
                View source on GitHub
                <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <section className="card mt-6 p-6 sm:p-8" aria-labelledby="careers-note">
          <h2 id="careers-note" className="font-display text-2xl font-medium tracking-tight text-ink">A note on this project</h2>
          <p className="mt-2 text-sm leading-7 text-muted">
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
