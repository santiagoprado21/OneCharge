import { AVERAGE_CITY_SPEED_KMH } from "./config";
import type { LatLng } from "./types";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Estimación simple: distancia en línea recta * 1.3 (calles) a velocidad promedio urbana. */
export function etaMinutes(km: number): number {
  return Math.max(1, Math.round(((km * 1.3) / AVERAGE_CITY_SPEED_KMH) * 60));
}

/** En el celular abre la app de Waze directo en navegación; en el computador abre Waze en la web. */
export function wazeUrl(to: LatLng): string {
  return `https://waze.com/ul?ll=${to.lat},${to.lng}&navigate=yes`;
}

export function googleMapsUrl(to: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`;
}
