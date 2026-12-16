"use client";

import { Share, SquarePlus, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const DISMISSED_STORAGE_KEY = "onecharge:install-dismissed:v1";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Chrome puede disparar el evento antes de que el componente se monte, así que se escucha desde que carga el módulo.
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((l) => l());
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getPrompt = () => deferredPrompt;

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/** Invita a instalar la app en el celular: botón nativo en Android y pasos a seguir en iPhone. */
export function InstallBanner() {
  const prompt = useSyncExternalStore(subscribe, getPrompt, () => null);
  const [dismissed, setDismissed] = useState(() => !!localStorage.getItem(DISMISSED_STORAGE_KEY));
  const [showSteps, setShowSteps] = useState(false);
  const ios = isIos();

  if (dismissed || isStandalone() || (!prompt && !ios)) return null;

  function dismiss() {
    localStorage.setItem(DISMISSED_STORAGE_KEY, "1");
    setDismissed(true);
  }

  async function install() {
    if (!prompt) {
      setShowSteps((s) => !s);
      return;
    }
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    deferredPrompt = null;
    listeners.forEach((l) => l());
    if (outcome === "accepted") dismiss();
  }

  return (
    <div className="mx-4 mt-3 animate-fade-in rounded-2xl border border-brand-100 bg-brand-50 p-3 md:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-900">Instala OneCharge en tu celular</p>
          <p className="text-xs text-gray-600">Ábrela desde tu pantalla de inicio, como cualquier app.</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-sm font-semibold text-on-brand hover:bg-brand-500"
        >
          {prompt ? "Instalar" : "Cómo"}
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="No mostrar más"
          className="shrink-0 rounded-full p-1 text-gray-400 hover:bg-brand-100 hover:text-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {showSteps && (
        <ol className="mt-3 space-y-1.5 border-t border-brand-100 pt-3 text-sm text-gray-700">
          <li className="flex items-center gap-2">
            1. Abre esta página en Safari y toca <Share className="h-4 w-4 text-brand-600" /> Compartir.
          </li>
          <li className="flex items-center gap-2">
            2. Elige <SquarePlus className="h-4 w-4 text-brand-600" /> “Agregar a inicio”.
          </li>
        </ol>
      )}
    </div>
  );
}
