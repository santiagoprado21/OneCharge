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
- Búsqueda y filtros por velocidad (lenta, rápida, ultra), tipo de conector, solo disponibles y precio máximo.
- Orden por cercanía, precio o potencia.
- Reserva: el cargador se guarda durante el tiempo estimado de llegada más 5 minutos de margen. La tarifa de reserva
  se descuenta del total de la carga y no se reembolsa si cancelas o no llegas.
- Carga simulada y acelerada (1 segundo = 1 minuto) con % de batería, kWh, tiempo y costo en tiempo real.
- Recibo final con el método de pago elegido (Visa, Nequi o PSE).

## Estructura

- `scripts/update-stations.mjs`: descarga y normaliza los cargadores reales.
- `src/data/`: datos generados por ciudad.
- `src/lib/types.ts`: modelo de datos (estación → conectores), inspirado en el protocolo OCPI.
- `src/lib/stations.ts`: convierte los datos en estaciones, con disponibilidad simulada y precios estimados.
- `src/lib/filters.ts`: lógica de filtros y orden.
- `src/lib/charging.ts`: simulación de la carga.
- `src/components/app-state.tsx`: estado de la app (reserva, carga, filtros).
- `src/components/`: interfaz (mapa, lista, detalle, reserva, sesión activa).
