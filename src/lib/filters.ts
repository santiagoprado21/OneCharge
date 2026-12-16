import { distanceKm } from "./geo";
import type { Connector, ConnectorType, LatLng, SpeedTier, Station } from "./types";

export const SPEED_TIERS: { id: SpeedTier; label: string; hint: string }[] = [
  { id: "lenta", label: "Lenta", hint: "AC hasta 22 kW" },
  { id: "rapida", label: "Rápida", hint: "DC 50-99 kW" },
  { id: "ultra", label: "Ultra", hint: "DC 100 kW o más" },
];

export const CONNECTOR_TYPES: ConnectorType[] = ["CCS2", "CCS1", "Tipo 2", "J1772", "CHAdeMO", "GB/T"];

export type SortKey = "distancia" | "precio" | "potencia";

export interface Filters {
  speeds: SpeedTier[];
  connectorTypes: ConnectorType[];
  onlyAvailable: boolean;
  favoritesOnly: boolean;
  maxPrice: number;
  sort: SortKey;
  query: string;
}

export const PRICE_LIMIT = 2500;

export const DEFAULT_FILTERS: Filters = {
  speeds: [],
  connectorTypes: [],
  onlyAvailable: false,
  favoritesOnly: false,
  maxPrice: PRICE_LIMIT,
  sort: "distancia",
  query: "",
};

export function speedTier(powerKw: number | null): SpeedTier | null {
  if (powerKw === null) return null;
  if (powerKw >= 100) return "ultra";
  if (powerKw > 22) return "rapida";
  return "lenta";
}

export function isAvailable(c: Connector) {
  return c.status === "disponible";
}

export function countActiveFilters(f: Filters): number {
  return (
    f.speeds.length +
    f.connectorTypes.length +
    (f.onlyAvailable ? 1 : 0) +
    (f.favoritesOnly ? 1 : 0) +
    (f.maxPrice < PRICE_LIMIT ? 1 : 0)
  );
}

export interface StationView {
  station: Station;
  /** Conectores que cumplen los filtros de velocidad, tipo y precio. */
  matching: Connector[];
  availableCount: number;
  minPrice: number;
  priceEstimated: boolean;
  /** null si ningún conector publica su potencia. */
  maxPower: number | null;
  distanceKm: number;
}

function connectorMatches(c: Connector, f: Filters) {
  const tier = speedTier(c.powerKw);
  if (f.speeds.length && (tier === null || !f.speeds.includes(tier))) return false;
  if (f.connectorTypes.length && !f.connectorTypes.includes(c.type)) return false;
  if (c.pricePerKwh > f.maxPrice) return false;
  if (f.onlyAvailable && !isAvailable(c)) return false;
  return true;
}

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function applyFilters(
  stations: Station[],
  f: Filters,
  origin: LatLng,
  operatorName: (id: string) => string,
): StationView[] {
  const q = normalize(f.query.trim());

  const views = stations.flatMap((station): StationView[] => {
    if (
      q &&
      !normalize(`${station.name} ${station.address} ${operatorName(station.operatorId)}`).includes(q)
    ) {
      return [];
    }
    const matching = station.connectors.filter((c) => connectorMatches(c, f));
    if (!matching.length) return [];
    const powers = matching.flatMap((c) => (c.powerKw === null ? [] : [c.powerKw]));
    const minPrice = Math.min(...matching.map((c) => c.pricePerKwh));

    return [
      {
        station,
        matching,
        availableCount: matching.filter(isAvailable).length,
        minPrice,
        priceEstimated: matching.some((c) => c.pricePerKwh === minPrice && c.priceEstimated),
        maxPower: powers.length ? Math.max(...powers) : null,
        distanceKm: distanceKm(origin, station),
      },
    ];
  });

  const byAvailability = (a: StationView, b: StationView) =>
    Number(b.availableCount > 0) - Number(a.availableCount > 0);

  const comparators: Record<SortKey, (a: StationView, b: StationView) => number> = {
    distancia: (a, b) => a.distanceKm - b.distanceKm,
    precio: (a, b) => a.minPrice - b.minPrice || a.distanceKm - b.distanceKm,
    potencia: (a, b) => (b.maxPower ?? 0) - (a.maxPower ?? 0) || a.distanceKm - b.distanceKm,
  };

  return views.sort((a, b) => byAvailability(a, b) || comparators[f.sort](a, b));
}
