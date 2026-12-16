import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/BrandMark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS redondea las esquinas por su cuenta, así que el ícono va a sangre.
export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={180} radius={0} />, size);
}
