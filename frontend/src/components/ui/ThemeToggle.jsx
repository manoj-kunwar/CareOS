import { LuMoon, LuSun } from "react-icons/lu";
import { useTheme } from "../../context/ThemeContext";

/** One-tap light/dark switch. The icon shows the theme you would switch to. */
const ThemeToggle = ({ className = "" }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`btn-icon ${className}`}
    >
      {isDark ? <LuSun className="h-[18px] w-[18px]" aria-hidden="true" /> : <LuMoon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
