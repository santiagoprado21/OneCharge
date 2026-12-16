"use client";

import { Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useState } from "react";
import {
  CONNECTOR_TYPES,
  PRICE_LIMIT,
  SPEED_TIERS,
  countActiveFilters,
  type SortKey,
} from "@/lib/filters";
import { formatCop } from "@/lib/format";
import { useAppDispatch, useAppState } from "./app-state";
import { Chip } from "./ui";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: "distancia", label: "Más cerca" },
  { id: "precio", label: "Más barato" },
  { id: "potencia", label: "Más rápido" },
];

export function FilterPanel({ onFocusSearch }: { onFocusSearch?: () => void }) {
  const { filters } = useAppState();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const activeCount = countActiveFilters(filters);
  const set = (partial: Partial<typeof filters>) => dispatch({ type: "setFilters", filters: partial });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={filters.query}
            onFocus={onFocusSearch}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Buscar estación, barrio u operador"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-surface"
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`relative flex items-center gap-1.5 rounded-xl border px-3 text-sm font-medium ${
            open || activeCount ? "border-brand-600 text-brand-700" : "border-gray-200 text-gray-700"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filtros
          {activeCount > 0 && (
            <span className="ml-0.5 rounded-full bg-brand-600 px-1.5 text-xs text-on-brand">{activeCount}</span>
          )}
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        <Chip active={filters.favoritesOnly} onClick={() => set({ favoritesOnly: !filters.favoritesOnly })}>
          <span className="flex items-center gap-1">
            <Star className={`h-3.5 w-3.5 ${filters.favoritesOnly ? "fill-current" : ""}`} /> Favoritos
          </span>
        </Chip>
        <Chip active={filters.onlyAvailable} onClick={() => set({ onlyAvailable: !filters.onlyAvailable })}>
          Disponibles ahora
        </Chip>
        {SPEED_TIERS.map((tier) => (
          <Chip
            key={tier.id}
            title={tier.hint}
            active={filters.speeds.includes(tier.id)}
            onClick={() => set({ speeds: toggle(filters.speeds, tier.id) })}
          >
            {tier.label}
          </Chip>
        ))}
      </div>

      {open && (
        <div className="space-y-4 rounded-xl border border-gray-200 p-3">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Velocidad</p>
            <div className="grid grid-cols-3 gap-2">
              {SPEED_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => set({ speeds: toggle(filters.speeds, tier.id) })}
                  className={`rounded-lg border p-2 text-left ${
                    filters.speeds.includes(tier.id) ? "border-brand-600 bg-brand-50" : "border-gray-200"
                  }`}
                >
                  <span className="block text-sm font-medium">{tier.label}</span>
                  <span className="block text-xs text-gray-500">{tier.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Conector</p>
            <div className="flex flex-wrap gap-2">
              {CONNECTOR_TYPES.map((type) => (
                <Chip
                  key={type}
                  active={filters.connectorTypes.includes(type)}
                  onClick={() => set({ connectorTypes: toggle(filters.connectorTypes, type) })}
                >
                  {type}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Precio máximo</p>
              <p className="text-sm font-medium">
                {filters.maxPrice >= PRICE_LIMIT ? "Sin límite" : `${formatCop(filters.maxPrice)} / kWh`}
              </p>
            </div>
            <input
              type="range"
              min={1000}
              max={PRICE_LIMIT}
              step={50}
              value={filters.maxPrice}
              onChange={(e) => set({ maxPrice: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => dispatch({ type: "resetFilters" })}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"
            >
              <X className="h-4 w-4" /> Limpiar filtros
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-surface"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-sm">
        <span className="text-gray-500">Ordenar:</span>
        {SORT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => set({ sort: opt.id })}
            className={`rounded-md px-2 py-0.5 ${
              filters.sort === opt.id ? "bg-gray-900 text-surface" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
