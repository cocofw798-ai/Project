import type { Metadata, Viewport } from "next";
// Bricolage Grotesque for the interface and headings, Literata for reading
// lessons, and Recursive's monospace axis for code.
import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/literata/index.css";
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
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f3f7f6" }, { media: "(prefers-color-scheme: dark)", color: "#141b26" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-mode="light" data-theme="inkwell" suppressHydrationWarning>
      <head>
        {/* The app draws its own light and dark themes; "only" tells phone browsers
            not to recolour it. The boot script switches it to "only dark" when needed. */}
        <meta name="color-scheme" content="only light" suppressHydrationWarning />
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
