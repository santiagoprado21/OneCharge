"use client";

import { Navigation } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { RESERVATION_MARGIN_MIN } from "@/lib/config";
import { CITY, OPERATORS } from "@/lib/stations";

export const ONBOARDING_STORAGE_KEY = "onecharge:onboarded:v1";

const featuredOperators = OPERATORS.slice(0, 4);
const operatorNames = featuredOperators
  .slice(0, 3)
  .map((o) => o.name)
  .join(", ");

const STEPS = [
  {
    title: "Todos los cargadores, un solo mapa",
    text: `En ${CITY.name} hay cargadores de ${operatorNames} y más. Aquí los ves todos juntos, sin descargar una app por operador.`,
    Art: MapArt,
  },
  {
    title: "Filtra y reserva con margen",
    text: `Elige por velocidad, precio o disponibilidad. Al reservar te guardamos el cargador el tiempo que tardas en llegar, más ${RESERVATION_MARGIN_MIN} minutos.`,
    Art: ReserveArt,
  },
  {
    title: "Llega con Waze, carga y paga",
    text: "Un toque y Waze te lleva. Ves la carga en vivo y pagas con Nequi, PSE o tarjeta, todo en la misma app.",
    Art: PayArt,
  },
];

export function Onboarding({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const titleId = useId();
  const last = step === STEPS.length - 1;
  const { title, text, Art } = STEPS[step];
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  function onSwipeEnd(e: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
    if (dx < 0 && !last) setStep(step + 1);
    if (dx > 0 && step > 0) setStep(step - 1);
  }

  return (
    <div className="fixed inset-0 z-[1100] flex animate-fade-in items-center justify-center bg-black/50 md:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onPointerDown={(e) => (swipeStart.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={onSwipeEnd}
        onPointerCancel={() => (swipeStart.current = null)}
        className="flex h-full w-full touch-pan-y select-none flex-col overflow-hidden bg-surface md:h-auto md:max-w-md md:rounded-3xl md:shadow-2xl"
      >
        <div className="relative flex h-[52%] shrink-0 items-center justify-center overflow-hidden bg-linear-to-br from-[#0b1440] via-[#163ad8] to-[#3366ff] md:h-80">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-sky-400/25 blur-3xl" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white hover:bg-white/25"
          >
            Saltar
          </button>
          <div key={step} className="relative flex h-full w-full items-center justify-center">
            <Art />
          </div>
        </div>

        <div className="flex flex-1 flex-col px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div key={step} className="animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
              Paso {step + 1} de {STEPS.length}
            </p>
            <h2 id={titleId} className="mt-1 text-2xl font-bold leading-tight">
              {title}
            </h2>
            <p className="mt-2 text-gray-600">{text}</p>
          </div>

          <div className="mt-auto pt-6">
            <div className="mb-4 flex justify-center gap-1.5">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setStep(i)}
                  aria-label={`Ir al paso ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${i === step ? "w-6 bg-brand-600" : "w-2 bg-gray-300"}`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="rounded-xl border border-gray-200 px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Atrás
                </button>
              )}
              <button
                type="button"
                onClick={() => (last ? onClose() : setStep(step + 1))}
                className="flex-1 rounded-xl bg-brand-600 py-3 font-semibold text-white hover:brightness-110"
              >
                {last ? "Empezar" : "Siguiente"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const PIN_SPOTS = [
  { left: "14%", top: "24%" },
  { left: "58%", top: "14%" },
  { left: "34%", top: "52%" },
  { left: "68%", top: "58%" },
];

const gridBackground: CSSProperties = {
  backgroundImage:
    "linear-gradient(rgb(255 255 255 / 0.07) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.07) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
};

function MapArt() {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-6 rounded-3xl border border-white/15 bg-white/5" style={gridBackground} />
      {featuredOperators.map((op, i) => (
        <div
          key={op.id}
          className="absolute flex animate-fade-up flex-col items-center gap-1"
          style={{ ...PIN_SPOTS[i], animationDelay: `${i * 120}ms` }}
        >
          <div className="oc-pin-wrap" style={{ "--pin": op.color, width: 34, height: 34 } as CSSProperties}>
            <span className="oc-pulse" />
            <div className="oc-pin" style={{ width: 34, height: 34 }}>
              <span>{i + 1}</span>
            </div>
          </div>
          <span className="whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#0b1440]">
            {op.name}
          </span>
        </div>
      ))}
    </div>
  );
}

function ReserveArt() {
  return (
    <div className="w-64 animate-fade-up rounded-2xl bg-white p-4 text-[#0b1440] shadow-2xl">
      <div className="flex flex-wrap gap-1.5">
        {["Rápida", "Disponible", "$ 1.600/kWh"].map((t) => (
          <span key={t} className="rounded-full bg-[#eef4ff] px-2 py-0.5 text-[11px] font-semibold text-[#163ad8]">
            {t}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-[#5b6478]">Te guardamos el cargador</p>
      <p className="font-mono text-4xl font-bold tabular-nums">12:00</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eef4ff]">
        <div className="h-full w-3/4 rounded-full bg-[#1d4ef5]" />
      </div>
      <p className="mt-2 text-xs text-[#5b6478]">
        7 min de camino <span className="font-semibold text-[#0b1440]">+ {RESERVATION_MARGIN_MIN} min de margen</span>
      </p>
    </div>
  );
}

function PayArt() {
  return (
    <div className="w-64 animate-fade-up space-y-3">
      <div className="flex items-center justify-center gap-2 rounded-xl bg-[#33ccff] py-3 font-semibold text-[#0b1440] shadow-lg">
        <Navigation className="h-4 w-4" /> Ir con Waze
      </div>
      <div className="rounded-2xl bg-white/10 p-3 text-white">
        <div className="flex items-baseline justify-between">
          <span className="text-3xl font-bold tabular-nums">80%</span>
          <span className="text-xs text-sky-200">+312 km</span>
        </div>
        <div className="mt-2 h-6 rounded-lg border-2 border-white/30 p-0.5">
          <div className="oc-battery-fill oc-battery-fill--charging h-full w-4/5 rounded-md" />
        </div>
      </div>
      <div className="flex justify-center gap-2">
        {["Nequi", "PSE", "Visa"].map((p) => (
          <span key={p} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#0b1440]">
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}
