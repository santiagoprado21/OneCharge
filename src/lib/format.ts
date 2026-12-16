import type { Connector } from "./types";

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCop(value: number): string {
  return cop.format(Math.round(value));
}

export function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function formatPower(kw: number | null): string {
  if (kw === null) return "potencia sin confirmar";
  return `${Number.isInteger(kw) ? kw : kw.toFixed(1)} kW`;
}

export function connectorLabel(c: Pick<Connector, "type" | "powerKw">): string {
  return `${c.type === "Sin datos" ? "Conector sin confirmar" : c.type} · ${formatPower(c.powerKw)}`;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
