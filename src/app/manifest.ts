import type { MetadataRoute } from "next";
import { profile } from "@/content/profile";
import { siteDescription } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${profile.name} portfolio`,
    short_name: profile.initials,
    description: siteDescription,
    start_url: "/",
    display: "browser",
    background_color: "#f6f8fb",
    theme_color: "#1e46c2",
    // Built from the vector logo by `npm run images`.
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
