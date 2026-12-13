import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dogtoralia",
    short_name: "Dogtoralia",
    description: "Clínicas veterinarias reales en México, con cédula visible y reseñas solo de citas atendidas.",
    start_url: "/",
    display: "standalone",
    lang: "es-MX",
    background_color: "#ffffff",
    theme_color: "#00959B",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
