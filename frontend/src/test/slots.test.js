import { describe, expect, test } from "vitest";
import {
  buildDays,
  buildSlotsForDay,
  formatSlotTime,
  isSlotTaken,
  normaliseSlotTime,
} from "../utils/slots";

describe("formatSlotTime", () => {
  test("formats hours in canonical 12-hour form regardless of locale", () => {
    expect(formatSlotTime(10, 0)).toBe("10:00 AM");
    expect(formatSlotTime(0, 0)).toBe("12:00 AM");
    expect(formatSlotTime(12, 0)).toBe("12:00 PM");
    expect(formatSlotTime(19, 30)).toBe("7:30 PM");
    expect(formatSlotTime(21, 0)).toBe("9:00 PM");
  });
});

describe("buildSlotsForDay", () => {
  test("creates 22 half-hour slots between 10:00 and 21:00", () => {
    const day = new Date(2027, 0, 15, 0, 0, 0, 0);
    const slots = buildSlotsForDay(day, new Date(2027, 0, 15, 9, 0, 0));
    expect(slots).toHaveLength(22);
    expect(slots[0]).toEqual({ time: "10:00 AM", isPast: false });
    expect(slots.at(-1)).toEqual({ time: "8:30 PM", isPast: false });
    expect(new Set(slots.map((slot) => slot.time)).size).toBe(22);
  });

  test("marks slots at or before now as past", () => {
    const day = new Date(2027, 0, 15, 0, 0, 0, 0);
    const slots = buildSlotsForDay(day, new Date(2027, 0, 15, 12, 15, 0));
    expect(slots.find((slot) => slot.time === "12:00 PM").isPast).toBe(true);
    expect(slots.find((slot) => slot.time === "12:30 PM").isPast).toBe(false);
  });
});

describe("buildDays", () => {
  test("builds seven consecutive days starting at the given date", () => {
    const days = buildDays(new Date(2026, 11, 30, 15, 30));
    expect(days).toHaveLength(7);
    expect(days[0].key).toBe("30_12_2026");
    expect(days[0].isToday).toBe(true);
    expect(days[1].key).toBe("31_12_2026");
    expect(days[2].key).toBe("1_1_2027");
    expect(days[6].key).toBe("5_1_2027");
    expect(days[0].date.getHours()).toBe(0);
  });
});

describe("isSlotTaken", () => {
  test("matches canonical and legacy spellings of the same time", () => {
    expect(isSlotTaken(["10:00 AM"], "10:00 AM")).toBe(true);
    expect(isSlotTaken(["10:00 am"], "10:00 AM")).toBe(true);
    expect(isSlotTaken(["07:30 PM"], "7:30 PM")).toBe(true);
    expect(isSlotTaken(["7:30\u202fPM"], "7:30 PM")).toBe(true);
    expect(isSlotTaken(["10:00 AM"], "10:30 AM")).toBe(false);
    expect(isSlotTaken([], "10:00 AM")).toBe(false);
    expect(isSlotTaken(undefined, "10:00 AM")).toBe(false);
  });

  test("normaliseSlotTime rejects values that are not clock times", () => {
    expect(normaliseSlotTime("14:00")).toBeNull();
    expect(normaliseSlotTime("13:00 PM")).toBeNull();
    expect(normaliseSlotTime("")).toBeNull();
    expect(normaliseSlotTime(null)).toBeNull();
  });
});
