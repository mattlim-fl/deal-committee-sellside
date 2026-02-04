import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Deal Committee — Sell Side",
  description: "AI-powered sell-side deal management",
};

// Inline script to prevent theme flash on page load
// This runs before React hydrates, reading from localStorage
const themeScript = `
(function() {
  const STORAGE_KEY = 'theme';
  const DEFAULT_THEME = 'dark';

  function getSystemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function getTheme() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && ['light', 'dark', 'high-contrast', 'system'].includes(stored)) {
        return stored === 'system' ? getSystemTheme() : stored;
      }
    } catch (e) {}
    return DEFAULT_THEME;
  }

  document.documentElement.setAttribute('data-theme', getTheme());
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="min-h-screen bg-bg-primary text-text-primary font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
