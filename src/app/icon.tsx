import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/BrandMark";

/**
 * "maskable" es para Android: el sistema recorta el ícono en círculo o en otras formas, así que va sin esquinas
 * redondeadas y con el rayo dentro de la zona segura (el 80 % central).
 */
const ICONS = [
  { id: "32", size: 32, maskable: false },
  { id: "192", size: 192, maskable: false },
  { id: "512", size: 512, maskable: false },
  { id: "maskable", size: 512, maskable: true },
];

export function generateImageMetadata() {
  return ICONS.map(({ id, size }) => ({
    id,
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const key = String(await id);
  const { size, maskable } = ICONS.find((icon) => icon.id === key) ?? ICONS[0];
  return new ImageResponse(
    maskable ? (
      <BrandMark size={size} radius={0} boltScale={0.42} />
    ) : (
      <BrandMark size={size} radius={size * 0.22} />
    ),
    { width: size, height: size },
  );
}
