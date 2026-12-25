import { createContext, useContext } from "react";
import { LIGHT } from "../utils/theme";

/** Shared theme context + hook (kept separate from the provider for fast refresh). */
export const ThemeContext = createContext({ theme: LIGHT, setTheme: () => {}, toggleTheme: () => {} });

export const useTheme = () => useContext(ThemeContext);
