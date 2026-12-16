import type { ReactNode } from "react";
import { speedTier } from "@/lib/filters";
import { OPERATORS_BY_ID } from "@/lib/stations";
import type { ConnectorStatus } from "@/lib/types";

const STATUS_STYLES: Record<ConnectorStatus, { label: string; className: string }> = {
  disponible: { label: "Disponible", className: "bg-green-100 text-green-800" },
  ocupado: { label: "Ocupado", className: "bg-amber-100 text-amber-800" },
  reservado: { label: "Reservado", className: "bg-blue-100 text-blue-800" },
  fuera_de_servicio: { label: "Fuera de servicio", className: "bg-gray-100 text-gray-600" },
};

export function StatusBadge({ status, mine = false }: { status: ConnectorStatus; mine?: boolean }) {
  const { label, className } = STATUS_STYLES[status];
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
      {mine ? (status === "ocupado" ? "Cargando (tú)" : "Tu reserva") : label}
    </span>
  );
}

export function OperatorBadge({ operatorId }: { operatorId: string }) {
  const operator = OPERATORS_BY_ID[operatorId];
  if (!operator) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: operator.color }} />
      {operator.name}
    </span>
  );
}

const SPEED_STYLES = {
  lenta: { label: "Lenta", className: "bg-slate-100 text-slate-700" },
  rapida: { label: "Rápida", className: "bg-sky-100 text-sky-800" },
  ultra: { label: "Ultra", className: "bg-violet-100 text-violet-800" },
};

const UNKNOWN_SPEED = { label: "Sin datos", className: "bg-gray-100 text-gray-500" };

export function SpeedBadge({ powerKw }: { powerKw: number | null }) {
  const tier = speedTier(powerKw);
  const { label, className } = tier ? SPEED_STYLES[tier] : UNKNOWN_SPEED;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{label}</span>;
}

export function Chip({
  active,
  onClick,
  children,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-emerald-600 bg-emerald-600 text-white"
          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
      }`}
    >
      {children}
    </button>
  );
}
