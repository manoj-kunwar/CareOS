import { renderHook } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { usePageMeta, SITE_NAME } from "../hooks/usePageMeta";

describe("usePageMeta", () => {
  test("sets a unique title, description, canonical and social tags", () => {
    renderHook(() =>
      usePageMeta({ title: "Find doctors", description: "Browse specialists.", path: "/doctors" })
    );

    expect(document.title).toBe(`Find doctors | ${SITE_NAME}`);
    expect(document.head.querySelector('meta[name="description"]').content).toBe("Browse specialists.");
    expect(document.head.querySelector('link[rel="canonical"]').href).toBe(
      "https://doctor-and-patient.vercel.app/doctors"
    );
    expect(document.head.querySelector('meta[property="og:title"]').content).toBe(`Find doctors | ${SITE_NAME}`);
    expect(document.head.querySelector('meta[name="twitter:card"]').content).toBe("summary_large_image");
    expect(document.head.querySelector('meta[name="robots"]').content).toBe("index, follow");
  });

  test("noindex routes are marked noindex, nofollow", () => {
    renderHook(() => usePageMeta({ title: "Sign in", noindex: true, path: "/login" }));
    expect(document.head.querySelector('meta[name="robots"]').content).toBe("noindex, nofollow");
  });

  test("reuses existing tags instead of duplicating them", () => {
    const { rerender } = renderHook((props) => usePageMeta(props), {
      initialProps: { title: "About", description: "First", path: "/about" },
    });
    rerender({ title: "Contact", description: "Second", path: "/contact" });

    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('meta[name="description"]').content).toBe("Second");
  });
});
