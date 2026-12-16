import { CITY } from "./stations";
import type { LatLng, PaymentMethod } from "./types";

export const DEFAULT_LOCATION: LatLng = CITY.center;

export const RESERVATION_MARGIN_MIN = 5;

/** COP. Se cobra al reservar y se descuenta del total si llegas a cargar. */
export const RESERVATION_FEE = 2000;

export const AVERAGE_CITY_SPEED_KMH = 22;

/** Batería de referencia para estimar el % de carga en la simulación. */
export const DEMO_BATTERY_KWH = 60;

/** Consumo típico de un carro eléctrico compacto (~15 kWh/100 km), para traducir kWh a autonomía. */
export const KM_PER_KWH = 6.5;

/** En la simulación, 1 segundo real equivale a este número de segundos de carga. */
export const CHARGING_TIME_SCALE = 60;

/** Potencia que asume la simulación cuando la fuente no publica la del conector (AC típica). */
export const SIMULATION_FALLBACK_KW = 7.4;

/** Número de WhatsApp (solo dígitos, con indicativo) que recibe reportes. Vacío = solo se guardan en el dispositivo. */
export const REPORT_WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_REPORT_WHATSAPP ?? "").replace(/\D/g, "");

export const OCM_ADD_LOCATION_URL = "https://openchargemap.org/poi/add";

export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: "visa", label: "Visa", detail: "•••• 4242" },
  { id: "nequi", label: "Nequi", detail: "300 •••• 1234" },
  { id: "pse", label: "PSE", detail: "Bancolombia" },
];
