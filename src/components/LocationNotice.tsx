import { LocateFixed, MapPinOff } from "lucide-react";
import type { ReactNode } from "react";
import { CITY } from "@/lib/stations";
import type { LocationStatus } from "./use-geolocation";

interface Props {
  status: LocationStatus;
  message: string | undefined;
  kmFromCity: number;
  outsideCity: boolean;
  showInvite: boolean;
  onEnable: () => void;
}

/** Invita a compartir la ubicación y explica por qué no se pudo obtener o por qué el mapa no se movió. */
export function LocationNotice({ status, message, kmFromCity, outsideCity, showInvite, onEnable }: Props) {
  const canRetry = status === "denied" || status === "unavailable";

  if (message) {
    return (
      <Notice icon={<MapPinOff className="h-4 w-4 text-amber-800" />} tone="warning">
        <p>{message}</p>
        {canRetry && (
          <button type="button" onClick={onEnable} className="mt-1.5 font-semibold text-amber-900 underline">
            Intentar de nuevo
          </button>
        )}
      </Notice>
    );
  }

  if (outsideCity) {
    return (
      <Notice icon={<MapPinOff className="h-4 w-4 text-brand-700" />} tone="info">
        Estás a ~{kmFromCity} km de {CITY.name}. Por ahora OneCharge solo tiene los cargadores de {CITY.name}; las
        distancias se calculan desde donde estás.
      </Notice>
    );
  }

  if (showInvite && status === "idle") {
    return (
      <Notice icon={<LocateFixed className="h-4 w-4 text-brand-700" />} tone="info">
        <div className="flex items-center gap-3">
          <p className="flex-1">Activa tu ubicación para ver primero los cargadores más cerca de ti.</p>
          <button
            type="button"
            onClick={onEnable}
            className="shrink-0 rounded-full bg-brand-600 px-3 py-1.5 font-semibold text-on-brand hover:bg-brand-500"
          >
            Activar
          </button>
        </div>
      </Notice>
    );
  }

  return null;
}

function Notice({ icon, tone, children }: { icon: ReactNode; tone: "info" | "warning"; children: ReactNode }) {
  return (
    <div
      className={`mx-4 mt-3 flex animate-fade-in gap-2.5 rounded-2xl border p-3 text-sm ${
        tone === "warning" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-brand-100 bg-brand-50 text-gray-700"
      }`}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
