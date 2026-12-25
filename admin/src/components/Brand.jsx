import { Link } from "react-router-dom";

/**
 * CareOS brand lockup for the staff workspace: an evergreen pulse tile with a
 * coral "vital" dot and an editorial wordmark. Matches the patient app's
 * brand mark; `inverted` is for the dark sidebar surface.
 *
 * `anchor` renders a plain <a> instead of a router <Link> — used on the sign-in
 * screen, which can render outside a Router (for example in unit tests).
 */
const Brand = ({
  to = "/",
  inverted = false,
  compact = false,
  label = "CareOS dashboard home",
  className = "",
  onClick,
  anchor = false,
}) => {
  const word = inverted ? "text-white" : "text-ink";
  const accentWord = inverted ? "text-[rgb(var(--sidebar-accent))]" : "text-primary";
  const tile = inverted
    ? "border border-white/15 bg-white/10 text-white"
    : "bg-primary text-on-primary shadow-[0_10px_24px_-12px_rgb(var(--primary)/0.9)]";
  const classes = `group inline-flex shrink-0 items-center gap-2.5 rounded-2xl outline-offset-4 ${className}`;

  const content = (
    <>
      <span
        className={`relative flex ${compact ? "h-9 w-9 rounded-xl" : "h-10 w-10 rounded-[0.95rem]"} items-center justify-center transition-transform duration-300 group-hover:-rotate-3 ${tile}`}
      >
        <svg
          viewBox="0 0 24 24"
          className={compact ? "h-5 w-5" : "h-6 w-6"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 12.5h3.8l2.1-6.2 3.4 11.6 2.5-8.1 1.4 2.7h5.8" />
        </svg>
        <span
          aria-hidden="true"
          className={`absolute -right-0.5 -top-0.5 ${compact ? "h-2.5 w-2.5" : "h-3 w-3"} rounded-full border-2 ${
            inverted
              ? "border-[rgb(var(--sidebar))] bg-[rgb(var(--sidebar-accent))]"
              : "border-canvas bg-accent"
          }`}
        />
      </span>
      <span className={`font-display ${compact ? "text-xl" : "text-[1.55rem]"} font-semibold leading-none tracking-tight ${word}`}>
        Care<span className={accentWord}>OS</span>
      </span>
    </>
  );

  if (anchor) {
    return (
      <a href={to} onClick={onClick} aria-label={label} className={classes}>
        {content}
      </a>
    );
  }

  return (
    <Link to={to} onClick={onClick} aria-label={label} className={classes}>
      {content}
    </Link>
  );
};

export default Brand;
