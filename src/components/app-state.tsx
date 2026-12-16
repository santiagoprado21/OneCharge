"use client";

import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from "react";
import { chargingProgress } from "@/lib/charging";
import { DEFAULT_LOCATION, PAYMENT_METHODS, RESERVATION_FEE, RESERVATION_MARGIN_MIN } from "@/lib/config";
import { DEFAULT_FILTERS, type Filters } from "@/lib/filters";
import { connectorLabel } from "@/lib/format";
import { OPERATORS_BY_ID, createStations } from "@/lib/stations";
import type {
  ChargerSuggestion,
  ConnectorStatus,
  LatLng,
  Receipt,
  Session,
  Station,
  StationReport,
} from "@/lib/types";

export interface AppState {
  stations: Station[];
  filters: Filters;
  selectedStationId: string | null;
  userLocation: LatLng;
  locatedByGps: boolean;
  session: Session;
  reports: StationReport[];
  suggestions: ChargerSuggestion[];
  favorites: string[];
  history: Receipt[];
}

export type Action =
  | { type: "setFilters"; filters: Partial<Filters> }
  | { type: "resetFilters" }
  | { type: "select"; stationId: string | null }
  | { type: "setLocation"; location: LatLng }
  | { type: "liveUpdate"; changes: { connectorId: string; status: ConnectorStatus }[] }
  | {
      type: "reserve";
      stationId: string;
      connectorId: string;
      paymentMethodId: string;
      etaMin: number;
      now: number;
    }
  | { type: "cancelReservation" }
  | { type: "expireReservation" }
  | { type: "demoSkipToLastMinute"; now: number }
  | { type: "startCharging"; now: number; startSoc: number }
  | { type: "finishCharging"; now: number }
  | { type: "dismissSession" }
  | { type: "addReport"; report: StationReport }
  | { type: "addSuggestion"; suggestion: ChargerSuggestion }
  | { type: "toggleFavorite"; stationId: string };

const STORAGE_KEY = "onecharge:session:v2";
const COMMUNITY_STORAGE_KEY = "onecharge:community:v1";
const PERSONAL_STORAGE_KEY = "onecharge:me:v1";
const HISTORY_LIMIT = 50;

function setConnectorStatus(stations: Station[], connectorId: string, status: ConnectorStatus): Station[] {
  return stations.map((s) =>
    s.connectors.some((c) => c.id === connectorId)
      ? { ...s, connectors: s.connectors.map((c) => (c.id === connectorId ? { ...c, status } : c)) }
      : s,
  );
}

export function findConnector(stations: Station[], stationId: string, connectorId: string) {
  const station = stations.find((s) => s.id === stationId);
  const connector = station?.connectors.find((c) => c.id === connectorId);
  return station && connector ? { station, connector } : null;
}

export function sessionConnectorId(session: Session): string | null {
  return session.phase === "reserved" || session.phase === "charging" ? session.connectorId : null;
}

export function appReducer(state: AppState, action: Action): AppState {
  const { session } = state;

  switch (action.type) {
    case "setFilters":
      return { ...state, filters: { ...state.filters, ...action.filters } };

    case "resetFilters":
      return { ...state, filters: { ...DEFAULT_FILTERS, query: state.filters.query, sort: state.filters.sort } };

    case "select":
      return { ...state, selectedStationId: action.stationId };

    case "setLocation":
      return { ...state, userLocation: action.location, locatedByGps: true };

    case "liveUpdate": {
      const mine = sessionConnectorId(session);
      let stations = state.stations;
      for (const change of action.changes) {
        if (change.connectorId !== mine) {
          stations = setConnectorStatus(stations, change.connectorId, change.status);
        }
      }
      return { ...state, stations };
    }

    case "reserve": {
      if (session.phase === "reserved" || session.phase === "charging") return state;
      const found = findConnector(state.stations, action.stationId, action.connectorId);
      if (found?.connector.status !== "disponible") return state;
      const holdMin = action.etaMin + RESERVATION_MARGIN_MIN;
      return {
        ...state,
        stations: setConnectorStatus(state.stations, action.connectorId, "reservado"),
        session: {
          phase: "reserved",
          stationId: action.stationId,
          connectorId: action.connectorId,
          paymentMethodId: action.paymentMethodId,
          createdAt: action.now,
          expiresAt: action.now + holdMin * 60_000,
          etaMin: action.etaMin,
        },
      };
    }

    case "cancelReservation":
      if (session.phase !== "reserved") return state;
      return {
        ...state,
        stations: setConnectorStatus(state.stations, session.connectorId, "disponible"),
        session: { phase: "idle" },
      };

    case "expireReservation": {
      if (session.phase !== "reserved") return state;
      const station = state.stations.find((s) => s.id === session.stationId);
      return {
        ...state,
        stations: setConnectorStatus(state.stations, session.connectorId, "disponible"),
        session: { phase: "expired", stationName: station?.name ?? "" },
      };
    }

    case "demoSkipToLastMinute":
      if (session.phase !== "reserved") return state;
      return { ...state, session: { ...session, expiresAt: action.now + 60_000 } };

    case "startCharging":
      if (session.phase !== "reserved") return state;
      return {
        ...state,
        stations: setConnectorStatus(state.stations, session.connectorId, "ocupado"),
        session: {
          phase: "charging",
          stationId: session.stationId,
          connectorId: session.connectorId,
          paymentMethodId: session.paymentMethodId,
          startedAt: action.now,
          startSoc: action.startSoc,
        },
      };

    case "finishCharging": {
      if (session.phase !== "charging") return state;
      const found = findConnector(state.stations, session.stationId, session.connectorId);
      if (!found) return state;
      const { station, connector } = found;
      const progress = chargingProgress(connector.powerKw, session.startSoc, session.startedAt, action.now);
      const energyCost = progress.energyKwh * connector.pricePerKwh;
      const payment = PAYMENT_METHODS.find((p) => p.id === session.paymentMethodId);
      const receipt: Receipt = {
        stationId: station.id,
        stationName: station.name,
        operatorName: OPERATORS_BY_ID[station.operatorId]?.name ?? "",
        connectorLabel: connectorLabel(connector),
        energyKwh: progress.energyKwh,
        pricePerKwh: connector.pricePerKwh,
        energyCost,
        reservationFee: RESERVATION_FEE,
        total: Math.max(energyCost, RESERVATION_FEE),
        durationMin: progress.elapsedMin,
        paymentLabel: payment ? `${payment.label} ${payment.detail}` : "",
        finishedAt: action.now,
      };
      return {
        ...state,
        stations: setConnectorStatus(state.stations, session.connectorId, "disponible"),
        session: { phase: "completed", receipt },
        history: [receipt, ...state.history].slice(0, HISTORY_LIMIT),
      };
    }

    case "dismissSession":
      if (session.phase === "reserved" || session.phase === "charging") return state;
      return { ...state, session: { phase: "idle" } };

    case "addReport":
      return { ...state, reports: [action.report, ...state.reports] };

    case "addSuggestion":
      return { ...state, suggestions: [action.suggestion, ...state.suggestions] };

    case "toggleFavorite":
      return {
        ...state,
        favorites: state.favorites.includes(action.stationId)
          ? state.favorites.filter((id) => id !== action.stationId)
          : [action.stationId, ...state.favorites],
      };
  }
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function initialState(): AppState {
  const community = loadJson<Pick<AppState, "reports" | "suggestions">>(COMMUNITY_STORAGE_KEY, {
    reports: [],
    suggestions: [],
  });
  const personal = loadJson<Pick<AppState, "favorites" | "history">>(PERSONAL_STORAGE_KEY, {
    favorites: [],
    history: [],
  });
  const fresh: AppState = {
    stations: createStations(),
    filters: DEFAULT_FILTERS,
    selectedStationId: null,
    userLocation: DEFAULT_LOCATION,
    locatedByGps: false,
    session: { phase: "idle" },
    reports: community.reports,
    suggestions: community.suggestions,
    favorites: personal.favorites,
    history: personal.history,
  };
  const session = loadJson<Session>(STORAGE_KEY, { phase: "idle" });
  if (session.phase !== "reserved" && session.phase !== "charging") return { ...fresh, session };
  // La reserva o carga guardada solo se recupera si el conector sigue existiendo en los datos actuales.
  if (!findConnector(fresh.stations, session.stationId, session.connectorId)) return fresh;
  const status = session.phase === "reserved" ? "reservado" : "ocupado";
  return { ...fresh, session, stations: setConnectorStatus(fresh.stations, session.connectorId, status) };
}

const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<Dispatch<Action> | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, initialState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.session));
  }, [state.session]);

  useEffect(() => {
    localStorage.setItem(
      COMMUNITY_STORAGE_KEY,
      JSON.stringify({ reports: state.reports, suggestions: state.suggestions }),
    );
  }, [state.reports, state.suggestions]);

  useEffect(() => {
    localStorage.setItem(
      PERSONAL_STORAGE_KEY,
      JSON.stringify({ favorites: state.favorites, history: state.history }),
    );
  }, [state.favorites, state.history]);

  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error("useAppState debe usarse dentro de AppStateProvider");
  return ctx;
}

export function useAppDispatch() {
  const ctx = useContext(DispatchContext);
  if (!ctx) throw new Error("useAppDispatch debe usarse dentro de AppStateProvider");
  return ctx;
}
