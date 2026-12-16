// Logo para las imágenes generadas con next/og (íconos e imagen para compartir). Solo estilos en línea.

// Debe coincidir con la paleta --color-brand-* de globals.css.
export const BRAND = {
  light: "#3a3a3a",
  main: "#171717",
  dark: "#0a0a0a",
  night: "#000000",
};

const BOLT_PATH =
  "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z";

/** `boltScale` controla el tamaño del rayo; el ícono "maskable" de Android lo necesita más pequeño. */
export function BrandMark({ size, radius, boltScale = 0.6 }: { size: number; radius: number; boltScale?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(135deg, ${BRAND.light} 0%, ${BRAND.dark} 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={size * boltScale} height={size * boltScale} viewBox="0 0 24 24">
        <path d={BOLT_PATH} fill="white" />
      </svg>
    </div>
  );
}
