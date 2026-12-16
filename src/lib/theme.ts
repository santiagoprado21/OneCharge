export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "onecharge:theme";

/** Se ejecuta antes de pintar para aplicar el tema guardado (o el del sistema) sin destellos. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
