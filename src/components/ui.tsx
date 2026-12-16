import { MapPinned, Navigation, X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { speedTier } from "@/lib/filters";
import { googleMapsUrl, wazeUrl } from "@/lib/geo";
import { OPERATORS_BY_ID } from "@/lib/stations";
import type { ConnectorStatus, LatLng } from "@/lib/types";

const STATUS_STYLES: Record<ConnectorStatus, { label: string; className: string }> = {
  disponible: { label: "Disponible", className: "bg-green-100 text-green-800" },
  ocupado: { label: "Ocupado", className: "bg-amber-100 text-amber-800" },
  reservado: { label: "Reservado", className: "bg-brand-100 text-brand-800" },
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

export function NavigateButtons({ to }: { to: LatLng }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <a
        href={wazeUrl(to)}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#33ccff] py-2.5 text-sm font-semibold text-gray-900 hover:brightness-95"
      >
        <Navigation className="h-4 w-4" /> Ir con Waze
      </a>
      <a
        href={googleMapsUrl(to)}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-surface py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
      >
        <MapPinned className="h-4 w-4" /> Google Maps
      </a>
    </div>
  );
}

export function Sheet({
  title,
  eyebrow,
  onClose,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <div
      className="fixed inset-0 z-[1000] flex animate-fade-in items-end justify-center bg-black/40 md:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-xl md:animate-fade-up md:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {eyebrow}
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 hover:bg-gray-100" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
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
      className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-gray-200 bg-surface text-gray-700 hover:border-gray-300"
      }`}
    >
      {children}
    </button>
  );
}
