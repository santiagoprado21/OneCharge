"use client";

import { Zap } from "lucide-react";
import dynamic from "next/dynamic";

// La app depende de localStorage, geolocalización y Leaflet, así que solo se renderiza en el navegador.
const OneChargeApp = dynamic(() => import("./OneChargeApp"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh flex-col items-center justify-center gap-3 text-gray-500">
      <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-brand-700 text-white">
        <Zap className="h-7 w-7 fill-white" />
      </span>
      <p className="text-sm">Cargando OneCharge…</p>
    </div>
  ),
});

export default function ClientApp() {
  return <OneChargeApp />;
}
