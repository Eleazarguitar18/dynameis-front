import { useContext } from "react";
import { ThemeContext } from "./theme";
import type { ThemeContextValue } from "./theme";

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme debe usarse dentro de ThemeProvider.");
  }
  return ctx;
}
