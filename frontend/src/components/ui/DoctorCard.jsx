import { Link } from "react-router-dom";
import { LuArrowUpRight, LuBadgeCheck, LuStar } from "react-icons/lu";
import { getInitials } from "../../utils/display";

/**
 * Shared doctor card. Variants:
 *  - "grid": full card for the doctors directory and home page
 *  - "compact": slimmer card for "Related doctors"
 * The whole card is an <article>; the photo and the CTA both lead to the
 * booking page, with the photo link coming first so keyboard users land there.
 */
const DoctorCard = ({ doctor, variant = "grid" }) => {
  const compact = variant === "compact";
  const rating = Number(doctor.averageRating) || 0;

  return (
    <article className={`card group relative flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift ${compact ? "rounded-[1.4rem]" : ""}`}>
      <Link
        to={`/appointment/${doctor._id}`}
        tabIndex={-1}
        aria-label={`View ${doctor.name}`}
        className={`relative block overflow-hidden bg-primary-50 ${compact ? "aspect-[4/3]" : "aspect-[5/4]"}`}
      >
        {doctor.image ? (
          <img
            src={doctor.image}
            alt={`Portrait of ${doctor.name}`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display text-4xl font-semibold text-primary" aria-hidden="true">
            {getInitials(doctor.name)}
          </span>
        )}

        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur ${
            doctor.available
              ? "border-success-line bg-success-soft/95 text-success"
              : "border-line bg-surface/95 text-muted"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${doctor.available ? "bg-success" : "bg-muted"}`} aria-hidden="true" />
          {doctor.available ? "Available" : "Unavailable"}
        </span>

        {!compact && (
          <span className="absolute bottom-3 right-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm backdrop-blur">
            ₹{doctor.fees}
          </span>
        )}
      </Link>

      <div className={`flex flex-1 flex-col ${compact ? "p-4" : "p-5"}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className={`truncate font-semibold tracking-tight text-ink ${compact ? "text-sm" : "text-[15px]"}`}>
              <Link to={`/appointment/${doctor._id}`} className="outline-offset-4 hover:text-primary">
                {doctor.name}
              </Link>
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-primary">
              {doctor.speciality}
              <LuBadgeCheck className="h-3.5 w-3.5 shrink-0" aria-label="Verified doctor profile" />
            </p>
          </div>
          {compact && <span className="shrink-0 text-sm font-semibold text-ink">₹{doctor.fees}</span>}
        </div>

        {!compact && doctor.degree && (
          <p className="mt-2 truncate text-xs text-muted">{doctor.degree}</p>
        )}
        {!compact && doctor.experience && (
          <p className="mt-0.5 text-xs text-muted">{doctor.experience} experience</p>
        )}

        <div className={`flex items-center justify-between gap-2 ${compact ? "mt-3" : "mt-auto border-t border-line pt-4"}`}>
          {rating > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <LuStar className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span className="font-semibold text-ink">{rating}</span>
              <span>({doctor.totalReviews || 0})</span>
            </span>
          ) : (
            <span className="text-xs text-muted">No reviews yet</span>
          )}

          {compact ? (
            <span className={`text-[11px] font-semibold ${doctor.available ? "text-success" : "text-muted"}`}>
              {doctor.available ? "Available" : "Unavailable"}
            </span>
          ) : (
            <Link
              to={`/appointment/${doctor._id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
            >
              Book now
              <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export default DoctorCard;
