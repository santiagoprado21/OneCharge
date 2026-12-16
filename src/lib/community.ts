import { REPORT_WHATSAPP_NUMBER } from "./config";
import type { ChargerSuggestion, ReportReason, Station, StationReport } from "./types";

export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: "no_funciona", label: "No funciona o está fuera de servicio" },
  { id: "conectores", label: "Los conectores o la potencia no coinciden" },
  { id: "precio", label: "El precio es diferente" },
  { id: "ubicacion", label: "La ubicación está mal" },
  { id: "otro", label: "Otro problema" },
];

export const REASON_LABELS = Object.fromEntries(REPORT_REASONS.map((r) => [r.id, r.label])) as Record<
  ReportReason,
  string
>;

export function reportMessage(report: StationReport, station: Station): string {
  return [
    "Reporte de cargador (OneCharge)",
    `Estación: ${station.name}${station.address ? `, ${station.address}` : ""}`,
    `Problema: ${REASON_LABELS[report.reason]}`,
    report.comment && `Comentario: ${report.comment}`,
    `Fuente: ${station.source.url}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function suggestionMessage(s: ChargerSuggestion): string {
  return [
    "Sugerencia de cargador nuevo (OneCharge)",
    `Nombre: ${s.name}`,
    s.operator && `Operador: ${s.operator}`,
    s.comment && `Comentario: ${s.comment}`,
    `Ubicación: https://www.google.com/maps?q=${s.lat.toFixed(6)},${s.lng.toFixed(6)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function whatsappUrl(text: string): string | null {
  return REPORT_WHATSAPP_NUMBER ? `https://wa.me/${REPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null;
}
