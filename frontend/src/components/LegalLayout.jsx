import { Link } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";

/** Shared reading layout for legal pages (Privacy policy, Terms & conditions). */
const LegalLayout = ({ title, lastUpdated, sections }) => (
  <div className="bg-canvas pb-16 pt-10 sm:pb-20 sm:pt-12">
    <div className="container-page max-w-5xl">
      <header className="max-w-2xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated: {lastUpdated}</p>
      </header>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[260px_1fr]">
        <nav aria-label="On this page" className="card p-5 lg:sticky lg:top-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">On this page</p>
          <ol className="mt-3 flex flex-col gap-1 text-sm">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="group flex items-baseline gap-2.5 rounded-xl px-2.5 py-2 text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <span className="w-4 shrink-0 font-mono text-[11px] text-primary">{String(index + 1).padStart(2, "0")}</span>
                  <span className="leading-snug">{section.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="card p-6 sm:p-10">
          <div className="flex flex-col gap-9">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-28">
                <h2 id={`${section.id}-heading`} className="flex items-baseline gap-3 font-display text-2xl font-medium tracking-tight text-ink">
                  <span className="font-mono text-sm text-primary" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                {section.body?.map((paragraph) => (
                  <p key={paragraph} className="mt-3 text-[15px] leading-7 text-muted">{paragraph}</p>
                ))}
                {section.items && (
                  <ul className="mt-4 flex flex-col gap-2.5">
                    {section.items.map((item) => (
                      <li key={item} className="flex gap-3 text-[15px] leading-7 text-muted">
                        <span className="mt-[0.65rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm">
            <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary-hover">
              <LuArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
            <Link to="/contact" className="text-muted underline-offset-4 hover:text-ink hover:underline">
              Questions? Contact us
            </Link>
          </div>
        </article>
      </div>
    </div>
  </div>
);

export default LegalLayout;
