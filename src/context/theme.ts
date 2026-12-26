import { createContext } from "react";

export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "dynameis.tema";

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function temaInicial(): Theme {
  if (typeof document !== "undefined") {
    const actual = document.documentElement.dataset.theme;
    if (actual === "light" || actual === "dark") return actual;
  }
  try {
    const guardado = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (guardado === "light" || guardado === "dark") return guardado;
  } catch {
    // Sin acceso a localStorage: se usa el tema oscuro por defecto.
  }
  return "dark";
}

export function aplicarTema(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "light" ? "#f6efe3" : "#120607");
  }
}
