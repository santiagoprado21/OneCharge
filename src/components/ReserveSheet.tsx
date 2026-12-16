"use client";

import { CreditCard, Info, Timer } from "lucide-react";
import { useState } from "react";
import { DEMO_BATTERY_KWH, PAYMENT_METHODS, RESERVATION_FEE, RESERVATION_MARGIN_MIN } from "@/lib/config";
import { distanceKm, etaMinutes } from "@/lib/geo";
import { connectorLabel, formatCop, formatMinutes } from "@/lib/format";
import { findConnector, useAppDispatch, useAppState } from "./app-state";
import { OperatorBadge, Sheet, SpeedBadge } from "./ui";

const ESTIMATE_FROM_SOC = 20;
const ESTIMATE_TO_SOC = 80;

interface Props {
  stationId: string;
  connectorId: string;
  onClose: () => void;
}

export function ReserveSheet({ stationId, connectorId, onClose }: Props) {
  const { stations, userLocation, session } = useAppState();
  const dispatch = useAppDispatch();
  const [paymentMethodId, setPaymentMethodId] = useState(PAYMENT_METHODS[0].id);

  const found = findConnector(stations, stationId, connectorId);
  if (!found) return null;
  const { station, connector } = found;

  const km = distanceKm(userLocation, station);
  const etaMin = etaMinutes(km);
  const holdMin = etaMin + RESERVATION_MARGIN_MIN;
  const estimateKwh = ((ESTIMATE_TO_SOC - ESTIMATE_FROM_SOC) / 100) * DEMO_BATTERY_KWH;
  const stillAvailable = connector.status === "disponible";
  const blocked = session.phase === "reserved" || session.phase === "charging";

  return (
    <Sheet
      title={`Reservar en ${station.name}`}
      eyebrow={<OperatorBadge operatorId={station.operatorId} />}
      onClose={onClose}
    >
      <div className="mb-4 flex items-center justify-between rounded-xl bg-gray-50 p-3">
        <div>
          <p className="font-semibold">
            {connectorLabel(connector)}
          </p>
          <p className="text-sm text-gray-600">
            {connector.priceEstimated ? "~" : ""}
            {formatCop(connector.pricePerKwh)} / kWh{connector.priceEstimated ? " (estimado)" : ""}
          </p>
        </div>
        <SpeedBadge powerKw={connector.powerKw} />
      </div>

      <div className="mb-4 flex gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3">
        <Timer className="h-5 w-5 shrink-0 text-brand-700" />
        <div className="text-sm">
          <p className="font-semibold text-brand-900">Te guardamos el cargador {holdMin} min</p>
          <p className="text-brand-800">
            Llegada estimada ~{formatMinutes(etaMin)} + {RESERVATION_MARGIN_MIN} min de margen.
          </p>
        </div>
      </div>

      <p className="mb-2 text-sm font-semibold">Método de pago</p>
      <div className="mb-4 space-y-2">
        {PAYMENT_METHODS.map((method) => (
          <label
            key={method.id}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
              paymentMethodId === method.id ? "border-brand-600 bg-brand-50" : "border-gray-200"
            }`}
          >
            <input
              type="radio"
              name="payment"
              value={method.id}
              checked={paymentMethodId === method.id}
              onChange={() => setPaymentMethodId(method.id)}
              className="accent-brand-600"
            />
            <CreditCard className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium">{method.label}</span>
            <span className="ml-auto text-sm text-gray-500">{method.detail}</span>
          </label>
        ))}
      </div>

      <div className="mb-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Tarifa de reserva (se descuenta de tu carga)</span>
          <span className="font-medium">{formatCop(RESERVATION_FEE)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>
            Carga estimada {ESTIMATE_FROM_SOC}→{ESTIMATE_TO_SOC} % ({estimateKwh} kWh)
          </span>
          <span>~{formatCop(estimateKwh * connector.pricePerKwh)}</span>
        </div>
      </div>

      <p className="mb-4 flex gap-2 text-xs text-gray-500">
        <Info className="h-4 w-4 shrink-0" />
        Si no llegas a tiempo o cancelas, el cargador se libera para otro conductor y la tarifa de reserva no se
        reembolsa.
      </p>

      <button
        type="button"
        disabled={!stillAvailable || blocked}
        onClick={() => {
          dispatch({ type: "reserve", stationId, connectorId, paymentMethodId, etaMin, now: Date.now() });
          onClose();
        }}
        className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-on-brand hover:bg-brand-500 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
      >
        {!stillAvailable
          ? "Este conector acaba de ocuparse"
          : blocked
            ? "Ya tienes una reserva activa"
            : `Reservar y pagar ${formatCop(RESERVATION_FEE)}`}
      </button>
    </Sheet>
  );
}
