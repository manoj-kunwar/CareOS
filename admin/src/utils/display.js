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
