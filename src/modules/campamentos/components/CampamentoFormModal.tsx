import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, Loader2, Save } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { hoyISO } from "../../../utils/format";
import { campamentosService } from "../services/campamentosService";
import type {
  Campamento,
  CampamentoPayload,
} from "../interfaces/campamento.interface";

interface CampamentoFormModalProps {
  open: boolean;
  campamento: Campamento | null;
  onClose: () => void;
  onSaved: (campamento: Campamento) => void;
}

export function CampamentoFormModal({
  open,
  campamento,
  onClose,
  onSaved,
}: CampamentoFormModalProps) {
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fechaInicio, setFechaInicio] = useState(hoyISO());
  const [fechaFin, setFechaFin] = useState("");
  const [lugar, setLugar] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNombre(campamento?.nombre ?? "");
    setDescripcion(campamento?.descripcion ?? "");
    setFechaInicio(campamento?.fecha_inicio ?? hoyISO());
    setFechaFin(campamento?.fecha_fin ?? "");
    setLugar(campamento?.lugar ?? "");
    setError(null);
  }, [open, campamento]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const nombreLimpio = nombre.trim();
    if (nombreLimpio.length < 2) {
      setError("El nombre del campamento debe tener al menos 2 caracteres.");
      return;
    }
    if (!fechaInicio) {
      setError("La fecha de inicio es obligatoria.");
      return;
    }
    if (fechaFin && fechaFin < fechaInicio) {
      setError("La fecha de fin no puede ser anterior a la fecha de inicio.");
      return;
    }
    setGuardando(true);
    try {
      const payload: CampamentoPayload = {
        nombre: nombreLimpio,
        descripcion: descripcion.trim(),
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || null,
        lugar: lugar.trim(),
      };
      const guardado = campamento
        ? await campamentosService.actualizarCampamento(campamento.id, payload)
        : await campamentosService.crearCampamento(payload);
      toast.success(
        campamento
          ? "Campamento actualizado correctamente."
          : "Campamento creado. Ya puedes asociar jóvenes, grupos y actividades.",
      );
      onSaved(guardado);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar el campamento."));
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
      title={campamento ? "Editar campamento" : "Nuevo campamento"}
      description={
        campamento
          ? "Actualiza los datos generales del campamento seleccionado."
          : "Inicia un campamento para organizar sus jóvenes, grupos, actividades y puntajes."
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
            form="campamento-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            {campamento ? "Guardar cambios" : "Iniciar campamento"}
          </button>
        </>
      }
    >
      <form id="campamento-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="field-label" htmlFor="camp-nombre">
            Nombre del campamento *
          </label>
          <input
            id="camp-nombre"
            className="field-input"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={150}
            minLength={2}
            placeholder="Ej. Campamento Juventud 2027"
            required
            autoComplete="off"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="camp-descripcion">
            Descripción
          </label>
          <textarea
            id="camp-descripcion"
            className="field-textarea"
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={1000}
            placeholder="Tres días de actividades, integración y servicio..."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="camp-inicio">
              Fecha de inicio *
            </label>
            <input
              id="camp-inicio"
              type="date"
              className="field-input"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="camp-fin">
              Fecha de fin (opcional)
            </label>
            <input
              id="camp-fin"
              type="date"
              className="field-input"
              value={fechaFin}
              min={fechaInicio || undefined}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="camp-lugar">
            Lugar
          </label>
          <input
            id="camp-lugar"
            className="field-input"
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            maxLength={180}
            placeholder="Ej. Casa de retiros San Pablo"
            autoComplete="off"
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-black/15 px-3 py-2.5 text-xs leading-relaxed text-muted">
          <CalendarDays size={15} className="mt-0.5 shrink-0 text-gold" />
          <span>
            Al guardar podrás asociar jóvenes, crear grupos y actividades propias
            de este campamento y registrar sus puntajes.
          </span>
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
