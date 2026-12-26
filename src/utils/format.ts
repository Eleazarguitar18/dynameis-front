export function formatFecha(
  valor?: string | null,
  opciones?: Intl.DateTimeFormatOptions,
): string {
  if (!valor) return "—";
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(valor);
  const fecha = soloFecha
    ? new Date(`${valor}T12:00:00`)
    : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return new Intl.DateTimeFormat(
    "es-BO",
    opciones ??
      (soloFecha
        ? { day: "2-digit", month: "short", year: "numeric" }
        : {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
  ).format(fecha);
}

export function fechaLarga(valor?: string | null): string {
  if (!valor) return "—";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(fecha);
}

export function iniciales(nombre?: string | null): string {
  if (!nombre) return "?";
  const partes = nombre
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!partes.length) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

export function hoyISO(): string {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, "0");
  const d = String(ahora.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fechaNacimientoCorta(valor?: string | null): string {
  if (!valor) return "—";
  const m = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return valor;
  return `${m[3]}/${m[2]}/${m[1]}`;
}
