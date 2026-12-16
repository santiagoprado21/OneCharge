"use client";

import { CircleHelp, History, LocateFixed, MapPinPlus, Moon, Sun, Zap } from "lucide-react";
import dynamic from "next/dynamic";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_FILTERS, applyFilters, type StationView } from "@/lib/filters";
import { distanceKm } from "@/lib/geo";
import { CITY, DATA_GENERATED_AT, DATA_SOURCES, OPERATORS_BY_ID } from "@/lib/stations";
import type { Connector, LatLng } from "@/lib/types";
import { AppStateProvider, useAppDispatch, useAppState } from "./app-state";
import { ReportSheet, SuggestSheet } from "./CommunitySheets";
import { FilterPanel } from "./FilterPanel";
import { HistoryView } from "./HistoryView";
import { useLiveAvailability, useReservationExpiry } from "./hooks";
import { InstallBanner } from "./InstallBanner";
import { LocationNotice } from "./LocationNotice";
import { ONBOARDING_STORAGE_KEY, Onboarding } from "./Onboarding";
import { ReserveSheet } from "./ReserveSheet";
import { SessionPanel } from "./SessionPanel";
import { StationDetail } from "./StationDetail";
import { StationList } from "./StationList";
import { SNAP_FRACTION, isDesktop, useBottomSheet } from "./use-bottom-sheet";
import { LOCATION_MESSAGES, useGeolocation } from "./use-geolocation";
import { useTheme } from "./use-theme";

const StationMap = dynamic(() => import("./StationMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-gray-100" />,
});

const operatorName = (id: string) => OPERATORS_BY_ID[id]?.name ?? "";

export default function OneChargeApp() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}

function AppShell() {
  const { stations, filters, selectedStationId, userLocation, locatedByGps, session, suggestions, favorites } =
    useAppState();
  const dispatch = useAppDispatch();
  const { theme, toggle: toggleTheme } = useTheme();
  const [panel, setPanel] = useState<"stations" | "history">("stations");
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem(ONBOARDING_STORAGE_KEY));
  const [reserving, setReserving] = useState<{ stationId: string; connectorId: string } | null>(null);
  const [reportingStationId, setReportingStationId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [suggestAt, setSuggestAt] = useState<LatLng | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const { snap, setSnap, dragHandlers } = useBottomSheet(rootRef, sheetRef);
  const contentRef = useRef<HTMLDivElement>(null);
  const geo = useGeolocation();
  const locationMessage = LOCATION_MESSAGES[geo.status];
  const kmFromCity = locatedByGps ? Math.round(distanceKm(userLocation, CITY.center)) : 0;
  const outsideCity = kmFromCity > CITY.radiusKm * 1.5;
  /** Fuera de la ciudad no se vuela a la persona: el mapa quedaría vacío. Las distancias sí usan su ubicación. */
  const recenter = outsideCity ? null : geo.recenter;

  useLiveAvailability();
  useReservationExpiry();

  const showingList = !selectedStationId && panel === "stations";
  const listScrollTop = useRef(0);
  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ top: showingList ? listScrollTop.current : 0 });
  }, [selectedStationId, panel, showingList]);

  const reservedStationId =
    session.phase === "reserved" || session.phase === "charging" ? session.stationId : null;

  const views = useMemo(() => {
    const pool = filters.favoritesOnly ? stations.filter((s) => favorites.includes(s.id)) : stations;
    return applyFilters(pool, filters, userLocation, operatorName);
  }, [stations, filters, userLocation, favorites]);

  /** Las estaciones seleccionadas o reservadas se muestran aunque los filtros las oculten. */
  const unfilteredView = (id: string | null): StationView | null => {
    if (!id) return null;
    const station = stations.find((s) => s.id === id);
    if (!station) return null;
    return (
      views.find((v) => v.station.id === id) ??
      applyFilters([station], { ...DEFAULT_FILTERS, sort: filters.sort }, userLocation, operatorName)[0] ??
      null
    );
  };

  const selectedView = unfilteredView(selectedStationId);
  const reservedView = unfilteredView(reservedStationId);
  const mapViews =
    reservedView && !views.includes(reservedView) ? [...views, reservedView] : views;
  const availableStations = views.filter((v) => v.availableCount > 0).length;
  const stationPoints = useMemo(() => stations.map(({ lat, lng }) => ({ lat, lng })), [stations]);
  const reportingStation = stations.find((s) => s.id === reportingStationId) ?? null;

  /** Parte del mapa tapada por el panel en celular, para centrar los pines en la zona visible. */
  const mapBottomInset = isDesktop()
    ? 0
    : Math.round(window.innerHeight * Math.min(SNAP_FRACTION[snap], SNAP_FRACTION.half));

  function selectStation(id: string) {
    dispatch({ type: "select", stationId: id });
    if (snap === "peek") setSnap("half");
  }

  function closeIntro() {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    setShowIntro(false);
    if (geo.status === "idle") geo.locate();
  }

  function toggleHistory() {
    dispatch({ type: "select", stationId: null });
    setPanel((p) => (p === "history" ? "stations" : "history"));
    setSnap("full");
  }

  function openReserve(connector: Connector) {
    if (selectedStationId) setReserving({ stationId: selectedStationId, connectorId: connector.id });
  }

  return (
    <div ref={rootRef} className="group/app relative h-dvh w-full overflow-hidden md:flex">
      <aside
        ref={sheetRef}
        className="absolute inset-x-0 bottom-0 z-20 flex h-(--sheet-h) flex-col rounded-t-3xl bg-surface shadow-[0_-8px_30px_rgba(0,0,0,0.12)] transition-[height] duration-300 ease-out group-data-dragging/app:transition-none md:static md:h-full md:w-[420px] md:shrink-0 md:rounded-none md:border-r md:border-gray-200 md:shadow-none md:transition-none"
      >
        <div {...dragHandlers} className="shrink-0 touch-pan-x select-none md:select-auto">
          <button
            type="button"
            onClick={() => setSnap(snap === "full" ? "half" : "full")}
            className="flex w-full justify-center pb-1 pt-2.5 md:hidden"
            aria-label={snap === "full" ? "Contraer lista" : "Expandir lista"}
          >
            <span className="h-1.5 w-10 rounded-full bg-gray-300" />
          </button>

          <header className="space-y-3 border-b border-gray-100 px-4 pb-3 pt-1 md:pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#3366ff] to-[#163ad8] text-white shadow-sm shadow-brand-600/30">
                  <Zap className="h-5 w-5 fill-white" />
                </span>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold leading-tight">OneCharge</h1>
                  <p className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="h-1.5 w-1.5 animate-live-dot rounded-full bg-green-500" />
                    <span className="truncate">
                      <span className="font-semibold text-gray-900">{availableStations}</span> con cupo en{" "}
                      {CITY.name}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center">
                <IconButton label="Tu actividad" active={panel === "history" && !selectedView} onClick={toggleHistory}>
                  <History className="h-5 w-5" />
                </IconButton>
                <IconButton label={theme === "dark" ? "Modo claro" : "Modo oscuro"} onClick={toggleTheme}>
                  {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </IconButton>
                <IconButton label="Cómo funciona" onClick={() => setShowIntro(true)}>
                  <CircleHelp className="h-5 w-5" />
                </IconButton>
              </div>
            </div>
            {!selectedView && panel === "stations" && <FilterPanel onFocusSearch={() => setSnap("full")} />}
          </header>
        </div>

        <div
          ref={contentRef}
          onScroll={(e) => {
            if (showingList) listScrollTop.current = e.currentTarget.scrollTop;
          }}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] md:pb-0"
        >
          <LocationNotice
            status={geo.status}
            message={locationMessage}
            kmFromCity={kmFromCity}
            outsideCity={outsideCity && showingList}
            showInvite={showingList}
            onEnable={geo.locate}
          />
          {selectedView ? (
            <div key={selectedView.station.id} className="animate-fade-in">
              <StationDetail
                view={selectedView}
                onReserve={openReserve}
                onReport={() => setReportingStationId(selectedView.station.id)}
              />
            </div>
          ) : panel === "history" ? (
            <div className="animate-fade-in">
              <HistoryView
                onBack={() => setPanel("stations")}
                onOpenStation={(id) => {
                  setPanel("stations");
                  selectStation(id);
                }}
              />
            </div>
          ) : (
            <div className="animate-fade-in">
              <InstallBanner />
              <StationList views={views} reservedStationId={reservedStationId} />
            </div>
          )}
        </div>

        <p className="hidden border-t border-gray-100 px-4 py-2 text-[11px] text-gray-400 md:block">
          Ubicaciones reales: {DATA_SOURCES.join(" y ")} (actualizado{" "}
          {new Date(DATA_GENERATED_AT).toLocaleDateString("es-CO")}). Disponibilidad simulada; precios estimados salvo que el operador los publique.
        </p>
      </aside>

      <main className="relative isolate h-full md:flex-1">
        <StationMap
          views={mapViews}
          allStations={stationPoints}
          suggestions={suggestions}
          selectedId={selectedStationId}
          reservedStationId={reservedStationId}
          userLocation={userLocation}
          locatedByGps={locatedByGps}
          accuracyM={geo.accuracy}
          recenter={recenter}
          bottomInset={mapBottomInset}
          picking={picking}
          onSelect={selectStation}
          onPick={(location) => {
            setPicking(false);
            setSuggestAt(location);
          }}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-[550] h-[env(safe-area-inset-top)] bg-linear-to-b from-black/45 to-transparent md:hidden" />

        {picking && (
          <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[600] mx-auto flex max-w-md items-center justify-between gap-3 animate-fade-down rounded-2xl bg-gray-900 px-4 py-3 text-sm text-surface shadow-lg">
            <span>Toca el mapa donde está el cargador</span>
            <button type="button" onClick={() => setPicking(false)} className="font-semibold text-brand-300">
              Cancelar
            </button>
          </div>
        )}

        <div
          className={`absolute bottom-[calc(var(--sheet-h)+0.75rem)] right-3 z-[500] flex flex-col items-end gap-2 transition-[bottom,opacity] duration-300 ease-out group-data-dragging/app:transition-none md:bottom-auto md:top-3 md:opacity-100 ${
            snap === "full" ? "pointer-events-none opacity-0 md:pointer-events-auto" : ""
          }`}
        >
          <button
            type="button"
            onClick={geo.locate}
            disabled={geo.status === "locating"}
            className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm font-medium shadow-md hover:bg-gray-50"
          >
            <LocateFixed
              className={`h-4 w-4 ${geo.status === "active" ? "text-brand-600" : "text-gray-600"} ${
                geo.status === "locating" ? "animate-pulse" : ""
              }`}
            />
            {geo.status === "locating" ? "Buscando…" : "Mi ubicación"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPicking(true);
              setSnap("peek");
            }}
            className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm font-medium shadow-md hover:bg-gray-50"
          >
            <MapPinPlus className="h-4 w-4 text-gray-600" />
            Sugerir cargador
          </button>
        </div>
      </main>

      {session.phase !== "idle" && (
        <div className="pointer-events-none absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex justify-center px-3 md:bottom-6 md:left-[420px] md:top-auto">
          <div key={session.phase} className="pointer-events-auto w-full max-w-md animate-fade-down">
            <SessionPanel />
          </div>
        </div>
      )}

      {reserving && (
        <ReserveSheet
          stationId={reserving.stationId}
          connectorId={reserving.connectorId}
          onClose={() => setReserving(null)}
        />
      )}

      {reportingStation && <ReportSheet station={reportingStation} onClose={() => setReportingStationId(null)} />}

      {suggestAt && <SuggestSheet location={suggestAt} onClose={() => setSuggestAt(null)} />}

      {showIntro && <Onboarding onClose={closeIntro} />}
    </div>
  );
}

function IconButton({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors md:h-9 md:w-9 ${
        active ? "bg-brand-50 text-brand-700" : "text-gray-500 hover:bg-gray-100 hover:text-gray-800"
      }`}
    >
      {children}
    </button>
  );
}
