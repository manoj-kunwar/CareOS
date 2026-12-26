import { describe, expect, test } from "vitest";
import { formatSlotDate, specialities, specialityData } from "../assets/assets";

describe("formatSlotDate", () => {
  test("formats an API slot date as a readable day", () => {
    expect(formatSlotDate("25_12_2026")).toBe("25 Dec 2026");
    expect(formatSlotDate("1_1_2027")).toBe("1 Jan 2027");
  });

  test("returns an empty string for malformed input", () => {
    expect(formatSlotDate("")).toBe("");
    expect(formatSlotDate("not-a-date")).toBe("");
    expect(formatSlotDate("25_13_2026")).toBe("");
    expect(formatSlotDate(null)).toBe("");
  });
});

describe("specialities", () => {
  test("exposes a unique, non-empty canonical list", () => {
    expect(specialities.length).toBe(specialityData.length);
    expect(specialities.length).toBeGreaterThan(0);
    expect(new Set(specialities).size).toBe(specialities.length);
    expect(specialityData.every((item) => item.image === undefined)).toBe(true);
  });
});
