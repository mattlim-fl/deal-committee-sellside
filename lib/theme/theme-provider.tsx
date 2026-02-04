"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  Theme,
  ResolvedTheme,
  ThemeContext,
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
} from "./theme-context";

interface ThemeProviderProps {
  children: React.ReactNode;
  /** Default theme to use before client hydration */
  defaultTheme?: Theme;
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

const THEME_PREF_EVENT = "theme_pref_change";

function subscribeThemePref(callback: () => void) {
  if (typeof window === "undefined") return () => {};

  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) callback();
  };
  const onCustom = () => callback();

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_PREF_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_PREF_EVENT, onCustom);
  };
}

function normalizeStoredTheme(value: string | null, fallback: Theme): Theme {
  if (!value) return fallback;
  if (value === "light" || value === "dark" || value === "high-contrast" || value === "system") {
    return value;
  }
  return fallback;
}

export function ThemeProvider({
  children,
  defaultTheme = DEFAULT_THEME,
}: ThemeProviderProps) {
  const theme = useSyncExternalStore<Theme>(
    subscribeThemePref,
    () => normalizeStoredTheme(localStorage.getItem(THEME_STORAGE_KEY), defaultTheme),
    () => defaultTheme
  );

  const systemTheme = useSyncExternalStore<ResolvedTheme>(
    (callback) => {
      if (typeof window === "undefined") return () => {};
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => callback();
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    },
    () => getSystemTheme(),
    () => "dark"
  );

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
      window.dispatchEvent(new Event(THEME_PREF_EVENT));
    },
    []
  );

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
