import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Kitchen Agent",
    short_name: "Kitchen",
    description: "食材庫存管理與 Notion 同步",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#2d5a3d",
    icons: [
      {
        src: "/next.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
