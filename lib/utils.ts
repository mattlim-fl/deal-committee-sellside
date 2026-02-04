import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number as USD currency without cents.
 * Returns "\u2014" for null values.
 */
export function formatCurrency(value: number | null): string {
  if (value === null) return "\u2014";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Formats a number as a multiple (e.g., "2.5x").
 * Returns "\u2014" for null values.
 */
export function formatMultiple(value: number | null): string {
  if (value === null) return "\u2014";
  return `${value.toFixed(1)}x`;
}
