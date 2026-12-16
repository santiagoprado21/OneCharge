"use client";

import { BatteryCharging, CircleCheck, Navigation, Timer, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { chargingProgress } from "@/lib/charging";
import { CHARGING_TIME_SCALE, RESERVATION_FEE, SIMULATION_FALLBACK_KW } from "@/lib/config";
import { directionsUrl } from "@/lib/geo";
import { connectorLabel, formatCop, formatCountdown } from "@/lib/format";
import type { Receipt, Session } from "@/lib/types";
import { findConnector, useAppDispatch, useAppState } from "./app-state";
import { useNow } from "./hooks";

const cardClass = "w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-lg";

export function SessionPanel() {
  const { session } = useAppState();
  switch (session.phase) {
    case "idle":
      return null;
    case "reserved":
      return <ReservedCard session={session} />;
    case "charging":
      return <ChargingCard session={session} />;
    case "completed":
      return <ReceiptCard receipt={session.receipt} />;
    case "expired":
      return <ExpiredCard stationName={session.stationName} />;
  }
}

function ReservedCard({ session }: { session: Extract<Session, { phase: "reserved" }> }) {
  const { stations } = useAppState();
  const dispatch = useAppDispatch();
  const now = useNow(250);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const found = findConnector(stations, session.stationId, session.connectorId);
  if (!found) return null;
  const { station, connector } = found;

  const remaining = session.expiresAt - now;
  const total = session.expiresAt - session.createdAt;
  const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
  const urgent = remaining < 60_000;

  return (
    <div className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
            <Timer className="h-3.5 w-3.5" /> Reserva activa
          </p>
          <p className="truncate font-semibold">{station.name}</p>
          <p className="text-sm text-gray-600">{connectorLabel(connector)}</p>
        </div>
        <p className={`font-mono text-3xl font-bold tabular-nums ${urgent ? "text-red-600" : "text-gray-900"}`}>
          {formatCountdown(remaining)}
        </p>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-[width] ${urgent ? "bg-red-500" : "bg-blue-600"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={directionsUrl(station)}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold"
        >
          <Navigation className="h-4 w-4" /> Cómo llegar
        </a>
        <button
          type="button"
          onClick={() =>
            dispatch({ type: "startCharging", now: Date.now(), startSoc: 15 + Math.round(Math.random() * 20) })
          }
          className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <BatteryCharging className="h-4 w-4" /> Llegué, cargar
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between text-xs">
        {confirmCancel ? (
          <span className="flex items-center gap-2">
            <span className="text-gray-600">¿Cancelar? No se reembolsa {formatCop(RESERVATION_FEE)}.</span>
            <button
              type="button"
              onClick={() => dispatch({ type: "cancelReservation" })}
              className="font-semibold text-red-600"
            >
              Sí, cancelar
            </button>
            <button type="button" onClick={() => setConfirmCancel(false)} className="text-gray-500">
              No
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirmCancel(true)} className="text-gray-500 hover:text-red-600">
            Cancelar reserva
          </button>
        )}
        {!urgent && (
          <button
            type="button"
            onClick={() => dispatch({ type: "demoSkipToLastMinute", now: Date.now() })}
            className="text-gray-400 underline decoration-dotted hover:text-gray-600"
          >
            Demo: ir al último minuto
          </button>
        )}
      </div>
    </div>
  );
}

function ChargingCard({ session }: { session: Extract<Session, { phase: "charging" }> }) {
  const { stations } = useAppState();
  const dispatch = useAppDispatch();
  const now = useNow(500);
  const found = findConnector(stations, session.stationId, session.connectorId);
  if (!found) return null;
  const { station, connector } = found;

  const progress = chargingProgress(connector.powerKw, session.startSoc, session.startedAt, now);
  const cost = progress.energyKwh * connector.pricePerKwh;

  return (
    <div className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <BatteryCharging className="h-3.5 w-3.5" /> {progress.full ? "Batería llena" : "Cargando"}
          </p>
          <p className="truncate font-semibold">{station.name}</p>
          <p className="text-sm text-gray-600">
            {connectorLabel(connector)} · {formatCop(connector.pricePerKwh)}/kWh
          </p>
        </div>
        <p className="text-3xl font-bold tabular-nums text-emerald-700">{Math.floor(progress.soc)}%</p>
      </div>

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${progress.soc}%` }} />
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-gray-50 p-2">
          <dt className="text-xs text-gray-500">Energía</dt>
          <dd className="font-semibold tabular-nums">{progress.energyKwh.toFixed(1)} kWh</dd>
        </div>
        <div className="rounded-lg bg-gray-50 p-2">
          <dt className="text-xs text-gray-500">Tiempo</dt>
          <dd className="font-semibold tabular-nums">{Math.floor(progress.elapsedMin)} min</dd>
        </div>
        <div className="rounded-lg bg-gray-50 p-2">
          <dt className="text-xs text-gray-500">Costo</dt>
          <dd className="font-semibold tabular-nums">{formatCop(cost)}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => dispatch({ type: "finishCharging", now: Date.now() })}
        className="mt-3 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white"
      >
        Detener carga y pagar
      </button>
      <p className="mt-1.5 text-center text-[11px] text-gray-400">
        Simulación acelerada: 1 segundo = {CHARGING_TIME_SCALE / 60} min de carga
        {connector.powerKw === null ? `, suponiendo ${SIMULATION_FALLBACK_KW} kW` : ""}
      </p>
    </div>
  );
}

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const dispatch = useAppDispatch();
  const extra = receipt.total - receipt.reservationFee;

  return (
    <div className={cardClass}>
      <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
        <CircleCheck className="h-5 w-5" /> Carga finalizada
      </p>
      <p className="text-sm text-gray-600">
        {receipt.stationName} · {receipt.operatorName} · {receipt.connectorLabel}
      </p>

      <dl className="mt-3 space-y-1 text-sm">
        <Row label={`Energía (${receipt.energyKwh.toFixed(1)} kWh × ${formatCop(receipt.pricePerKwh)})`} value={formatCop(receipt.energyCost)} />
        <Row label="Duración" value={`${Math.round(receipt.durationMin)} min`} />
        <Row label="Reserva ya pagada" value={`− ${formatCop(receipt.reservationFee)}`} />
        <div className="my-1 border-t border-gray-100" />
        <Row label="Cobrado ahora" value={formatCop(extra)} strong />
        <Row label={`Total de la carga · ${receipt.paymentLabel}`} value={formatCop(receipt.total)} />
      </dl>

      <button
        type="button"
        onClick={() => dispatch({ type: "dismissSession" })}
        className="mt-3 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white"
      >
        Listo
      </button>
    </div>
  );
}

function ExpiredCard({ stationName }: { stationName: string }) {
  const dispatch = useAppDispatch();
  return (
    <div className={cardClass}>
      <p className="flex items-center gap-1.5 font-semibold text-red-600">
        <TriangleAlert className="h-5 w-5" /> Tu reserva venció
      </p>
      <p className="mt-1 text-sm text-gray-600">
        No llegaste a tiempo a {stationName}. Liberamos el cargador para otro conductor y la tarifa de reserva de{" "}
        {formatCop(RESERVATION_FEE)} no se reembolsa.
      </p>
      <button
        type="button"
        onClick={() => dispatch({ type: "dismissSession" })}
        className="mt-3 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white"
      >
        Entendido
      </button>
    </div>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? "font-semibold text-gray-900" : "text-gray-600"}`}>
      <dt>{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  );
}
