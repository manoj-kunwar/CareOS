/**
 * Display value for a contact-information row on My profile. Phone lives at
 * the top level of the user document while the address lines live under
 * `address`, which is why this mapping cannot simply read `userData[key]`.
 */
export const profileContactValue = (userData, key) => {
  if (!userData) return "—";
  if (key === "email") return userData.email || "—";
  if (key === "phone") return userData.phone || "—";
  if (key === "line1") return userData.address?.line1 || "—";
  if (key === "line2") return userData.address?.line2 || "—";
  return "—";
};
