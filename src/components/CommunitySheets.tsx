"use client";

import { CircleCheck, ExternalLink, MapPin, MessageCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { REPORT_REASONS, reportMessage, suggestionMessage, whatsappUrl } from "@/lib/community";
import { OCM_ADD_LOCATION_URL } from "@/lib/config";
import type { LatLng, ReportReason, Station } from "@/lib/types";
import { useAppDispatch } from "./app-state";
import { Sheet } from "./ui";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white";

function Submitted({
  message,
  fallbackLabel,
  fallbackUrl,
  onClose,
}: {
  message: string;
  fallbackLabel: string;
  fallbackUrl: string;
  onClose: () => void;
}) {
  const whatsapp = whatsappUrl(message);
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 font-semibold text-emerald-700">
        <CircleCheck className="h-5 w-5" /> ¡Gracias! Lo guardamos.
      </p>
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-semibold text-white"
        >
          <MessageCircle className="h-5 w-5" /> Enviar por WhatsApp
        </a>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Por ahora queda guardado solo en este dispositivo. Para que todos lo vean, publícalo también en la fuente de
            donde vienen nuestros datos; aparecerá en la próxima actualización.
          </p>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-semibold"
          >
            <ExternalLink className="h-4 w-4" /> {fallbackLabel}
          </a>
        </>
      )}
      <button type="button" onClick={onClose} className="w-full py-2 text-sm text-gray-500">
        Listo
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

export function ReportSheet({ station, onClose }: { station: Station; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const [reason, setReason] = useState<ReportReason>("no_funciona");
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <Sheet title="Reportar un problema" eyebrow={<p className="text-xs text-gray-500">{station.name}</p>} onClose={onClose}>
      {message ? (
        <Submitted
          message={message}
          fallbackLabel={`Corregir en ${station.source.name}`}
          fallbackUrl={station.source.url}
          onClose={onClose}
        />
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const report = {
              id: crypto.randomUUID(),
              stationId: station.id,
              reason,
              comment: comment.trim(),
              createdAt: Date.now(),
            };
            dispatch({ type: "addReport", report });
            setMessage(reportMessage(report, station));
          }}
        >
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">¿Qué pasa?</legend>
            {REPORT_REASONS.map((r) => (
              <label
                key={r.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                  reason === r.id ? "border-emerald-600 bg-emerald-50" : "border-gray-200"
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  checked={reason === r.id}
                  onChange={() => setReason(r.id)}
                  className="accent-emerald-600"
                />
                {r.label}
              </label>
            ))}
          </fieldset>
          <Field label="Comentario (opcional)">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Ej. el conector CCS2 está dañado desde ayer"
              className={inputClass}
            />
          </Field>
          <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white">
            Enviar reporte
          </button>
        </form>
      )}
    </Sheet>
  );
}

export function SuggestSheet({ location, onClose }: { location: LatLng; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [operator, setOperator] = useState("");
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <Sheet title="Sugerir un cargador" onClose={onClose}>
      {message ? (
        <Submitted
          message={message}
          fallbackLabel="Agregarlo en Open Charge Map"
          fallbackUrl={OCM_ADD_LOCATION_URL}
          onClose={onClose}
        />
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const suggestion = {
              id: crypto.randomUUID(),
              name: name.trim(),
              operator: operator.trim(),
              comment: comment.trim(),
              lat: location.lat,
              lng: location.lng,
              createdAt: Date.now(),
            };
            dispatch({ type: "addSuggestion", suggestion });
            setMessage(suggestionMessage(suggestion));
          }}
        >
          <p className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-600">
            <MapPin className="h-4 w-4 text-emerald-700" />
            Ubicación marcada en el mapa ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})
          </p>
          <Field label="Nombre o lugar">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              placeholder="Ej. Centro Comercial Chipichape, sótano 2"
              className={inputClass}
            />
          </Field>
          <Field label="Operador (opcional)">
            <input
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              maxLength={80}
              placeholder="Ej. Celsia, Terpel Voltex, Enel X"
              className={inputClass}
            />
          </Field>
          <Field label="Detalles (opcional)">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Conectores, potencia, precio, horario…"
              className={inputClass}
            />
          </Field>
          <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white">
            Enviar sugerencia
          </button>
        </form>
      )}
    </Sheet>
  );
}
