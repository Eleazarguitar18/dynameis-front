/**
 * Calcula los puntos que recibe un grupo según su lugar en una actividad.
 * El primer lugar recibe `puntosBase`; cada lugar siguiente reduce el
 * porcentaje indicado respecto al anterior. Ej.: base 100 y 50 % →
 * 1.º 100, 2.º 50, 3.º 25, 4.º 12.5.
 */
export function calcularPuntosPorLugar(
  puntosBase: number,
  porcentajeReduccion: number,
  lugar: number,
): number {
  const base = Number(puntosBase);
  if (!Number.isFinite(base) || base <= 0) return 0;
  const porcentaje = Math.min(
    99,
    Math.max(0, Number(porcentajeReduccion) || 0),
  );
  const factor = (100 - porcentaje) / 100;
  const puntos = base * Math.pow(factor, Math.max(0, lugar - 1));
  return Math.max(0.01, Math.round(puntos * 100) / 100);
}

export function formatearPuntosLugar(valor: number): string {
  return new Intl.NumberFormat("es-BO", {
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));
}
