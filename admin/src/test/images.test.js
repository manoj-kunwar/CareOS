import { describe, expect, test } from "vitest";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES, isAllowedImageFile } from "../utils/images";

describe("admin image picker rules", () => {
  test("accept list matches the backend upload allow-list", () => {
    expect(IMAGE_ACCEPT).toBe("image/jpeg,image/png,image/webp,image/gif");
    for (const type of ["image/jpeg", "image/png", "image/webp", "image/gif"]) {
      expect(isAllowedImageFile({ type, size: 10 })).toBe(true);
    }
    for (const type of ["image/svg+xml", "image/heic", "image/avif", "application/pdf", ""]) {
      expect(isAllowedImageFile({ type, size: 10 })).toBe(false);
    }
    expect(isAllowedImageFile(null)).toBe(false);
    expect(MAX_IMAGE_BYTES).toBe(5 * 1024 * 1024);
  });
});
