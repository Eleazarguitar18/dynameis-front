import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { campamentosService } from "../services/campamentosService";
import type { Actividad } from "../interfaces/campamento.interface";

interface ActividadFormModalProps {
  open: boolean;
  actividad: Actividad | null;
  idCampamento: number;
  nombreCampamento?: string;
  onClose: () => void;
  onSaved: () => void;
}

const CATEGORIAS: Array<{ valor: string; label: string }> = [
  { valor: "", label: "Sin categoría" },
  { valor: "deportes", label: "Deportes" },
  { valor: "juegos", label: "Juegos" },
  { valor: "cultural", label: "Cultural" },
  { valor: "espiritual", label: "Espiritual" },
  { valor: "servicio", label: "Servicio" },
  { valor: "sancion", label: "Sanción" },
];

export function ActividadFormModal({
  open,
  actividad,
  idCampamento,
  nombreCampamento,
  onClose,
  onSaved,
}: ActividadFormModalProps) {
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [puntosBase, setPuntosBase] = useState("100");
  const [categoria, setCategoria] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNombre(actividad?.nombre ?? "");
    setDescripcion(actividad?.descripcion ?? "");
    setPuntosBase(String(actividad?.puntos_base ?? 100));
    setCategoria(actividad?.categoria ?? "");
    setError(null);
  }, [open, actividad]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!nombre.trim()) {
      setError("El nombre de la actividad es obligatorio.");
      return;
    }
    const puntos = Number(puntosBase);
    if (!Number.isFinite(puntos)) {
      setError("Los puntos base deben ser un número válido.");
      return;
    }
    setGuardando(true);
    try {
      if (actividad) {
        await campamentosService.actualizarActividad(actividad.id, {
          nombre: nombre.trim(),
          descripcion: descripcion.trim() || undefined,
          puntos_base: puntos,
          categoria: categoria || undefined,
        });
        toast.success("Actividad actualizada correctamente.");
      } else {
        await campamentosService.crearActividad({
          nombre: nombre.trim(),
          descripcion: descripcion.trim() || undefined,
          puntos_base: puntos,
          categoria: categoria || undefined,
          id_campamento: idCampamento,
        });
        toast.success("Actividad creada correctamente.");
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar la actividad."));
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
      title={actividad ? "Editar actividad" : "Nueva actividad"}
      description={
        nombreCampamento
          ? `La actividad se asociará a «${nombreCampamento}» y otorgará o restará puntos a sus grupos.`
          : "Define las actividades que otorgan (o restan) puntos a los grupos."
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
            form="actividad-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            {actividad ? "Guardar cambios" : "Crear actividad"}
          </button>
        </>
      }
    >
      <form id="actividad-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="field-label" htmlFor="act-nombre">
            Nombre de la actividad *
          </label>
          <input
            id="act-nombre"
            className="field-input"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={150}
            placeholder="Ej. Rally nocturno"
            required
            autoComplete="off"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="act-desc">
            Descripción
          </label>
          <textarea
            id="act-desc"
            className="field-textarea"
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={500}
            placeholder="Detalles opcionales de la actividad"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="act-puntos">
              Puntos base
            </label>
            <input
              id="act-puntos"
              type="number"
              step="any"
              className="field-input"
              value={puntosBase}
              onChange={(e) => setPuntosBase(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="act-categoria">
              Categoría
            </label>
            <select
              id="act-categoria"
              className="field-select"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            >
              {CATEGORIAS.map((c) => (
                <option key={c.valor} value={c.valor}>
                  {c.label}
                </option>
              ))}
              {categoria &&
              !CATEGORIAS.some((c) => c.valor === categoria) ? (
                <option value={categoria}>{categoria}</option>
              ) : null}
            </select>
          </div>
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
    </Modal>
  );
}
