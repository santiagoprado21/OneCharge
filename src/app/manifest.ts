import type { MetadataRoute } from "next";
import { BRAND } from "@/components/BrandMark";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "OneCharge",
    short_name: "OneCharge",
    description: "Todos los cargadores para carros eléctricos en un solo mapa: filtra, reserva y paga.",
    lang: "es-CO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND.night,
    theme_color: BRAND.main,
    categories: ["navigation", "travel", "utilities"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
