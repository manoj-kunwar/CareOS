import { describe, expect, test } from "vitest";
import { filterDoctors, matchesCity } from "../utils/doctorFilters";

const doctors = [
  {
    _id: "1",
    name: "Dr. Asha Rao",
    speciality: "Cardiologist",
    degree: "MBBS, MD",
    fees: 500,
    averageRating: 4.5,
    address: { line1: "12 MG Road", line2: "Mumbai, Maharashtra 400001" },
  },
  {
    _id: "2",
    name: "Dr. Vikram Sen",
    speciality: "Dermatologist",
    degree: "MBBS, DD",
    fees: 800,
    averageRating: 3.8,
    address: { line1: "4 Park Street", line2: "Kolkata, West Bengal 700016" },
  },
  {
    _id: "3",
    name: "Dr. Meera Iyer",
    speciality: "Cardiologist",
    degree: "MBBS, DM",
    fees: 1200,
    averageRating: 0,
    address: { city: "Pune", line1: "Baner Road", line2: "" },
  },
];

describe("matchesCity", () => {
  test("matches the city stored in line1, line2 or a city field, case-insensitively", () => {
    expect(matchesCity(doctors[0].address, "mumbai")).toBe(true);
    expect(matchesCity(doctors[0].address, "MG Road")).toBe(true);
    expect(matchesCity(doctors[2].address, "PUNE")).toBe(true);
    expect(matchesCity(doctors[1].address, "Mumbai")).toBe(false);
    expect(matchesCity(undefined, "Mumbai")).toBe(false);
    expect(matchesCity(null, "")).toBe(true);
  });
});

describe("filterDoctors", () => {
  test("returns everyone when no filters are active", () => {
    expect(filterDoctors(doctors)).toHaveLength(3);
  });

  test("filters by the city typed in the filter box", () => {
    expect(filterDoctors(doctors, { city: "Mumbai" }).map((doc) => doc._id)).toEqual(["1"]);
    expect(filterDoctors(doctors, { city: "kolkata" }).map((doc) => doc._id)).toEqual(["2"]);
    expect(filterDoctors(doctors, { city: "Pune" }).map((doc) => doc._id)).toEqual(["3"]);
  });

  test("combines speciality, search, rating and fee filters", () => {
    expect(filterDoctors(doctors, { speciality: "Cardiologist" }).map((doc) => doc._id)).toEqual(["1", "3"]);
    expect(filterDoctors(doctors, { search: "dm" }).map((doc) => doc._id)).toEqual(["3"]);
    expect(filterDoctors(doctors, { minRating: "4" }).map((doc) => doc._id)).toEqual(["1"]);
    expect(filterDoctors(doctors, { minFee: "600", maxFee: "1000" }).map((doc) => doc._id)).toEqual(["2"]);
    expect(filterDoctors(doctors, { speciality: "Cardiologist", city: "Mumbai" }).map((doc) => doc._id)).toEqual(["1"]);
    expect(filterDoctors(doctors, { city: "Atlantis" })).toEqual([]);
  });
});
