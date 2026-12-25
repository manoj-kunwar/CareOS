/**
 * CareOS theme utilities. The chosen theme is stored as "light" | "dark" in
 * localStorage; when there is no stored choice we follow the OS preference.
 * Every helper is defensive so it also works in tests (jsdom) and in private
 * browsing modes where localStorage may throw.
 */
export const THEME_STORAGE_KEY = "careos-theme";
export const LIGHT = "light";
export const DARK = "dark";

export const THEME_COLORS = {
  [LIGHT]: "#f6f4ee",
  [DARK]: "#08100f",
};

export const normalizeTheme = (value) => (value === DARK || value === LIGHT ? value : null);

export const getStoredTheme = (storage = globalThis.localStorage) => {
  try {
    return normalizeTheme(storage?.getItem?.(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
};

export const getSystemTheme = (win = globalThis.window) => {
  try {
    return win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? DARK : LIGHT;
  } catch {
    return LIGHT;
  }
};

export const resolveInitialTheme = ({ storage, win } = {}) =>
  getStoredTheme(storage) || getSystemTheme(win);

/** Apply a theme to <html> and keep the browser chrome (theme-color) in sync. */
export const applyTheme = (
  theme,
  { root = globalThis.document?.documentElement, doc = globalThis.document } = {}
) => {
  const next = normalizeTheme(theme) || LIGHT;
  if (root) {
    root.classList.toggle(DARK, next === DARK);
    root.dataset.theme = next;
    root.style.colorScheme = next;
  }
  const meta = doc?.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[next]);
  return next;
};

export const persistTheme = (theme, storage = globalThis.localStorage) => {
  try {
    storage?.setItem?.(THEME_STORAGE_KEY, theme);
  } catch {
    /* storage unavailable (private mode) — the theme still applies for this visit */
  }
};

export const initTheme = (options) => {
  const theme = resolveInitialTheme(options);
  return applyTheme(theme, options);
};
