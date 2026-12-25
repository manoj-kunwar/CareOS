import { describe, expect, test } from "vitest";
import { profileContactValue } from "../utils/profile";

const user = {
  email: "patient@test.local",
  phone: "+91 98765 43210",
  address: { line1: "12 Patient Street", line2: "Mumbai, Maharashtra 400001" },
};

describe("profileContactValue", () => {
  test("reads phone and both address lines from the stored user document", () => {
    expect(profileContactValue(user, "email")).toBe("patient@test.local");
    expect(profileContactValue(user, "phone")).toBe("+91 98765 43210");
    expect(profileContactValue(user, "line1")).toBe("12 Patient Street");
    expect(profileContactValue(user, "line2")).toBe("Mumbai, Maharashtra 400001");
  });

  test("falls back to an em dash for missing fields", () => {
    expect(profileContactValue({}, "phone")).toBe("—");
    expect(profileContactValue({ address: {} }, "line1")).toBe("—");
    expect(profileContactValue(null, "email")).toBe("—");
    expect(profileContactValue(user, "unknown")).toBe("—");
  });
});
