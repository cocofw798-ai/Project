import type { Metadata, Viewport } from "next";
// One family for everything: Recursive's casual axis for headings, linear for
// reading, and its monospace axis for code.
import "@fontsource-variable/recursive/full.css";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { Providers } from "@/components/shell/Providers";
import { BRAND } from "@/config/brand";
import { themeBootScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  // The app has its own light and dark themes. Saying so stops phone browsers
  // with "dark mode for websites" from inverting the page (and turning Ink grey).
  colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#eef0f4" }, { media: "(prefers-color-scheme: dark)", color: "#12142a" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-mode="light" data-theme="inkwell" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript(BRAND.storageKey) }} />
      </head>
      <body className="min-h-full">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
