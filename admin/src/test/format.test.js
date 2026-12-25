import { describe, expect, test } from "vitest";
import { calculateAge, slotDateFormat } from "../context/format";

describe("slotDateFormat", () => {
  test("formats API slot dates", () => {
    expect(slotDateFormat("25_12_2026")).toBe("25 Dec 2026");
    expect(slotDateFormat("1_1_2027")).toBe("1 Jan 2027");
  });

  test("handles missing or malformed dates", () => {
    expect(slotDateFormat("")).toBe("");
    expect(slotDateFormat("bad")).toBe("");
    expect(slotDateFormat("1_99_2026")).toBe("");
  });
});

describe("calculateAge", () => {
  test("subtracts a year before the birthday has passed", () => {
    const now = new Date();
    const birthdayToday = new Date(now.getFullYear() - 30, now.getMonth(), now.getDate());
    const dob = `${birthdayToday.getFullYear()}-${String(birthdayToday.getMonth() + 1).padStart(2, "0")}-${String(
      birthdayToday.getDate()
    ).padStart(2, "0")}`;
    expect(calculateAge(dob)).toBe(30);
  });

  test("returns N/A for missing or invalid dates", () => {
    expect(calculateAge("")).toBe("N/A");
    expect(calculateAge("Not Selected")).toBe("N/A");
    expect(calculateAge("not-a-date")).toBe("N/A");
  });
});
