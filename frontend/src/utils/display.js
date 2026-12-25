/** Small display formatters shared across patient pages. */

/** "Asha Rao" -> "AR"; falls back to "P" for patients with no usable name. */
export const getInitials = (name = "") =>
  String(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "P";

/** 125 seconds -> "2m 5s"; handles sub-minute and hour-long calls. */
export const formatCallDuration = (seconds = 0) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    return `${hours}h ${mins % 60}m`;
  }
  return `${mins}m ${secs}s`;
};

/** Join address parts into a single readable line, skipping blanks. */
export const formatAddress = (address) =>
  [address?.line1, address?.line2].map((part) => (part || "").trim()).filter(Boolean).join(", ");
