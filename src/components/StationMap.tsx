"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { StationView } from "@/lib/filters";
import type { LatLng } from "@/lib/types";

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
  const color = reservedByMe ? "#2563eb" : PIN_COLORS[state];
  const label = reservedByMe ? "★" : state === "offline" ? "–" : String(count);
  const icon = L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<div class="oc-pin${selected ? " oc-pin--selected" : ""}" style="--pin:${color};width:${size}px;height:${size}px">
      <span>${label}</span>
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

function FlyTo({ target, minZoom = 0 }: { target: LatLng | null; minZoom?: number }) {
  const map = useMap();
  const lat = target?.lat;
  const lng = target?.lng;
  useEffect(() => {
    if (lat !== undefined && lng !== undefined) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), minZoom), { duration: 0.6 });
    }
  }, [map, lat, lng, minZoom]);
  return null;
}

interface Props {
  views: StationView[];
  selectedId: string | null;
  reservedStationId: string | null;
  userLocation: LatLng;
  onSelect: (id: string) => void;
}

export default function StationMap({ views, selectedId, reservedStationId, userLocation, onSelect }: Props) {
  const selected = views.find((v) => v.station.id === selectedId)?.station ?? null;

  return (
    <MapContainer
      center={[userLocation.lat, userLocation.lng]}
      zoom={13}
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
        pathOptions={{ color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}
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
          eventHandlers={{ click: () => onSelect(view.station.id) }}
        />
      ))}
      <FlyTo target={selected} minZoom={15} />
      <FlyTo target={userLocation} />
    </MapContainer>
  );
}
