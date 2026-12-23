import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Krikbuzz Live",
    short_name: "Krikbuzz",
    description: "Live cricket scorecard, predictions, and AI commentary",
    start_url: "/",
    display: "standalone",
    background_color: "#23272f",
    theme_color: "#23272f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
