import { Link } from "react-router-dom";
import { LuArrowRight, LuCompass } from "react-icons/lu";
import { usePageMeta } from "../hooks/usePageMeta";

const NotFound = () => {
  usePageMeta({
    title: "Page not found",
    description: "The page you were looking for does not exist on CareOS.",
    path: "/404",
    noindex: true,
  });

  return (
    <section className="surface-grid flex min-h-[70vh] items-center justify-center bg-canvas px-5 py-20">
      <div className="card w-full max-w-lg px-7 py-12 text-center sm:px-10">
        <span className="icon-tile mx-auto h-14 w-14 rounded-2xl" aria-hidden="true">
          <LuCompass className="h-6 w-6" />
        </span>
        <p className="mt-6 font-display text-7xl font-medium leading-none tracking-tight text-primary">404</p>
        <h1 className="mt-5 font-display text-3xl font-medium tracking-tight text-ink">We couldn&apos;t find that page</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
          The link may be broken, or the page may have been moved. You can head back
          home or browse our specialists instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            Back to home
            <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/doctors" className="btn-secondary">Find a doctor</Link>
        </div>
      </div>
    </section>
  );
};

export default NotFound;
