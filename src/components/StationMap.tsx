"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { BRAND } from "@/components/BrandMark";
import type { StationView } from "@/lib/filters";
import type { ChargerSuggestion, LatLng } from "@/lib/types";

type PinState = "available" | "busy" | "offline";

const PIN_COLORS: Record<PinState, string> = {
  available: "#16a34a",
  busy: "#d97706",
  offline: "#9ca3af",
};

const iconCache = new Map<string, L.DivIcon>();

function pinIcon(state: PinState, count: number, selected: boolean, reservedByMe: boolean) {
  const key = `${state}-${count}-${selected}-${reservedByMe}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const size = selected ? 44 : 34;
  const color = reservedByMe ? BRAND.main : PIN_COLORS[state];
  const label = reservedByMe ? "★" : state === "offline" ? "–" : String(count);
  const pulse = reservedByMe || state === "available";
  const icon = L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<div class="oc-pin-wrap" style="--pin:${color};width:${size}px;height:${size}px">
      ${pulse ? '<span class="oc-pulse"></span>' : ""}
      <div class="oc-pin${selected ? " oc-pin--selected" : ""}" style="width:${size}px;height:${size}px">
        <span>${label}</span>
      </div>
    </div>`,
  });
  iconCache.set(key, icon);
  return icon;
}

function pinState(view: StationView): PinState {
  if (view.availableCount > 0) return "available";
  if (view.matching.every((c) => c.status === "fuera_de_servicio")) return "offline";
  return "busy";
}

const suggestionIcon = L.divIcon({
  className: "",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  html: `<div class="oc-pin oc-pin--suggested" style="--pin:#6b7280;width:30px;height:30px"><span>?</span></div>`,
});

/**
 * Vuela al objetivo cuando cambia; ignora el valor inicial para no pisar el encuadre de apertura.
 * `bottomInset` es la franja inferior tapada por el panel: el objetivo queda centrado en la parte visible.
 */
function FlyTo({ target, minZoom = 0, bottomInset }: { target: LatLng | null; minZoom?: number; bottomInset: number }) {
  const map = useMap();
  const lat = target?.lat;
  const lng = target?.lng;
  const initial = useRef({ lat, lng });
  const inset = useRef(bottomInset);
  useEffect(() => {
    inset.current = bottomInset;
  }, [bottomInset]);
  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    if (initial.current.lat === lat && initial.current.lng === lng) return;
    initial.current = { lat: undefined, lng: undefined };
    const zoom = Math.max(map.getZoom(), minZoom);
    const center = map.unproject(map.project([lat, lng], zoom).add([0, inset.current / 2]), zoom);
    map.flyTo(center, zoom, { duration: 0.6 });
  }, [map, lat, lng, minZoom]);
  return null;
}

function FitOnOpen({ points, bottomInset }: { points: LatLng[]; bottomInset: number }) {
  const map = useMap();
  const done = useRef(false);
  const inset = useRef(bottomInset);
  useEffect(() => {
    if (done.current || points.length < 2) return;
    done.current = true;
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), {
      paddingTopLeft: [40, 40],
      paddingBottomRight: [40, 40 + inset.current],
      maxZoom: 14,
    });
  }, [map, points]);
  return null;
}

function PickLocation({ active, onPick }: { active: boolean; onPick: (location: LatLng) => void }) {
  const map = useMapEvents({
    click: (e) => {
      if (active) onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  useEffect(() => {
    map.getContainer().style.cursor = active ? "crosshair" : "";
  }, [map, active]);
  return null;
}

interface Props {
  views: StationView[];
  allStations: LatLng[];
  suggestions: ChargerSuggestion[];
  selectedId: string | null;
  reservedStationId: string | null;
  userLocation: LatLng;
  bottomInset: number;
  picking: boolean;
  onSelect: (id: string) => void;
  onPick: (location: LatLng) => void;
}

export default function StationMap({
  views,
  allStations,
  suggestions,
  selectedId,
  reservedStationId,
  userLocation,
  bottomInset,
  picking,
  onSelect,
  onPick,
}: Props) {
  const selected = views.find((v) => v.station.id === selectedId)?.station ?? null;

  return (
    <MapContainer
      center={[userLocation.lat, userLocation.lng]}
      zoom={12}
      zoomControl={false}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CircleMarker
        center={[userLocation.lat, userLocation.lng]}
        radius={9}
        pathOptions={{ color: "#fff", weight: 3, fillColor: BRAND.main, fillOpacity: 1 }}
      />
      {views.map((view) => (
        <Marker
          key={view.station.id}
          position={[view.station.lat, view.station.lng]}
          icon={pinIcon(
            pinState(view),
            view.availableCount,
            view.station.id === selectedId,
            view.station.id === reservedStationId,
          )}
          zIndexOffset={view.station.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => !picking && onSelect(view.station.id) }}
        />
      ))}
      {suggestions.map((s) => (
        <Marker key={s.id} position={[s.lat, s.lng]} icon={suggestionIcon}>
          <Tooltip direction="top" offset={[0, -28]}>
            Sugerido por ti: {s.name} (pendiente de verificar)
          </Tooltip>
        </Marker>
      ))}
      <FitOnOpen points={allStations} bottomInset={bottomInset} />
      <PickLocation active={picking} onPick={onPick} />
      <FlyTo target={selected} minZoom={15} bottomInset={bottomInset} />
      <FlyTo target={userLocation} bottomInset={bottomInset} />
    </MapContainer>
  );
}
