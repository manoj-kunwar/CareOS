import { getInitials } from "../utils/display";

/**
 * Round (or rounded-square) avatar that falls back to initials when a photo is
 * missing. Decorative by default — the person's name is always shown as text
 * next to it.
 */
const Avatar = ({ src, name, fallback = "P", className = "h-10 w-10 rounded-full", textClass = "text-xs" }) => {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        className={`${className} shrink-0 bg-primary-50 object-cover object-top`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center bg-primary-100 font-bold text-primary-700 ${textClass}`}
    >
      {getInitials(name, fallback)}
    </span>
  );
};

export default Avatar;
