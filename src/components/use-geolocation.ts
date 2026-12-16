"use client";

import { useEffect, useRef, useState } from "react";
import { distanceKm } from "@/lib/geo";
import type { LatLng } from "@/lib/types";
import { useAppDispatch } from "./app-state";

export type LocationStatus = "idle" | "locating" | "active" | "denied" | "unavailable" | "insecure" | "unsupported";

/** Movimientos menores no se reportan, para no recalcular la lista con cada pequeño salto del GPS. */
const MIN_MOVE_KM = 0.03;

/**
 * Ubicación real de la persona. Después del primer permiso sigue la posición mientras la app esté abierta, y si el
 * permiso ya estaba concedido arranca sola al abrir la app.
 * `recenter` cambia solo cuando hay que mover el mapa (primera ubicación o toque en "Mi ubicación"), no con cada paso.
 */
export function useGeolocation() {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [recenter, setRecenter] = useState<{ location: LatLng; id: number } | null>(null);
  const watchId = useRef<number | null>(null);
  const last = useRef<LatLng | null>(null);
  const wantsRecenter = useRef(false);

  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  }

  function locate() {
    if (!window.isSecureContext) {
      setStatus("insecure");
      return;
    }
    if (!("geolocation" in navigator)) {
      setStatus("unsupported");
      return;
    }
    if (watchId.current !== null) {
      if (last.current) setRecenter({ location: last.current, id: Date.now() });
      else wantsRecenter.current = true;
      return;
    }
    wantsRecenter.current = true;
    setStatus("locating");
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setStatus("active");
        setAccuracy(pos.coords.accuracy);
        if (!last.current || distanceKm(last.current, location) >= MIN_MOVE_KM) {
          last.current = location;
          dispatch({ type: "setLocation", location });
        }
        if (wantsRecenter.current) {
          wantsRecenter.current = false;
          setRecenter({ location, id: Date.now() });
        }
      },
      (err) => {
        // Si ya teníamos ubicación, un tiempo de espera agotado no es motivo para soltarla.
        if (err.code !== err.PERMISSION_DENIED && last.current) return;
        stop();
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }

  const locateRef = useRef(locate);
  useEffect(() => {
    locateRef.current = locate;
  });

  useEffect(() => {
    let cancelled = false;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((permission) => {
        if (!cancelled && permission.state === "granted") locateRef.current();
      })
      .catch(() => {});
    const watch = watchId;
    return () => {
      cancelled = true;
      if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    };
  }, []);

  return { status, accuracy, recenter, locate };
}

export const LOCATION_MESSAGES: Partial<Record<LocationStatus, string>> = {
  insecure:
    "El navegador solo comparte la ubicación en páginas https. Abre la versión publicada (Vercel); por http en tu red local no funciona.",
  unsupported: "Tu navegador no permite obtener la ubicación.",
  denied:
    "Bloqueaste el permiso de ubicación. Actívalo en los ajustes del navegador para este sitio y vuelve a tocar “Mi ubicación”.",
  unavailable: "No pudimos obtener tu ubicación. Revisa que el GPS esté encendido e inténtalo de nuevo.",
};
