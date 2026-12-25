import { describe, expect, test } from "vitest";
import { formatAddress, formatCallDuration, getInitials } from "../utils/display";

describe("display formatters", () => {
  test("getInitials builds up to two uppercase initials", () => {
    expect(getInitials("Asha Rao")).toBe("AR");
    expect(getInitials("dr. vikram  singh")).toBe("DV");
    expect(getInitials("")).toBe("P");
    expect(getInitials(undefined)).toBe("P");
  });

  test("formatCallDuration renders minutes and seconds", () => {
    expect(formatCallDuration(0)).toBe("0m 0s");
    expect(formatCallDuration(65)).toBe("1m 5s");
    expect(formatCallDuration(3599)).toBe("59m 59s");
    expect(formatCallDuration(3600)).toBe("1h 0m");
    expect(formatCallDuration(7325)).toBe("2h 2m");
    expect(formatCallDuration(-10)).toBe("0m 0s");
    expect(formatCallDuration(undefined)).toBe("0m 0s");
  });

  test("formatAddress joins the address lines and skips blanks", () => {
    expect(formatAddress({ line1: "12 Patient Street", line2: "Mumbai" })).toBe("12 Patient Street, Mumbai");
    expect(formatAddress({ line1: " 12 Patient Street ", line2: "" })).toBe("12 Patient Street");
    expect(formatAddress({})).toBe("");
    expect(formatAddress(null)).toBe("");
  });
});
