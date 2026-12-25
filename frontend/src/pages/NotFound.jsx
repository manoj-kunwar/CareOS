import { Link } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";

const NotFound = () => {
  usePageMeta({
    title: "Page not found",
    description: "The page you were looking for does not exist on CareOS.",
    path: "/404",
    noindex: true,
  });

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-surface px-4 py-20 pt-32">
      <div className="w-full max-w-lg text-center">
        <p className="text-6xl font-extrabold tracking-tight text-primary">404</p>
        <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The link may be broken, or the page may have been moved. You can head back
          home or browse our specialists instead.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">Back to home</Link>
          <Link to="/doctors" className="btn-secondary">Find a doctor</Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
