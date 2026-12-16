export type ConnectorType = "Tipo 2" | "CCS2" | "CCS1" | "CHAdeMO" | "J1772" | "GB/T" | "Sin datos";

export type ConnectorStatus =
  | "disponible"
  | "ocupado"
  | "reservado"
  | "fuera_de_servicio";

export type SpeedTier = "lenta" | "rapida" | "ultra";

export interface Operator {
  id: string;
  name: string;
  color: string;
}

export interface Connector {
  id: string;
  type: ConnectorType;
  /** null cuando la fuente no publica la potencia. */
  powerKw: number | null;
  /** COP por kWh */
  pricePerKwh: number;
  priceEstimated: boolean;
  status: ConnectorStatus;
}

export interface DataSource {
  name: string;
  url: string;
}

export interface Station {
  id: string;
  name: string;
  operatorId: string;
  address: string | null;
  lat: number;
  lng: number;
  hours: string | null;
  /** Tarifa tal como la reporta la fuente, en texto libre. */
  usageCost: string | null;
  /** false cuando la fuente no publica los conectores y se muestra uno genérico. */
  connectorsVerified: boolean;
  source: DataSource;
  connectors: Connector[];
}

export interface LatLng {
  lat: number;
  lng: number;
}

export type ReportReason = "no_funciona" | "conectores" | "precio" | "ubicacion" | "otro";

export interface StationReport {
  id: string;
  stationId: string;
  reason: ReportReason;
  comment: string;
  createdAt: number;
}

export interface ChargerSuggestion {
  id: string;
  name: string;
  operator: string;
  comment: string;
  lat: number;
  lng: number;
  createdAt: number;
}

export interface PaymentMethod {
  id: string;
  label: string;
  detail: string;
}

export interface Receipt {
  stationId: string;
  stationName: string;
  operatorName: string;
  connectorLabel: string;
  energyKwh: number;
  pricePerKwh: number;
  energyCost: number;
  reservationFee: number;
  total: number;
  durationMin: number;
  paymentLabel: string;
  finishedAt: number;
}

export type Session =
  | { phase: "idle" }
  | {
      phase: "reserved";
      stationId: string;
      connectorId: string;
      paymentMethodId: string;
      createdAt: number;
      expiresAt: number;
      etaMin: number;
    }
  | {
      phase: "charging";
      stationId: string;
      connectorId: string;
      paymentMethodId: string;
      startedAt: number;
      startSoc: number;
    }
  | { phase: "completed"; receipt: Receipt }
  | { phase: "expired"; stationName: string };
