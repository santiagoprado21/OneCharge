import { ImageResponse } from "next/og";
import { BRAND, BrandMark } from "@/components/BrandMark";
import { CITY, createStations } from "@/lib/stations";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `OneCharge: todos los cargadores de ${CITY.name} en una sola app`;

const FEATURES = ["Filtra por velocidad y precio", "Reserva con 5 min de margen", "Paga en la app"];

export default function OpengraphImage() {
  const count = createStations().length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          color: "white",
          background: `linear-gradient(135deg, ${BRAND.night} 0%, ${BRAND.dark} 55%, ${BRAND.light} 100%)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <BrandMark size={88} radius={22} />
          <span style={{ fontSize: 56, fontWeight: 700 }}>OneCharge</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}>
            {`Todos los cargadores de ${CITY.name}, en una sola app`}
          </span>
          <span style={{ fontSize: 30, opacity: 0.85 }}>
            {`${count} puntos de carga de todos los operadores en un solo mapa`}
          </span>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {FEATURES.map((f) => (
            <span
              key={f}
              style={{
                fontSize: 26,
                padding: "12px 24px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.16)",
                border: "1px solid rgba(255,255,255,0.3)",
              }}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
