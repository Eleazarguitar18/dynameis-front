import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { campamentosService } from "../services/campamentosService";
import type {
  Actividad,
  Grupo,
  PuntuacionPayload,
} from "../interfaces/campamento.interface";

interface PuntuacionFormModalProps {
  open: boolean;
  grupos: Grupo[];
  actividades: Actividad[];
  grupoPreseleccionado?: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export function PuntuacionFormModal({
  open,
  grupos,
  actividades,
  grupoPreseleccionado,
  onClose,
  onSaved,
}: PuntuacionFormModalProps) {
  const toast = useToast();
  const [idGrupo, setIdGrupo] = useState(0);
  const [idActividad, setIdActividad] = useState(0);
  const [monto, setMonto] = useState("100");
  const [motivo, setMotivo] = useState("");
  const [evidencia, setEvidencia] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const inicial =
      grupoPreseleccionado &&
      grupos.some((g) => g.id === grupoPreseleccionado)
        ? grupoPreseleccionado
        : (grupos[0]?.id ?? 0);
    setIdGrupo(inicial);
    setIdActividad(0);
    setMonto("100");
    setMotivo("");
    setEvidencia("");
    setError(null);
  }, [open, grupos, grupoPreseleccionado]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!idGrupo) {
      setError("Selecciona un grupo.");
      return;
    }
    const valor = Number(monto);
    if (!Number.isFinite(valor) || valor === 0) {
      setError("Ingresa un monto distinto de cero (puede ser negativo).");
      return;
    }
    if (!motivo.trim()) {
      setError("El motivo del puntaje es obligatorio.");
      return;
    }
    setGuardando(true);
    try {
      const payload: PuntuacionPayload = {
        monto: valor,
        motivo: motivo.trim(),
        id_grupo: idGrupo,
      };
      if (idActividad) payload.id_actividad = idActividad;
      if (evidencia.trim()) payload.url_evidencia = evidencia.trim();
      await campamentosService.crearPuntuacion(payload);
      toast.success(
        valor > 0
          ? `Se sumaron ${valor} puntos al grupo.`
          : `Se restaron ${Math.abs(valor)} puntos al grupo.`,
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo registrar la puntuación."),
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!guardando) onClose();
      }}
      title="Registrar puntuación"
      description="Suma o resta puntos a un grupo. El total se actualiza automáticamente."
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
            form="puntuacion-form"
            className="btn btn-gold"
            disabled={guardando || grupos.length === 0}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            Registrar puntaje
          </button>
        </>
      }
    >
      {grupos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-5 text-sm text-muted">
          Primero crea al menos un grupo para poder registrar puntuaciones.
        </p>
      ) : (
        <form id="puntuacion-form" onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="punt-grupo">
                Grupo *
              </label>
              <select
                id="punt-grupo"
                className="field-select"
                value={idGrupo}
                onChange={(e) => setIdGrupo(Number(e.target.value))}
                required
              >
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="punt-monto">
                Puntos * (negativo para restar)
              </label>
              <input
                id="punt-monto"
                type="number"
                step="any"
                className="field-input"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="punt-actividad">
              Actividad (opcional)
            </label>
            <select
              id="punt-actividad"
              className="field-select"
              value={idActividad}
              onChange={(e) => setIdActividad(Number(e.target.value))}
            >
              <option value={0}>Sin actividad asociada</option>
              {actividades.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre} · 1.º {a.puntos_base} pts
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[0.68rem] leading-relaxed text-muted">
              Para repartir puntos por lugares entre todos los grupos, usa
              «Resultado de actividad».
            </p>
          </div>

          <div>
            <label className="field-label" htmlFor="punt-motivo">
              Motivo *
            </label>
            <input
              id="punt-motivo"
              className="field-input"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={500}
              placeholder="Ej. Ganadores del rally nocturno"
              required
              autoComplete="off"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="punt-evidencia">
              URL de evidencia (opcional)
            </label>
            <input
              id="punt-evidencia"
              type="url"
              className="field-input"
              value={evidencia}
              onChange={(e) => setEvidencia(e.target.value)}
              maxLength={500}
              placeholder="https://..."
              autoComplete="off"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Montos rápidos:</span>
            {[50, 100, 150, 200, -50, -100].map((v) => (
              <button
                key={v}
                type="button"
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  Number(monto) === v
                    ? "border-gold/60 bg-gold/15 text-gold-light"
                    : "border-line bg-black/15 text-cream/65 hover:border-line-strong hover:text-cream"
                }`}
                onClick={() => setMonto(String(v))}
              >
                {v > 0 ? `+${v}` : v}
              </button>
            ))}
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
