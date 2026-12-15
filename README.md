# OneCharge

Prototipo de una app que centraliza la carga pública de vehículos eléctricos: todos los cargadores de todos los
operadores en un solo mapa, con filtros, reserva con margen de 5 minutos y pago en la misma app.

> Todos los datos son de demostración: ubicaciones reales de Bogotá, pero operadores, precios y disponibilidad
> ficticios. Los pagos son simulados.

## Cómo correrlo

Requiere Node 20 o superior (`nvm use` toma la versión de `.nvmrc`).

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Qué incluye

- Mapa con todos los cargadores, coloreados por disponibilidad (verde: hay cupo, ámbar: todo ocupado, gris: fuera
  de servicio, azul: tu reserva).
- Búsqueda y filtros por velocidad (lenta, rápida, ultra), tipo de conector, solo disponibles y precio máximo.
- Orden por cercanía, precio o potencia.
- Disponibilidad "en vivo" simulada (cambia cada 10 segundos).
- Reserva: el cargador se guarda durante el tiempo estimado de llegada más 5 minutos de margen. La tarifa de reserva
  se descuenta del total de la carga y no se reembolsa si cancelas o no llegas.
- Carga simulada y acelerada (1 segundo = 1 minuto) con % de batería, kWh, tiempo y costo en tiempo real.
- Recibo final con el método de pago elegido (Visa, Nequi o PSE).

## Estructura

- `src/lib/types.ts`: modelo de datos (estación → conectores), inspirado en el protocolo OCPI que usan los
  operadores reales.
- `src/lib/stations.ts`: datos de demostración.
- `src/lib/filters.ts`: lógica de filtros y orden.
- `src/lib/charging.ts`: simulación de la carga.
- `src/components/app-state.tsx`: estado de la app (reserva, carga, filtros) y persistencia en `localStorage`.
- `src/components/`: interfaz (mapa, lista, detalle, reserva, sesión activa).

## Próximos pasos

- Reemplazar los datos de demostración por datos reales (Open Charge Map y, luego, conexiones OCPI con operadores).
- Backend con usuarios, reservas y pagos reales (pasarela como Wompi o Mercado Pago).
- Empaquetar como app móvil.
