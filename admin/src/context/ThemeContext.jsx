import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./ThemeContext";
import {
  applyTheme,
  DARK,
  getStoredTheme,
  LIGHT,
  persistTheme,
  resolveInitialTheme,
} from "../utils/theme";

/**
 * Owns the light/dark theme for the admin & doctor workspace. The theme is
 * applied to <html> so portals (toasts, dialogs) and the native `color-scheme`
 * follow it.
 */
export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => applyTheme(resolveInitialTheme()));

  // Follow OS changes only while the visitor has not made an explicit choice.
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media?.addEventListener) return undefined;
    const onChange = (event) => {
      if (getStoredTheme()) return;
      const next = applyTheme(event.matches ? DARK : LIGHT);
      setThemeState(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const setTheme = useCallback((value) => {
    const next = applyTheme(value);
    persistTheme(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === DARK ? LIGHT : DARK;
      applyTheme(next);
      persistTheme(next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeProvider;
