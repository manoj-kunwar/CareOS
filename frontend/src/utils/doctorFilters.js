/**
 * True when the doctor's address matches the typed city. Doctors are stored
 * with `{ line1, line2 }` (the admin form puts "City, state and pin code" in
 * line2), so the query is matched against every address part.
 */
export const matchesCity = (address, city) => {
  const query = String(city || "").trim().toLowerCase();
  if (!query) return true;
  return [address?.city, address?.line2, address?.line1].some(
    (value) => typeof value === "string" && value.toLowerCase().includes(query)
  );
};

/** Apply the directory filters used on the Doctors page. */
export const filterDoctors = (
  doctors = [],
  { speciality = "", search = "", city = "", minRating = "", minFee = "", maxFee = "" } = {}
) => {
  const query = String(search || "").trim().toLowerCase();
  return doctors.filter((doc) => {
    if (speciality && doc.speciality !== speciality) return false;
    if (
      query &&
      !doc.name?.toLowerCase().includes(query) &&
      !doc.speciality?.toLowerCase().includes(query) &&
      !doc.degree?.toLowerCase().includes(query)
    ) {
      return false;
    }
    if (!matchesCity(doc.address, city)) return false;
    if (minRating && (doc.averageRating || 0) < Number(minRating)) return false;
    if (minFee && doc.fees < Number(minFee)) return false;
    if (maxFee && doc.fees > Number(maxFee)) return false;
    return true;
  });
};
