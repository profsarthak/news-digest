import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    // Keeps already-installed copies updating now that start_url has moved.
    id: "/",
    name: "NewsDigest",
    short_name: "NewsDigest",
    description: "One finite news list each morning and evening.",
    start_url: "/today",
    display: "standalone",
    background_color: "#edece3",
    theme_color: "#edece3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
