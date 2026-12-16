import type { MetadataRoute } from "next";
import { BRAND_GREEN } from "@/components/BrandMark";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OneCharge",
    short_name: "OneCharge",
    description: "Todos los cargadores para carros eléctricos en un solo mapa: filtra, reserva y paga.",
    lang: "es-CO",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: BRAND_GREEN,
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
