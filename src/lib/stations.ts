import caliData from "@/data/stations-cali.json";
import type { Connector, ConnectorStatus, ConnectorType, LatLng, Operator, Station } from "./types";

// Ubicaciones reales (scripts/update-stations.mjs). Ninguna fuente pública publica disponibilidad en vivo
// ni precios estructurados, así que el estado de los conectores se simula y el precio se estima.

interface RawConnector {
  type: string;
  powerKw: number | null;
  operational: boolean;
}

interface RawStation {
  id: string;
  name: string;
  operator: string | null;
  address: string | null;
  lat: number;
  lng: number;
  hours: string | null;
  usageCost: string | null;
  connectors: RawConnector[];
  source: { name: string; url: string };
}

interface CityDataset {
  city: { id: string; name: string; center: LatLng; radiusKm: number };
  generatedAt: string;
  sources: string[];
  stations: RawStation[];
}

const dataset = caliData as CityDataset;

export const CITY = dataset.city;
export const DATA_SOURCES = dataset.sources;
export const DATA_GENERATED_AT = dataset.generatedAt;

const UNKNOWN_OPERATOR: Operator = { id: "sin-operador", name: "Operador sin identificar", color: "#9ca3af" };
const OPERATOR_COLORS = ["#7c3aed", "#0284c7", "#ea580c", "#059669", "#db2777", "#ca8a04", "#4f46e5", "#0d9488"];

function slug(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function titleCase(s: string) {
  return s === s.toLowerCase() ? s.replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : s;
}

export const OPERATORS: Operator[] = [
  ...new Map(
    dataset.stations
      .filter((s) => s.operator)
      .map((s) => [slug(s.operator!), titleCase(s.operator!)] as const),
  ),
].map(([id, name], i) => ({ id, name, color: OPERATOR_COLORS[i % OPERATOR_COLORS.length] }));

export const OPERATORS_BY_ID: Record<string, Operator> = Object.fromEntries(
  [...OPERATORS, UNKNOWN_OPERATOR].map((o) => [o.id, o]),
);

const KNOWN_TYPES: ConnectorType[] = ["Tipo 2", "CCS2", "CCS1", "CHAdeMO", "J1772", "GB/T"];

/** COP por kWh, referencia aproximada del mercado colombiano. */
function estimatePrice(powerKw: number | null): number {
  if (powerKw === null || powerKw <= 22) return 1200;
  if (powerKw < 100) return 1800;
  return 2300;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function simulatedStatus(id: string): ConnectorStatus {
  return hash(id) % 100 < 70 ? "disponible" : "ocupado";
}

function toStation(raw: RawStation): Station {
  const verified = raw.connectors.length > 0;
  const rawConnectors: RawConnector[] = verified
    ? raw.connectors
    : [{ type: "Sin datos", powerKw: null, operational: true }];

  return {
    id: raw.id,
    name: raw.name,
    operatorId: raw.operator ? slug(raw.operator) : UNKNOWN_OPERATOR.id,
    address: raw.address,
    lat: raw.lat,
    lng: raw.lng,
    hours: raw.hours,
    usageCost: raw.usageCost,
    connectorsVerified: verified,
    source: raw.source,
    connectors: rawConnectors.map((c, i): Connector => {
      const id = `${raw.id}-${i + 1}`;
      return {
        id,
        type: KNOWN_TYPES.includes(c.type as ConnectorType) ? (c.type as ConnectorType) : "Sin datos",
        powerKw: c.powerKw,
        pricePerKwh: estimatePrice(c.powerKw),
        priceEstimated: true,
        status: c.operational ? simulatedStatus(id) : "fuera_de_servicio",
      };
    }),
  };
}

export function createStations(): Station[] {
  return dataset.stations.map(toStation);
}
