#!/usr/bin/env node
// Descarga los cargadores reales de una ciudad desde Open Charge Map (si hay OCM_API_KEY) y OpenStreetMap,
// los normaliza, elimina duplicados y los guarda en src/data/stations-<ciudad>.json.
//
// Uso: npm run data:update -- [ciudad]   (por defecto: cali)

import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USER_AGENT = "OneCharge-prototype/0.1";

const CITIES = {
  cali: { id: "cali", name: "Cali", center: { lat: 3.4516, lng: -76.532 }, radiusKm: 30 },
  bogota: { id: "bogota", name: "Bogotá", center: { lat: 4.6761, lng: -74.0486 }, radiusKm: 30 },
  medellin: { id: "medellin", name: "Medellín", center: { lat: 6.2442, lng: -75.5812 }, radiusKm: 30 },
};

const OVERPASS_MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

/** Estaciones a menos de esta distancia se consideran la misma. */
const DUPLICATE_RADIUS_M = 80;

function loadEnvFile() {
  const file = join(ROOT, ".env.local");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function distanceM(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

function parseKw(value) {
  if (value == null) return null;
  const match = String(value).replace(",", ".").match(/[\d.]+/);
  if (!match) return null;
  const n = Number(match[0]);
  if (!Number.isFinite(n) || n <= 0) return null;
  return /\bw\b/i.test(value) && !/kw/i.test(value) ? n / 1000 : n;
}

const LOWERCASE_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "en"]);

function cleanText(value) {
  const s = value?.toString().trim().replace(/\s+/g, " ").replace(/\s+,/g, ",");
  if (!s) return null;
  if (s !== s.toUpperCase() || !/\p{L}{4}/u.test(s)) return s;
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && LOWERCASE_WORDS.has(w) ? w : w.replace(/^\p{L}/u, (c) => c.toUpperCase())))
    .join(" ");
}

function cleanOperator(value) {
  return cleanText(value)?.replace(/\s*\((Colombia|Columbia|CO)\)$/i, "") ?? null;
}

// ---------- OpenStreetMap ----------

const OSM_SOCKETS = {
  type2: "Tipo 2",
  type2_cable: "Tipo 2",
  type2_combo: "CCS2",
  type1_combo: "CCS1",
  chademo: "CHAdeMO",
  type1: "J1772",
  gb_dc: "GB/T",
  gb_ac: "GB/T",
};

function osmConnectors(tags) {
  const connectors = [];
  for (const [key, type] of Object.entries(OSM_SOCKETS)) {
    const raw = tags[`socket:${key}`];
    if (!raw || raw === "no") continue;
    const count = Number.parseInt(raw, 10);
    const powerKw = parseKw(tags[`socket:${key}:output`]);
    for (let i = 0; i < (Number.isFinite(count) && count > 0 ? Math.min(count, 12) : 1); i++) {
      connectors.push({ type, powerKw, operational: true });
    }
  }
  return connectors;
}

async function fetchOsm(city) {
  const r = city.radiusKm * 1000;
  const { lat, lng } = city.center;
  const query = `[out:json][timeout:60];(
    node["amenity"="charging_station"](around:${r},${lat},${lng});
    way["amenity"="charging_station"](around:${r},${lat},${lng});
  );out center tags;`;

  for (let attempt = 0; attempt < 3; attempt++) {
    for (const mirror of OVERPASS_MIRRORS) {
      try {
        const res = await fetch(mirror, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(70_000),
        });
        const text = await res.text();
        if (!res.ok || !text.trimStart().startsWith("{")) {
          const reason = res.ok ? "devolvió un error" : `respondió ${res.status}`;
          console.warn(`  OpenStreetMap: ${new URL(mirror).host} ${reason}, probando otro servidor…`);
          continue;
        }
        const elements = JSON.parse(text).elements ?? [];
        return elements.map((el) => {
          const tags = el.tags ?? {};
          const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" #");
          return {
            id: `osm-${el.type}-${el.id}`,
            name: cleanText(tags.name),
            operator: cleanOperator(tags.operator) ?? cleanOperator(tags.brand) ?? cleanOperator(tags.network),
            address: cleanText(street),
            lat: el.lat ?? el.center.lat,
            lng: el.lon ?? el.center.lon,
            hours: cleanText(tags.opening_hours),
            usageCost: cleanText(tags.charge),
            connectors: osmConnectors(tags),
            source: { name: "OpenStreetMap", url: `https://www.openstreetmap.org/${el.type}/${el.id}` },
          };
        });
      } catch (err) {
        console.warn(`  OpenStreetMap: ${new URL(mirror).host} falló (${err.cause?.code ?? err.message}), probando otro servidor…`);
      }
    }
    await sleep(5000 * (attempt + 1));
  }
  throw new Error("Ningún servidor de OpenStreetMap respondió. Intenta de nuevo en unos minutos.");
}

// ---------- Open Charge Map ----------

function ocmConnectorType(title = "") {
  if (/CCS.*(Type 2|EU)|Combo 2|CCS2/i.test(title)) return "CCS2";
  if (/CCS.*(Type 1|SAE)|Combo 1|CCS1/i.test(title)) return "CCS1";
  if (/CHAdeMO/i.test(title)) return "CHAdeMO";
  if (/GB-?T/i.test(title)) return "GB/T";
  if (/Type 2|Mennekes|62196-2/i.test(title)) return "Tipo 2";
  if (/J1772|Type 1/i.test(title)) return "J1772";
  return "Sin datos";
}

async function fetchOcm(city, key) {
  const params = new URLSearchParams({
    output: "json",
    latitude: String(city.center.lat),
    longitude: String(city.center.lng),
    distance: String(city.radiusKm),
    distanceunit: "KM",
    maxresults: "500",
    compact: "false",
    verbose: "false",
    key,
  });
  const res = await fetch(`https://api.openchargemap.io/v3/poi/?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Open Charge Map respondió ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const pois = await res.json();

  return pois.map((poi) => {
    const info = poi.AddressInfo ?? {};
    const operator = cleanOperator(poi.OperatorInfo?.Title);
    const stationDown = poi.StatusType?.IsOperational === false;
    const connectors = (poi.Connections ?? []).flatMap((c) => {
      const quantity = Math.min(Math.max(c.Quantity ?? 1, 1), 12);
      return Array.from({ length: quantity }, () => ({
        type: ocmConnectorType(c.ConnectionType?.Title ?? c.ConnectionType?.FormalName),
        powerKw: c.PowerKW > 0 ? c.PowerKW : null,
        operational: !stationDown && c.StatusType?.IsOperational !== false,
      }));
    });
    return {
      id: `ocm-${poi.ID}`,
      name: cleanText(info.Title),
      operator: operator && !/unknown/i.test(operator) ? operator : null,
      address: cleanText([cleanText(info.AddressLine1), cleanText(info.Town)].filter(Boolean).join(", ")),
      lat: info.Latitude,
      lng: info.Longitude,
      hours: cleanText(info.AccessComments),
      usageCost: cleanText(poi.UsageCost),
      connectors,
      source: { name: "Open Charge Map", url: `https://openchargemap.org/site/poi/details/${poi.ID}` },
    };
  });
}

// ---------- Combinar y completar ----------

function merge(primary, secondary) {
  const result = [...primary];
  for (const s of secondary) {
    const twin = result.find((p) => distanceM(p, s) < DUPLICATE_RADIUS_M);
    if (!twin) {
      result.push(s);
      continue;
    }
    twin.name ??= s.name;
    twin.operator ??= s.operator;
    twin.address ??= s.address;
    twin.hours ??= s.hours;
    twin.usageCost ??= s.usageCost;
    if (!twin.connectors.length) twin.connectors = s.connectors;
  }
  return result;
}

async function reverseGeocode(station) {
  const params = new URLSearchParams({
    format: "jsonv2",
    lat: String(station.lat),
    lon: String(station.lng),
    zoom: "18",
    "accept-language": "es",
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return null;
  return res.json();
}

async function fillMissingInfo(stations) {
  for (const s of stations) {
    if (s.name && s.address) continue;
    try {
      const place = await reverseGeocode(s);
      const a = place?.address ?? {};
      const area = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.city_district ?? a.town ?? a.city;
      const street = [a.road, a.house_number].filter(Boolean).join(" #");
      s.address ??= cleanText([street, area].filter(Boolean).join(", "));
      s.name ??= cleanText(place?.name) ?? (area ? `Punto de carga ${area}` : null);
    } catch {
      // Sin red o límite de Nominatim: se usa el nombre genérico.
    }
    s.name ??= "Punto de carga";
    await sleep(1100);
  }
}

async function main() {
  loadEnvFile();
  const cityId = process.argv[2] ?? "cali";
  const city = CITIES[cityId];
  if (!city) throw new Error(`Ciudad desconocida "${cityId}". Opciones: ${Object.keys(CITIES).join(", ")}`);

  console.log(`Actualizando cargadores de ${city.name} (radio ${city.radiusKm} km)…`);
  const sources = [];
  let ocm = [];
  if (process.env.OCM_API_KEY) {
    ocm = await fetchOcm(city, process.env.OCM_API_KEY);
    sources.push("Open Charge Map");
    console.log(`  Open Charge Map: ${ocm.length} estaciones`);
  } else {
    console.log("  Open Charge Map: omitido (falta OCM_API_KEY en .env.local)");
  }

  const osm = await fetchOsm(city);
  sources.push("OpenStreetMap");
  console.log(`  OpenStreetMap: ${osm.length} estaciones`);

  const stations = merge(ocm, osm).filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
  await fillMissingInfo(stations);
  stations.sort((a, b) => distanceM(city.center, a) - distanceM(city.center, b));

  const out = join(ROOT, "src", "data", `stations-${city.id}.json`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(
    out,
    `${JSON.stringify({ city, generatedAt: new Date().toISOString(), sources, stations }, null, 2)}\n`,
  );
  console.log(`Listo: ${stations.length} estaciones guardadas en ${out.replace(`${ROOT}/`, "")}`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
