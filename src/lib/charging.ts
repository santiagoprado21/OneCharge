import { CHARGING_TIME_SCALE, DEMO_BATTERY_KWH, SIMULATION_FALLBACK_KW } from "./config";

const TAPER_SOC = 80;
const TAPER_FACTOR = 0.35;

export interface ChargingProgress {
  energyKwh: number;
  soc: number;
  elapsedMin: number;
  full: boolean;
}

/** Simula la carga: potencia completa hasta 80 % y luego reducida, como en la vida real. */
export function chargingProgress(
  connectorPowerKw: number | null,
  startSoc: number,
  startedAt: number,
  now: number,
): ChargingProgress {
  const powerKw = connectorPowerKw ?? SIMULATION_FALLBACK_KW;
  const elapsedH = (Math.max(0, now - startedAt) / 3_600_000) * CHARGING_TIME_SCALE;
  const kwhPerSoc = DEMO_BATTERY_KWH / 100;

  const fastKwh = Math.max(0, TAPER_SOC - startSoc) * kwhPerSoc;
  const fastH = fastKwh / powerKw;
  const slowKwh = (100 - Math.max(startSoc, TAPER_SOC)) * kwhPerSoc;
  const slowPower = powerKw * TAPER_FACTOR;

  let energyKwh: number;
  if (elapsedH <= fastH) {
    energyKwh = elapsedH * powerKw;
  } else {
    energyKwh = fastKwh + Math.min(slowKwh, (elapsedH - fastH) * slowPower);
  }

  const soc = Math.min(100, startSoc + energyKwh / kwhPerSoc);
  return {
    energyKwh,
    soc,
    elapsedMin: elapsedH * 60,
    full: soc >= 100,
  };
}
