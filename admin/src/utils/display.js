/** Small display formatters shared across the admin and doctor workspace. */

/** "Asha Rao" -> "AR"; falls back to the provided fallback for unnamed records. */
export const getInitials = (name = "", fallback = "P") =>
  String(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || fallback;

/** Join address parts into a single readable line, skipping blanks. */
export const formatAddress = (address) =>
  [address?.line1, address?.line2]
    .map((part) => (part || "").trim())
    .filter(Boolean)
    .join(", ");

/** 125 -> "2m 5s"; handles sub-minute and hour-long calls. */
export const formatCallDuration = (seconds = 0) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${mins}m ${secs}s`;
};
