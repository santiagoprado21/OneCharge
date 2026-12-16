"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

export type SheetSnap = "peek" | "half" | "full";

const SNAPS: SheetSnap[] = ["peek", "half", "full"];

/** Alturas del panel en celular. En escritorio el panel es una columna fija y esto no aplica. */
const SNAP_HEIGHT: Record<SheetSnap, string> = {
  peek: "30dvh",
  half: "52dvh",
  full: "calc(100dvh - env(safe-area-inset-top) - 3.5rem)",
};

/** Aproximación en fracción de pantalla, para elegir la altura más cercana al soltar. */
export const SNAP_FRACTION: Record<SheetSnap, number> = { peek: 0.3, half: 0.52, full: 0.88 };

const DRAG_THRESHOLD_PX = 8;
const FLICK_PX_PER_MS = 0.45;

export const isDesktop = () => window.matchMedia("(min-width: 768px)").matches;

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  startHeight: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  active: boolean;
}

/**
 * Panel inferior que se arrastra con el dedo y se acomoda en tres alturas.
 * La altura vive en la variable CSS --sheet-h de `rootRef`, para que los botones del mapa la sigan, y durante el
 * arrastre se escribe directo en el DOM para no volver a pintar el mapa en cada movimiento. Mientras se arrastra,
 * `rootRef` lleva el atributo data-dragging para apagar las transiciones.
 */
export function useBottomSheet(rootRef: RefObject<HTMLElement | null>, panelRef: RefObject<HTMLElement | null>) {
  const [snap, setSnap] = useState<SheetSnap>("half");
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  useLayoutEffect(() => {
    rootRef.current?.style.setProperty("--sheet-h", SNAP_HEIGHT[snap]);
  }, [rootRef, snap]);

  function settle(next: SheetSnap) {
    const root = rootRef.current;
    if (root) {
      delete root.dataset.dragging;
      root.style.setProperty("--sheet-h", SNAP_HEIGHT[next]);
    }
    if (next !== snap) navigator.vibrate?.(8);
    setSnap(next);
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    suppressClick.current = false;
    if (isDesktop() || (e.pointerType === "mouse" && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const panel = panelRef.current;
    if (!panel) return;
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startHeight: panel.getBoundingClientRect().height,
      lastY: e.clientY,
      lastTime: e.timeStamp,
      velocity: 0,
      active: false,
    };
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dy = d.startY - e.clientY;
    if (!d.active) {
      const dx = e.clientX - d.startX;
      if (Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        drag.current = null;
        return;
      }
      d.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (rootRef.current) rootRef.current.dataset.dragging = "";
    }
    const max = window.innerHeight - 40;
    const height = Math.min(max, Math.max(120, d.startHeight + dy));
    rootRef.current?.style.setProperty("--sheet-h", `${height}px`);
    const dt = e.timeStamp - d.lastTime;
    if (dt > 0) d.velocity = (d.lastY - e.clientY) / dt;
    d.lastY = e.clientY;
    d.lastTime = e.timeStamp;
  }

  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d?.active || d.pointerId !== e.pointerId) return;
    suppressClick.current = true;

    const index = SNAPS.indexOf(snap);
    const paused = e.timeStamp - d.lastTime > 120;
    if (!paused && Math.abs(d.velocity) > FLICK_PX_PER_MS) {
      const step = d.velocity > 0 ? 1 : -1;
      settle(SNAPS[Math.min(SNAPS.length - 1, Math.max(0, index + step))]);
      return;
    }
    const height = panelRef.current?.getBoundingClientRect().height ?? 0;
    const fraction = height / window.innerHeight;
    const nearest = SNAPS.reduce((best, s) =>
      Math.abs(SNAP_FRACTION[s] - fraction) < Math.abs(SNAP_FRACTION[best] - fraction) ? s : best,
    );
    settle(nearest);
  }

  function onPointerCancel() {
    if (drag.current?.active) settle(snap);
    drag.current = null;
  }

  /** Evita que soltar después de arrastrar cuente como toque sobre un botón del encabezado. */
  function onClickCapture(e: { stopPropagation: () => void; preventDefault: () => void }) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.stopPropagation();
    e.preventDefault();
  }

  return {
    snap,
    setSnap,
    dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture },
  };
}
