"use client";

import { Zap } from "lucide-react";
import type { StationView } from "@/lib/filters";
import { etaMinutes } from "@/lib/geo";
import { formatCop, formatKm, formatPower } from "@/lib/format";
import { useAppDispatch, useAppState } from "./app-state";
import { OperatorBadge } from "./ui";

export function StationList({ views, reservedStationId }: { views: StationView[]; reservedStationId: string | null }) {
  const dispatch = useAppDispatch();
  const { reports } = useAppState();
  const reported = new Set(reports.map((r) => r.stationId));

  if (!views.length) {
    return (
      <div className="px-4 py-10 text-center text-sm text-gray-500">
        No hay estaciones con esos filtros.
        <button
          type="button"
          onClick={() => dispatch({ type: "resetFilters" })}
          className="mt-2 block w-full font-medium text-emerald-700"
        >
          Limpiar filtros
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {views.map((view) => {
        const { station, availableCount, matching, minPrice, priceEstimated, maxPower, distanceKm } = view;
        const isMine = station.id === reservedStationId;
        return (
          <li key={station.id}>
            <button
              type="button"
              onClick={() => dispatch({ type: "select", stationId: station.id })}
              className="flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-50"
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl text-white ${
                  isMine ? "bg-blue-600" : availableCount > 0 ? "bg-green-600" : "bg-gray-400"
                }`}
              >
                <Zap className="h-4 w-4" />
                <span className="text-[10px] font-semibold leading-none">
                  {availableCount}/{matching.length}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-semibold text-gray-900">{station.name}</p>
                  <p className="shrink-0 text-sm font-semibold text-gray-900">
                    {priceEstimated ? "~" : ""}
                    {formatCop(minPrice)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <OperatorBadge operatorId={station.operatorId} />
                  <p className="text-xs text-gray-500">{priceEstimated ? "estimado" : "desde"}, por kWh</p>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {formatKm(distanceKm)} · ~{etaMinutes(distanceKm)} min ·{" "}
                  {maxPower === null ? "potencia sin confirmar" : `hasta ${formatPower(maxPower)}`}
                  {isMine ? " · Tu reserva" : availableCount === 0 ? " · Sin cupo ahora" : ""}
                  {reported.has(station.id) && <span className="text-red-600"> · Reportada</span>}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
