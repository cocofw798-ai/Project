import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";

/** Web app manifest: lets browsers install Pawprint as a standalone app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: BRAND.name,
    short_name: BRAND.name,
    description: BRAND.description,
    start_url: "/path",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#fbf6ef",
    theme_color: "#c4502f",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Continue my trail", url: "/path", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Practice coding", url: "/coding", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
