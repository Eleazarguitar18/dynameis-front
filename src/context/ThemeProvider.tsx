import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ThemeContext,
  THEME_STORAGE_KEY,
  aplicarTema,
  temaInicial,
} from "./theme";
import type { Theme, ThemeContextValue } from "./theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(temaInicial);

  useEffect(() => {
    aplicarTema(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Sin acceso a localStorage: el tema sigue funcionando en la sesión.
    }
  }, [theme]);

  const setThemeValue = useCallback((nuevo: Theme) => {
    setTheme(nuevo);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((previo) => (previo === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: setThemeValue,
      toggleTheme,
    }),
    [theme, setThemeValue, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
