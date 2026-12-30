import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Info, Loader2, Save, Trophy } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { campamentosService } from "../services/campamentosService";
import type {
  Actividad,
  Grupo,
  Puntuacion,
} from "../interfaces/campamento.interface";
import {
  calcularPuntosPorLugar,
  formatearPuntosLugar,
} from "../../../utils/puntuacion";

interface ResultadoActividadModalProps {
  open: boolean;
  grupos: Grupo[];
  actividades: Actividad[];
  nombreCampamento?: string;
  actividadPreseleccionada?: number | null;
  puntuaciones?: Puntuacion[];
  onClose: () => void;
  onSaved: () => void;
}

export function ResultadoActividadModal({
  open,
  grupos,
  actividades,
  nombreCampamento,
  actividadPreseleccionada,
  puntuaciones = [],
  onClose,
  onSaved,
}: ResultadoActividadModalProps) {
  const toast = useToast();
  const [idActividad, setIdActividad] = useState(0);
  const [orden, setOrden] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const inicial =
      actividadPreseleccionada &&
      actividades.some((a) => a.id === actividadPreseleccionada)
        ? actividadPreseleccionada
        : (actividades[0]?.id ?? 0);
    setIdActividad(inicial);
    setGuardando(false);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, actividadPreseleccionada]);

  useEffect(() => {
    if (!open) return;
    if (idActividad === 0 || grupos.length === 0) {
      setOrden(grupos.map((g) => g.id));
      return;
    }
    const totales = new Map<number, number>();
    for (const puntuacion of puntuaciones) {
      if (
        puntuacion.estado === false ||
        puntuacion.id_actividad !== idActividad
      ) {
        continue;
      }
      totales.set(
        puntuacion.id_grupo,
        (totales.get(puntuacion.id_grupo) ?? 0) + Number(puntuacion.monto || 0),
      );
    }
    const hayPuntajes = grupos.some((g) => totales.has(g.id));
    const ordenados = [...grupos].sort((a, b) => {
      if (hayPuntajes) {
        const va = totales.get(a.id);
        const vb = totales.get(b.id);
        const na = va === undefined ? Number.NEGATIVE_INFINITY : va;
        const nb = vb === undefined ? Number.NEGATIVE_INFINITY : vb;
        if (na !== nb) return nb - na;
      }
      return a.nombre.localeCompare(b.nombre);
    });
    setOrden(ordenados.map((g) => g.id));
  }, [open, idActividad, grupos, puntuaciones]);

  const grupoPorId = useMemo(
    () => new Map(grupos.map((g) => [g.id, g])),
    [grupos],
  );

  const actividad = useMemo(
    () => actividades.find((a) => a.id === idActividad) ?? null,
    [actividades, idActividad],
  );

  const existentes = useMemo(
    () =>
      puntuaciones.filter(
        (p) =>
          p.estado !== false &&
          p.id_actividad === idActividad &&
          p.id_actividad !== null,
      ).length,
    [puntuaciones, idActividad],
  );

  const moverGrupo = (idGrupo: number, nuevoLugar: number) => {
    setOrden((prev) => {
      const desde = prev.indexOf(idGrupo);
      const hacia = nuevoLugar - 1;
      if (desde < 0 || hacia < 0 || hacia >= prev.length || desde === hacia) {
        return prev;
      }
      const copia = [...prev];
      const [movido] = copia.splice(desde, 1);
      copia.splice(hacia, 0, movido);
      return copia;
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!actividad) {
      setError("Selecciona una actividad.");
      return;
    }
    if (grupos.length === 0) {
      setError("El campamento no tiene grupos activos.");
      return;
    }
    if (orden.length !== grupos.length) {
      setError("Actualiza la lista de grupos e inténtalo nuevamente.");
      return;
    }
    setGuardando(true);
    try {
      const respuesta = await campamentosService.registrarResultadoActividad(
        actividad.id,
        {
          resultados: orden.map((id_grupo, indice) => ({
            id_grupo,
            posicion: indice + 1,
          })),
        },
      );
      toast.success(
        respuesta.message || "Resultado de la actividad registrado.",
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "No se pudo registrar el resultado de la actividad.",
        ),
      );
    } finally {
      setGuardando(false);
    }
  };

  const porcentaje = Number(actividad?.porcentaje_reduccion ?? 50);
  const preview = actividad
    ? Array.from({ length: Math.min(4, Math.max(grupos.length, 1)) }, (_, i) => ({
        lugar: i + 1,
        puntos: calcularPuntosPorLugar(
          Number(actividad.puntos_base || 0),
          porcentaje,
          i + 1,
        ),
      }))
    : [];

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!guardando) onClose();
      }}
      title="Resultado de actividad"
      description={
        nombreCampamento
          ? `Define el lugar de cada grupo en la actividad de «${nombreCampamento}». Todos los grupos suman puntos según su posición.`
          : "Define el lugar de cada grupo. El 1.er lugar recibe los puntos base y los siguientes van bajando automáticamente."
      }
      size="md"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="resultado-actividad-form"
            className="btn btn-gold"
            disabled={
              guardando ||
              actividades.length === 0 ||
              grupos.length === 0 ||
              !actividad
            }
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            Registrar resultado
          </button>
        </>
      }
    >
      {actividades.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-muted">
          Primero crea al menos una actividad para poder registrar su
          resultado.
        </p>
      ) : grupos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-muted">
          Primero crea al menos un grupo para repartir los puntos de la
          actividad.
        </p>
      ) : (
        <form id="resultado-actividad-form" onSubmit={submit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="resultado-actividad">
              Actividad *
            </label>
            <select
              id="resultado-actividad"
              className="field-select"
              value={idActividad}
              onChange={(e) => setIdActividad(Number(e.target.value))}
              disabled={guardando}
              required
            >
              {actividades.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} · 1.º {formatearPuntosLugar(a.puntos_base)} pts
                </option>
              ))}
            </select>
          </div>

          {actividad ? (
            <div className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-gold-light">
                  <Trophy size={13} /> Reparto automático por lugar
                </p>
                <p className="text-[0.68rem] text-cream/55">
                  Baja {porcentaje} % por puesto
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preview.map((item) => (
                  <span
                    key={item.lugar}
                    className="inline-flex items-center gap-1 rounded-full border border-line/70 bg-black/20 px-2.5 py-1 text-[0.7rem] text-cream/80"
                  >
                    <span className="font-semibold text-gold-light">
                      {item.lugar}.º
                    </span>
                    {formatearPuntosLugar(item.puntos)} pts
                  </span>
                ))}
                {grupos.length > 4 ? (
                  <span className="self-center text-[0.68rem] text-cream/45">
                    … y siguen bajando
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {existentes > 0 ? (
            <p className="flex items-start gap-2 rounded-lg border border-gold/30 bg-gold/[0.07] px-3 py-2.5 text-xs leading-relaxed text-cream/75">
              <Info size={14} className="mt-0.5 shrink-0 text-gold" />
              <span>
                Esta actividad ya tiene {existentes} puntaje
                {existentes === 1 ? "" : "s"} registrado
                {existentes === 1 ? "" : "s"}. Al guardar se reemplazarán por
                el nuevo reparto por lugares y se recalcularán los totales de
                los grupos.
              </span>
            </p>
          ) : null}

          <div>
            <div className="mb-2 flex flex-wrap items-end justify-between gap-1">
              <p className="field-label !mb-0">Lugares de los grupos</p>
              <p className="text-[0.68rem] text-muted">
                Cambia el lugar de un grupo y los demás se reacomodan.
              </p>
            </div>
            <ul className="space-y-2">
              {orden.map((idGrupo, indice) => {
                const grupo = grupoPorId.get(idGrupo);
                if (!grupo) return null;
                const lugar = indice + 1;
                const color = grupo.color_hex || "#e9c67c";
                const puntos = actividad
                  ? calcularPuntosPorLugar(
                      Number(actividad.puntos_base || 0),
                      porcentaje,
                      lugar,
                    )
                  : 0;
                const claseLugar =
                  lugar === 1
                    ? "border-gold/50 bg-gold/15 text-gold"
                    : lugar === 2
                      ? "border-cream/30 bg-black/20 text-cream/85"
                      : lugar === 3
                        ? "border-gold/30 bg-gold/[0.07] text-gold-light"
                        : "border-line bg-black/20 text-cream/60";
                return (
                  <li
                    key={idGrupo}
                    className="rounded-xl border border-line/60 bg-black/15 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-display text-sm font-semibold ${claseLugar}`}
                      >
                        {lugar}
                      </span>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: color }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-cream">
                            {grupo.nombre}
                          </p>
                          <p className="text-[0.68rem] text-cream/45">
                            {formatearPuntosLugar(
                              Number(grupo.puntos_total || 0),
                            )}{" "}
                            pts actuales
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 font-display text-sm font-semibold text-gold-light">
                        +{formatearPuntosLugar(puntos)} pts
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-line/50 pt-2.5">
                      <label
                        className="text-[0.68rem] text-cream/55"
                        htmlFor={`lugar-grupo-${grupo.id}`}
                      >
                        Posición final
                      </label>
                      <select
                        id={`lugar-grupo-${grupo.id}`}
                        className="field-select !w-auto min-w-[8.75rem] !py-1.5 !text-xs"
                        value={lugar}
                        onChange={(e) =>
                          moverGrupo(idGrupo, Number(e.target.value))
                        }
                        disabled={guardando}
                      >
                        {orden.map((_, idx) => (
                          <option key={idx} value={idx + 1}>
                            {idx + 1}.º lugar
                            {idx === 0 ? " (campeón)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
