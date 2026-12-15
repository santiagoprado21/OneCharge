"use client";

import { useEffect, useRef, useState } from "react";
import type { ConnectorStatus } from "@/lib/types";
import { sessionConnectorId, useAppDispatch, useAppState } from "./app-state";

export function useNow(intervalMs = 1000, enabled = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
  return now;
}

const LIVE_UPDATE_MS = 10_000;

/** Simula cambios de disponibilidad en tiempo real, como si llegaran por OCPI desde cada operador. */
export function useLiveAvailability() {
  const { stations, session } = useAppState();
  const dispatch = useAppDispatch();
  const latest = useRef({ stations, mine: sessionConnectorId(session) });

  useEffect(() => {
    latest.current = { stations, mine: sessionConnectorId(session) };
  }, [stations, session]);

  useEffect(() => {
    const id = setInterval(() => {
      const { stations, mine } = latest.current;
      const candidates = stations
        .flatMap((s) => s.connectors)
        .filter((c) => c.id !== mine && (c.status === "disponible" || c.status === "ocupado"));
      const changes: { connectorId: string; status: ConnectorStatus }[] = [];
      const count = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count && candidates.length; i++) {
        const [c] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
        changes.push({ connectorId: c.id, status: c.status === "disponible" ? "ocupado" : "disponible" });
      }
      dispatch({ type: "liveUpdate", changes });
    }, LIVE_UPDATE_MS);
    return () => clearInterval(id);
  }, [dispatch]);
}

export function useReservationExpiry() {
  const { session } = useAppState();
  const dispatch = useAppDispatch();
  const expiresAt = session.phase === "reserved" ? session.expiresAt : null;

  useEffect(() => {
    if (expiresAt === null) return;
    const timeout = setTimeout(() => dispatch({ type: "expireReservation" }), Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timeout);
  }, [expiresAt, dispatch]);
}
