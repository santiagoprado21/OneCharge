"use client";

import { ChevronLeft, Clock, ExternalLink, Flag, Info, MapPin, Navigation, Plug, Star } from "lucide-react";
import { REASON_LABELS } from "@/lib/community";
import { etaMinutes } from "@/lib/geo";
import type { StationView } from "@/lib/filters";
import { connectorLabel, formatCop, formatKm, formatMinutes } from "@/lib/format";
import type { Connector } from "@/lib/types";
import { sessionConnectorId, useAppDispatch, useAppState } from "./app-state";
import { NavigateButtons, OperatorBadge, SpeedBadge, StatusBadge } from "./ui";

interface Props {
  view: StationView;
  onReserve: (connector: Connector) => void;
  onReport: () => void;
}

const reportDate = new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeStyle: "short" });

export function StationDetail({ view, onReserve, onReport }: Props) {
  const { session, reports, favorites } = useAppState();
  const dispatch = useAppDispatch();
  const { station, distanceKm } = view;
  const isFavorite = favorites.includes(station.id);
  const stationReports = reports.filter((r) => r.stationId === station.id);
  const myConnectorId = sessionConnectorId(session);
  const hasActiveSession = myConnectorId !== null;
  const matchingIds = new Set(view.matching.map((c) => c.id));

  return (
    <div className="pb-4">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-100 bg-surface px-2 py-2">
        <button
          type="button"
          onClick={() => dispatch({ type: "select", stationId: null })}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
        >
          <ChevronLeft className="h-4 w-4" /> Volver
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: "toggleFavorite", stationId: station.id })}
          aria-pressed={isFavorite}
          className={`ml-auto flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
            isFavorite
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Star
            key={String(isFavorite)}
            className={`h-4 w-4 ${isFavorite ? "animate-pop fill-amber-400 text-amber-400" : ""}`}
          />
          {isFavorite ? "En favoritos" : "Guardar"}
        </button>
      </div>

      <div className="space-y-3 px-4 pt-3">
        <div>
          <OperatorBadge operatorId={station.operatorId} />
          <h2 className="text-xl font-bold text-gray-900">{station.name}</h2>
          {station.address && (
            <p className="flex items-center gap-1 text-sm text-gray-500">
              <MapPin className="h-3.5 w-3.5" /> {station.address}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <Navigation className="h-3.5 w-3.5" /> {formatKm(distanceKm)} · ~{formatMinutes(etaMinutes(distanceKm))}
          </span>
          {station.hours && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {station.hours}
            </span>
          )}
        </div>

        <NavigateButtons to={station} />

        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <a
            href={station.source.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Fuente: {station.source.name}
          </a>
          <button
            type="button"
            onClick={onReport}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600"
          >
            <Flag className="h-3.5 w-3.5" /> Reportar un problema
          </button>
        </div>

        {stationReports.length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
            <p className="mb-1 flex items-center gap-1.5 font-semibold">
              <Flag className="h-3.5 w-3.5" /> Tus reportes
            </p>
            <ul className="space-y-1">
              {stationReports.map((r) => (
                <li key={r.id}>
                  {REASON_LABELS[r.reason]}
                  {r.comment ? `: "${r.comment}"` : ""}{" "}
                  <span className="text-red-700/70">· {reportDate.format(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {station.usageCost && (
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
            <span className="font-medium">Tarifa reportada:</span> {station.usageCost}
          </p>
        )}

        {!station.connectorsVerified && (
          <p className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0" />
            Esta estación no publica sus conectores ni su potencia. Confirma con el operador antes de ir.
          </p>
        )}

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
                    mine ? "border-brand-300 bg-brand-50" : "border-gray-200"
                  } ${matchingIds.has(c.id) || mine ? "" : "opacity-50"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Plug className="h-5 w-5 text-gray-500" />
                      <div>
                        <p className="font-semibold text-gray-900">
                          {connectorLabel(c)}
                        </p>
                        <p className="text-sm text-gray-600">
                          {c.priceEstimated ? "~" : ""}
                          {formatCop(c.pricePerKwh)} / kWh{c.priceEstimated ? " (estimado)" : ""}
                        </p>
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
                      className="mt-3 w-full rounded-lg bg-brand-600 py-2 text-sm font-semibold text-on-brand hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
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
          <p className="mt-2 text-xs text-gray-400">
            La disponibilidad es simulada: el operador todavía no comparte su estado en vivo.
          </p>
        </div>
      </div>
    </div>
  );
}
