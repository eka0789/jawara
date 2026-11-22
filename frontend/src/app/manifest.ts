import type { MetadataRoute } from "next";

// Tier 4: PWA manifest — installable web app for mobile-first UMKM owners.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JAWARA — Jaringan Bisnis B2B Indonesia",
    short_name: "JAWARA",
    description:
      "Direktori bisnis, katalog produk, dan pengadaan (RFQ) B2B untuk UMKM hingga enterprise di Jawa Tengah.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7F4",
    theme_color: "#0B1F3A",
    lang: "id",
    // Audit infra: Chrome menuntut icon ≥144px untuk installability —
    // SVG "any" memenuhi syarat Chromium; sebelumnya hanya favicon 48px.
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
