export type ConnectorType = "Tipo 2" | "CCS2" | "CHAdeMO" | "J1772";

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
  powerKw: number;
  /** COP por kWh */
  pricePerKwh: number;
  status: ConnectorStatus;
}

export interface Station {
  id: string;
  name: string;
  operatorId: string;
  address: string;
  lat: number;
  lng: number;
  hours: string;
  amenities: string[];
  rating: number;
  connectors: Connector[];
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface PaymentMethod {
  id: string;
  label: string;
  detail: string;
}

export interface Receipt {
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
