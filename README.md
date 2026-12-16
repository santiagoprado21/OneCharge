# OneCharge

Prototipo de una app que centraliza la carga pública de vehículos eléctricos: todos los cargadores de todos los
operadores en un solo mapa, con filtros, reserva con margen de 5 minutos y pago en la misma app.

Arranca con **Cali**. Las ubicaciones son reales (OpenStreetMap y, si configuras la llave, Open Charge Map). La
disponibilidad se simula y los precios se estiman, porque ninguna fuente pública los publica en vivo. Los pagos son
simulados.

## Cómo correrlo

Requiere Node 20 o superior (`nvm use` toma la versión de `.nvmrc`).

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Actualizar los cargadores

Los datos viven en `src/data/stations-cali.json` y se generan con:

```bash
npm run data:update          # Cali (por defecto)
npm run data:update -- bogota
```

El script descarga los cargadores de OpenStreetMap, completa nombres y direcciones faltantes con Nominatim y, si
existe `OCM_API_KEY`, los combina con Open Charge Map (que suele tener más estaciones y mejores datos de
conectores). Para activar Open Charge Map:

1. Crea una cuenta gratuita y una llave en [openchargemap.org](https://openchargemap.org/site/develop/api).
2. Copia `.env.example` como `.env.local` y pega la llave.
3. Corre `npm run data:update`.

## Qué incluye

- Mapa con los cargadores, coloreados por disponibilidad (verde: hay cupo, ámbar: todo ocupado, gris: fuera de
  servicio, azul: tu reserva).
- Búsqueda y filtros por velocidad (lenta, rápida, ultra), tipo de conector, solo disponibles, precio máximo y
  favoritos.
- Orden por cercanía, precio o potencia, usando tu ubicación real: se pide al terminar la bienvenida (o con “Mi
  ubicación”), arranca sola si ya diste permiso y te sigue mientras te mueves. El navegador solo la entrega en
  páginas https (sirve en Vercel y en `localhost`, no al abrir la IP del computador desde el celular).
- Cómo llegar con Waze o Google Maps desde cada estación y desde la reserva.
- Reserva: el cargador se guarda durante el tiempo estimado de llegada más 5 minutos de margen. La tarifa de reserva
  se descuenta del total de la carga y no se reembolsa si cancelas o no llegas.
- Carga simulada y acelerada (1 segundo = 1 minuto): batería animada, potencia en vivo, kWh, costo, kilómetros de
  autonomía sumados y tiempo para llegar al 100 %.
- Recibo final con el método de pago elegido (Visa, Nequi o PSE).
- Favoritos e historial de cargas (“Tu actividad”), guardados en el dispositivo.
- Bienvenida de 3 pasos en la primera visita (se puede volver a ver con el botón “?”), modo oscuro y animaciones.
- Reportar problemas de un cargador (no funciona, conectores, precio, ubicación) y sugerir cargadores nuevos
  marcándolos en el mapa. Por ahora se guardan en el dispositivo y se invita a publicarlos en la fuente de los datos.
  Si defines `NEXT_PUBLIC_REPORT_WHATSAPP` (número con indicativo, ej. `573001234567`), aparece un botón para
  enviártelos por WhatsApp.
- Lista para compartir: ícono propio, imagen de vista previa al pegar el enlace en WhatsApp o redes, y se puede
  instalar en el celular como app (“Agregar a pantalla de inicio”), con un aviso que explica cómo hacerlo.
- Pensada para celular: el panel se arrastra con el dedo entre tres alturas, las hojas se cierran deslizando hacia
  abajo, la bienvenida se pasa deslizando, respeta el notch y la barra de inicio del iPhone, y el pin elegido queda
  centrado en la parte visible del mapa.

## Estructura

- `scripts/update-stations.mjs`: descarga y normaliza los cargadores reales.
- `src/data/`: datos generados por ciudad.
- `src/lib/types.ts`: modelo de datos (estación → conectores), inspirado en el protocolo OCPI.
- `src/lib/stations.ts`: convierte los datos en estaciones, con disponibilidad simulada y precios estimados.
- `src/lib/filters.ts`: lógica de filtros y orden.
- `src/lib/charging.ts`: simulación de la carga.
- `src/components/app-state.tsx`: estado de la app (reserva, carga, filtros).
- `src/lib/community.ts`: textos de reportes y sugerencias, y enlace a WhatsApp.
- `src/lib/theme.ts` y `src/components/use-theme.ts`: modo claro/oscuro.
- `src/components/use-bottom-sheet.ts`: panel inferior arrastrable en celular.
- `src/components/`: interfaz (mapa, lista, detalle, reserva, sesión activa, reportes).
- `src/app/icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`, `manifest.ts`: ícono, imagen para compartir y datos
  para instalar la app, generados en el build.
