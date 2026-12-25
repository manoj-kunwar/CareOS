import { describe, expect, test } from "vitest";
import { SPECIALITIES } from "../utils/specialities";

describe("admin speciality options", () => {
  test("cover every speciality the patient app lists, without duplicates", () => {
    expect(SPECIALITIES).toEqual([
      "General physician",
      "Gynecologist",
      "Dermatologist",
      "Pediatricians",
      "Neurologist",
      "Gastroenterologist",
      "Cardiologist",
      "Ophthalmologist",
      "Orthopedic",
      "Pathologist",
      "Pulmonologist",
      "Urologist",
    ]);
    expect(new Set(SPECIALITIES).size).toBe(SPECIALITIES.length);
  });
});
