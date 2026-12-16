"use client";

import { BatteryCharging, CircleCheck, Timer, TriangleAlert, Zap } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { chargingProgress } from "@/lib/charging";
import { CHARGING_TIME_SCALE, KM_PER_KWH, RESERVATION_FEE, SIMULATION_FALLBACK_KW } from "@/lib/config";
import { connectorLabel, formatCop, formatCountdown, formatPower } from "@/lib/format";
import type { Receipt, Session } from "@/lib/types";
import { findConnector, useAppDispatch, useAppState } from "./app-state";
import { useNow } from "./hooks";
import { NavigateButtons } from "./ui";

const cardClass = "w-full rounded-2xl border border-gray-200 bg-surface p-4 shadow-lg";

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
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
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
          className={`h-full rounded-full transition-[width] ${urgent ? "bg-red-500" : "bg-brand-600"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 space-y-2">
        <NavigateButtons to={station} />
        <button
          type="button"
          onClick={() =>
            dispatch({ type: "startCharging", now: Date.now(), startSoc: 15 + Math.round(Math.random() * 20) })
          }
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-500"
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
  const kmAdded = Math.round(progress.energyKwh * KM_PER_KWH);

  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-linear-to-br from-black via-[#141414] to-[#2a2a2a] p-5 text-white shadow-2xl shadow-black/40 ring-1 ring-white/10">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/70">
            {progress.full ? (
              <CircleCheck className="h-3.5 w-3.5 text-green-400" />
            ) : (
              <span className="h-2 w-2 animate-live-dot rounded-full bg-green-400" />
            )}
            {progress.full ? "Batería llena" : "Cargando"}
          </p>
          <p className="mt-0.5 truncate font-semibold">{station.name}</p>
          <p className="text-xs text-white/60">
            {connectorLabel(connector)} · {formatCop(connector.pricePerKwh)}/kWh
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="flex items-center justify-end gap-1 text-2xl font-bold tabular-nums">
            <Zap className="h-5 w-5 fill-white text-white" />
            {formatPower(Math.round(progress.currentKw * 10) / 10)}
          </p>
          <p className="text-[11px] text-white/60">{progress.full ? "carga detenida" : "potencia en vivo"}</p>
        </div>
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-3">
        <p className="text-6xl font-bold leading-none tracking-tight tabular-nums">
          {Math.floor(progress.soc)}
          <span className="text-3xl text-white/60">%</span>
        </p>
        <p className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/80">
          +{kmAdded} km de autonomía
        </p>
      </div>

      <div className="relative mt-3 flex items-center" aria-hidden>
        <div className="h-12 flex-1 rounded-xl border-2 border-white/30 p-1">
          <div
            className={`oc-battery-fill h-full rounded-lg ${progress.full ? "oc-battery-fill--full" : "oc-battery-fill--charging"}`}
            style={{ width: `${Math.max(progress.soc, 4)}%` }}
          />
        </div>
        <div className="ml-1 h-5 w-1.5 rounded-r-sm bg-white/30" />
      </div>

      <dl className="relative mt-4 grid grid-cols-4 gap-2 text-center">
        <Metric label="Energía" value={`${progress.energyKwh.toFixed(1)} kWh`} />
        <Metric label="Tiempo" value={`${Math.floor(progress.elapsedMin)} min`} />
        <Metric label="Costo" value={formatCop(cost)} />
        <Metric label="Al 100 %" value={progress.full ? "Lista" : `~${Math.ceil(progress.minutesToFull)} min`} />
      </dl>

      <button
        type="button"
        onClick={() => dispatch({ type: "finishCharging", now: Date.now() })}
        className="relative mt-4 w-full rounded-xl bg-white py-3 text-sm font-semibold text-[#0a0a0a] hover:bg-white/90"
      >
        {progress.full ? "Terminar y pagar" : "Detener carga y pagar"}
      </button>
      <p className="relative mt-2 text-center text-[11px] text-white/50">
        Simulación acelerada: 1 segundo = {CHARGING_TIME_SCALE / 60} min de carga
        {connector.powerKw === null ? `, suponiendo ${SIMULATION_FALLBACK_KW} kW` : ""}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/[0.07] px-1 py-2">
      <dt className="text-[10px] uppercase tracking-wide text-white/50">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

const CONFETTI_COLORS = ["#737373", "#d4d4d4", "#facc15", "#4ade80"];
const CONFETTI = Array.from({ length: 16 }, (_, i) => ({
  angle: (i * 360) / 16,
  distance: 48 + (i % 3) * 22,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
}));

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const dispatch = useAppDispatch();
  const extra = receipt.total - receipt.reservationFee;

  return (
    <div className={cardClass}>
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <span className="flex h-11 w-11 animate-pop items-center justify-center rounded-full bg-green-600 text-white">
            <CircleCheck className="h-6 w-6" />
          </span>
          {CONFETTI.map((c) => (
            <span
              key={c.angle}
              className="oc-confetti"
              style={{ "--a": `${c.angle}deg`, "--d": `${c.distance}px`, "--c": c.color } as CSSProperties}
            />
          ))}
        </div>
        <div className="min-w-0">
          <p className="font-semibold">¡Carga lista!</p>
          <p className="truncate text-sm text-gray-600">
            {receipt.stationName} · {receipt.operatorName} · {receipt.connectorLabel}
          </p>
        </div>
      </div>

      <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
        Sumaste <strong>~{Math.round(receipt.energyKwh * KM_PER_KWH)} km</strong> de autonomía. Quedó guardada en tu
        actividad.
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
        className="mt-3 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-on-brand"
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
        className="mt-3 w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-surface"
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
