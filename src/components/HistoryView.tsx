"use client";

import { BatteryCharging, ChevronLeft, ChevronRight, Receipt as ReceiptIcon, Route, Star, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { KM_PER_KWH } from "@/lib/config";
import { formatCop, formatKm } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import { useAppState } from "./app-state";
import { OperatorBadge } from "./ui";

const historyDate = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" });

export function HistoryView({ onBack, onOpenStation }: { onBack: () => void; onOpenStation: (id: string) => void }) {
  const { history, favorites, stations, userLocation } = useAppState();
  const favoriteStations = favorites.flatMap((id) => stations.find((s) => s.id === id) ?? []);

  const totalKwh = history.reduce((sum, r) => sum + r.energyKwh, 0);
  const totalSpent = history.reduce((sum, r) => sum + r.total, 0);

  return (
    <div className="pb-4">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-100 bg-surface px-2 py-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
        >
          <ChevronLeft className="h-4 w-4" /> Volver
        </button>
        <h2 className="font-semibold">Tu actividad</h2>
      </div>

      <div className="space-y-5 px-4 pt-4">
        <dl className="grid grid-cols-2 gap-2">
          <Stat icon={<ReceiptIcon className="h-4 w-4" />} label="Cargas" value={String(history.length)} />
          <Stat icon={<BatteryCharging className="h-4 w-4" />} label="Energía" value={`${totalKwh.toFixed(1)} kWh`} />
          <Stat icon={<Wallet className="h-4 w-4" />} label="Gastado" value={formatCop(totalSpent)} />
          <Stat
            icon={<Route className="h-4 w-4" />}
            label="Autonomía ganada"
            value={`~${Math.round(totalKwh * KM_PER_KWH)} km`}
          />
        </dl>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Favoritos
          </h3>
          {favoriteStations.length ? (
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
              {favoriteStations.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onOpenStation(s.id)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">{s.name}</p>
                      <OperatorBadge operatorId={s.operatorId} />
                    </div>
                    <span className="text-xs text-gray-500">{formatKm(distanceKm(userLocation, s))}</span>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-gray-50 px-3 py-3 text-sm text-gray-500">
              Toca la estrella en una estación para tenerla a la mano.
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">Historial de cargas</h3>
          {history.length ? (
            <ul className="space-y-2">
              {history.map((r) => (
                <li key={r.finishedAt}>
                  <button
                    type="button"
                    onClick={() => r.stationId && onOpenStation(r.stationId)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-left hover:bg-gray-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-gray-900">{r.stationName}</p>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-gray-900">
                        {formatCop(r.total)}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">
                      {historyDate.format(r.finishedAt)} · {r.energyKwh.toFixed(1)} kWh ·{" "}
                      {Math.round(r.durationMin)} min · {r.paymentLabel}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-gray-50 px-3 py-3 text-sm text-gray-500">
              Cuando termines tu primera carga, aparecerá aquí con su recibo.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-gray-50 p-3">
      <dt className="flex items-center gap-1.5 text-xs text-gray-500">
        {icon} {label}
      </dt>
      <dd className="mt-0.5 text-lg font-bold tabular-nums text-gray-900">{value}</dd>
    </div>
  );
}
