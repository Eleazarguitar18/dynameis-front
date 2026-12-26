import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/useTheme";

interface ThemeToggleProps {
  withLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ withLabel = false, className = "" }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const esClaro = theme === "light";
  const etiqueta = esClaro ? "Cambiar a modo oscuro" : "Cambiar a modo claro";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={
        withLabel
          ? `btn btn-ghost btn-sm ${className}`
          : `btn btn-ghost btn-icon ${className}`
      }
      aria-label={etiqueta}
      title={etiqueta}
    >
      {esClaro ? <Moon size={withLabel ? 14 : 16} /> : <Sun size={withLabel ? 14 : 16} />}
      {withLabel ? (esClaro ? "Modo oscuro" : "Modo claro") : null}
    </button>
  );
}
