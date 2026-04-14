import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);
const STORAGE_KEY = "jobportal_theme";
const LIGHT = "light";
const DARK = "dark";

function getPreferredTheme() {
  if (typeof window === "undefined") return DARK;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === LIGHT || stored === DARK) return stored;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? LIGHT : DARK;
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getPreferredTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle(LIGHT, theme === LIGHT);
    root.classList.toggle(DARK, theme === DARK);
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      isLight: theme === LIGHT,
      isDark: theme === DARK,
      toggleTheme: () => setTheme((current) => (current === LIGHT ? DARK : LIGHT)),
      setTheme,
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
