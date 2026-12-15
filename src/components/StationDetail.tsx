"use client";

import { ChevronLeft, Clock, MapPin, Navigation, Plug, Star } from "lucide-react";
import { etaMinutes, directionsUrl } from "@/lib/geo";
import type { StationView } from "@/lib/filters";
import { formatCop, formatKm, formatPower } from "@/lib/format";
import type { Connector } from "@/lib/types";
import { sessionConnectorId, useAppDispatch, useAppState } from "./app-state";
import { OperatorBadge, SpeedBadge, StatusBadge } from "./ui";

interface Props {
  view: StationView;
  onReserve: (connector: Connector) => void;
}

export function StationDetail({ view, onReserve }: Props) {
  const { session } = useAppState();
  const dispatch = useAppDispatch();
  const { station, distanceKm } = view;
  const myConnectorId = sessionConnectorId(session);
  const hasActiveSession = myConnectorId !== null;
  const matchingIds = new Set(view.matching.map((c) => c.id));

  return (
    <div className="pb-4">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-100 bg-white px-2 py-2">
        <button
          type="button"
          onClick={() => dispatch({ type: "select", stationId: null })}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
        >
          <ChevronLeft className="h-4 w-4" /> Volver
        </button>
      </div>

      <div className="space-y-3 px-4 pt-3">
        <div>
          <OperatorBadge operatorId={station.operatorId} />
          <h2 className="text-xl font-bold text-gray-900">{station.name}</h2>
          <p className="flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="h-3.5 w-3.5" /> {station.address}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <Navigation className="h-3.5 w-3.5" /> {formatKm(distanceKm)} · ~{etaMinutes(distanceKm)} min
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {station.hours}
          </span>
          <span className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {station.rating.toFixed(1)}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {station.amenities.map((a) => (
            <span key={a} className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
              {a}
            </span>
          ))}
        </div>

        <a
          href={directionsUrl(station)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700"
        >
          <Navigation className="h-4 w-4" /> Cómo llegar
        </a>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">Conectores</h3>
          <ul className="space-y-2">
            {station.connectors.map((c) => {
              const mine = c.id === myConnectorId;
              const canReserve = c.status === "disponible" && !hasActiveSession;
              return (
                <li
                  key={c.id}
                  className={`rounded-xl border p-3 ${
                    mine ? "border-blue-300 bg-blue-50" : "border-gray-200"
                  } ${matchingIds.has(c.id) || mine ? "" : "opacity-50"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Plug className="h-5 w-5 text-gray-500" />
                      <div>
                        <p className="font-semibold text-gray-900">
                          {c.type} · {formatPower(c.powerKw)}
                        </p>
                        <p className="text-sm text-gray-600">{formatCop(c.pricePerKwh)} / kWh</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={c.status} mine={mine} />
                      <SpeedBadge powerKw={c.powerKw} />
                    </div>
                  </div>
                  {c.status === "disponible" && (
                    <button
                      type="button"
                      disabled={!canReserve}
                      onClick={() => onReserve(c)}
                      className="mt-3 w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                    >
                      {hasActiveSession ? "Ya tienes una reserva o carga activa" : "Reservar este conector"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {view.matching.length < station.connectors.length && (
            <p className="mt-2 text-xs text-gray-500">Los conectores atenuados no cumplen tus filtros.</p>
          )}
        </div>
      </div>
    </div>
  );
}
