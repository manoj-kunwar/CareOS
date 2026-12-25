import { describe, expect, test } from "vitest";
import {
  applyTheme,
  DARK,
  getStoredTheme,
  getSystemTheme,
  initTheme,
  LIGHT,
  normalizeTheme,
  persistTheme,
  resolveInitialTheme,
  THEME_COLORS,
  THEME_STORAGE_KEY,
} from "../utils/theme";

const memoryStorage = () => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  };
};

const fakeRoot = () => {
  const classes = new Set();
  return {
    classList: {
      toggle: (name, force) => {
        if (force) classes.add(name);
        else classes.delete(name);
        return force;
      },
      contains: (name) => classes.has(name),
    },
    dataset: {},
    style: {},
  };
};

const fakeMeta = () => {
  const attrs = {};
  return {
    setAttribute: (name, value) => {
      attrs[name] = value;
    },
    getAttribute: (name) => attrs[name],
  };
};

describe("theme utilities", () => {
  test("normalizes only known themes", () => {
    expect(normalizeTheme("dark")).toBe(DARK);
    expect(normalizeTheme("light")).toBe(LIGHT);
    expect(normalizeTheme("sepia")).toBeNull();
    expect(normalizeTheme(null)).toBeNull();
  });

  test("reads and persists the stored theme", () => {
    const storage = memoryStorage();
    expect(getStoredTheme(storage)).toBeNull();
    persistTheme(DARK, storage);
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe(DARK);
    expect(getStoredTheme(storage)).toBe(DARK);
  });

  test("degrades gracefully when storage throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(getStoredTheme(broken)).toBeNull();
    expect(() => persistTheme(DARK, broken)).not.toThrow();
  });

  test("falls back to the OS preference when nothing is stored", () => {
    const darkWin = { matchMedia: () => ({ matches: true }) };
    const lightWin = { matchMedia: () => ({ matches: false }) };
    const noMatchMedia = {};
    expect(getSystemTheme(darkWin)).toBe(DARK);
    expect(getSystemTheme(lightWin)).toBe(LIGHT);
    expect(getSystemTheme(noMatchMedia)).toBe(LIGHT);

    const storage = memoryStorage();
    expect(resolveInitialTheme({ storage, win: darkWin })).toBe(DARK);
    persistTheme(LIGHT, storage);
    expect(resolveInitialTheme({ storage, win: darkWin })).toBe(LIGHT);
  });

  test("applyTheme updates the root element and theme-color meta", () => {
    const root = fakeRoot();
    const meta = fakeMeta();
    const doc = { querySelector: () => meta };

    expect(applyTheme(DARK, { root, doc })).toBe(DARK);
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.dataset.theme).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
    expect(meta.getAttribute("content")).toBe(THEME_COLORS.dark);

    expect(applyTheme(LIGHT, { root, doc })).toBe(LIGHT);
    expect(root.classList.contains("dark")).toBe(false);
    expect(root.dataset.theme).toBe("light");
    expect(meta.getAttribute("content")).toBe(THEME_COLORS.light);
  });

  test("applyTheme treats unknown input as light and tolerates a missing meta tag", () => {
    const root = fakeRoot();
    expect(applyTheme("neon", { root, doc: { querySelector: () => null } })).toBe(LIGHT);
    expect(root.dataset.theme).toBe("light");
  });

  test("initTheme resolves and applies in one call", () => {
    const root = fakeRoot();
    const meta = fakeMeta();
    const storage = memoryStorage();
    persistTheme(DARK, storage);
    const applied = initTheme({ storage, root, doc: { querySelector: () => meta } });
    expect(applied).toBe(DARK);
    expect(root.classList.contains("dark")).toBe(true);
    expect(meta.getAttribute("content")).toBe(THEME_COLORS.dark);
  });
});
