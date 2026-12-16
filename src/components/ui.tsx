import { MapPinned, Navigation, X } from "lucide-react";
import { useId, useRef, type PointerEvent, type ReactNode } from "react";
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
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startY: number; startTime: number; dy: number } | null>(null);

  function moveTo(offset: string, animate: boolean) {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.transition = animate ? "translate 0.22s ease-out" : "none";
    panel.style.translate = offset;
  }

  // Arrastrar hacia abajo desde el encabezado cierra la hoja, como en las apps nativas.
  const dragHandlers = {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (window.matchMedia("(min-width: 768px)").matches) return;
      if ((e.target as HTMLElement).closest("button, a")) return;
      drag.current = { pointerId: e.pointerId, startY: e.clientY, startTime: e.timeStamp, dy: 0 };
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const d = drag.current;
      if (!d || d.pointerId !== e.pointerId) return;
      if (d.dy === 0) e.currentTarget.setPointerCapture(e.pointerId);
      d.dy = Math.max(0, e.clientY - d.startY);
      moveTo(`0 ${d.dy}px`, false);
    },
    onPointerUp(e: PointerEvent<HTMLDivElement>) {
      const d = drag.current;
      drag.current = null;
      if (!d || d.pointerId !== e.pointerId) return;
      const flick = d.dy / Math.max(1, e.timeStamp - d.startTime) > 0.5;
      if (d.dy > 120 || (flick && d.dy > 40)) {
        moveTo("0 100%", true);
        setTimeout(onClose, 200);
      } else {
        moveTo("0 0", true);
      }
    },
    onPointerCancel() {
      drag.current = null;
      moveTo("0 0", true);
    },
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex animate-fade-in items-end justify-center bg-black/40 md:items-center"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md animate-sheet-up overflow-y-auto overscroll-contain rounded-t-3xl bg-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl md:animate-fade-up md:rounded-3xl md:pb-5"
      >
        <div {...dragHandlers} className="sticky top-0 z-10 -mx-5 touch-none bg-surface px-5 pt-2.5 md:touch-auto md:pt-5">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300 md:hidden" />
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              {eyebrow}
              <h2 id={titleId} className="text-lg font-bold">
                {title}
              </h2>
            </div>
            <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-gray-100" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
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
          ? "border-brand-600 bg-brand-600 text-on-brand"
          : "border-gray-200 bg-surface text-gray-700 hover:border-gray-300"
      }`}
    >
      {children}
    </button>
  );
}
