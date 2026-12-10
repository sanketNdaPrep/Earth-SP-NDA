import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EARTH SP NDA",
    short_name: "EARTH SP NDA",
    description: "Free study material, flashcards, mock tests and mentor guidance for NDA, CDS and AFCAT aspirants.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "en-IN",
    categories: ["education"],
    background_color: "#191a1e",
    theme_color: "#191a1e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Study material", short_name: "Notes", url: "/study-material", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Flashcards", short_name: "Flashcards", url: "/flashcards", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Quizzes", short_name: "Quizzes", url: "/quizzes", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
  };
}
