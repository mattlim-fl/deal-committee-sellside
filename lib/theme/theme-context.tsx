"use client";

import { createContext } from "react";

export type Theme = "light" | "dark" | "high-contrast" | "system";
export type ResolvedTheme = "light" | "dark" | "high-contrast";

export interface ThemeContextValue {
  /** User's selected theme preference (may be "system") */
  theme: Theme;
  /** The actual theme being applied (never "system") */
  resolvedTheme: ResolvedTheme;
  /** Update the theme preference */
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(
  undefined
);

export const THEME_STORAGE_KEY = "theme";
export const DEFAULT_THEME: Theme = "dark";
