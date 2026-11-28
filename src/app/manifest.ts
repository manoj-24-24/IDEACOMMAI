import type { MetadataRoute } from "next";

/**
 * Web app manifest at /manifest.webmanifest.
 *
 * Served as a route so the title, description and icon list stay in one place
 * with the rest of the app metadata.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "IdeaComm AI — Speak Your Thoughts. Communicate Your Ideas.",
    short_name: "IdeaComm",
    description:
      "Speak freely and turn your thoughts into clear communication. IdeaComm AI organises your key points and writes the message for your chosen purpose, audience, tone and format.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f7fb",
    theme_color: "#4f46e5",
    categories: ["productivity", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
