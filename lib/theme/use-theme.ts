"use client";

import { useContext } from "react";
import { ThemeContext, ThemeContextValue } from "./theme-context";

/**
 * Hook to access and control the current theme.
 *
 * @example
 * ```tsx
 * const { theme, resolvedTheme, setTheme } = useTheme();
 *
 * // theme = user's preference ("light" | "dark" | "high-contrast" | "system")
 * // resolvedTheme = actual applied theme (never "system")
 *
 * setTheme("light"); // Switch to light theme
 * setTheme("system"); // Follow OS preference
 * ```
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
