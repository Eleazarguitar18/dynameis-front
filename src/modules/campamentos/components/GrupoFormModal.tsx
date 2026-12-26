import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { campamentosService } from "../services/campamentosService";
import type { Grupo } from "../interfaces/campamento.interface";

interface GrupoFormModalProps {
  open: boolean;
  grupo: Grupo | null;
  idCampamento: number;
  nombreCampamento?: string;
  onClose: () => void;
  onSaved: () => void;
}

const COLORES_SUGERIDOS = [
  "#e9c67c",
  "#d65454",
  "#5aa9e6",
  "#5fbf7f",
  "#b07de0",
  "#e08c4a",
];

export function GrupoFormModal({
  open,
  grupo,
  idCampamento,
  nombreCampamento,
  onClose,
  onSaved,
}: GrupoFormModalProps) {
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState("#e9c67c");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNombre(grupo?.nombre ?? "");
    setColor(grupo?.color_hex ?? "#e9c67c");
    setError(null);
  }, [open, grupo]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!nombre.trim()) {
      setError("El nombre del grupo es obligatorio.");
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
      setError("Selecciona un color válido en formato hexadecimal.");
      return;
    }
    setGuardando(true);
    try {
      if (grupo) {
        await campamentosService.actualizarGrupo(grupo.id, {
          nombre: nombre.trim(),
          color_hex: color,
        });
        toast.success("Grupo actualizado correctamente.");
      } else {
        await campamentosService.crearGrupo({
          nombre: nombre.trim(),
          color_hex: color,
          id_campamento: idCampamento,
        });
        toast.success("Grupo creado correctamente.");
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar el grupo."));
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
      title={grupo ? "Editar grupo" : "Nuevo grupo"}
      description={
        nombreCampamento
          ? `El grupo se creará dentro de «${nombreCampamento}» y competirá con los demás grupos de ese campamento.`
          : "Los grupos compiten por puntaje durante las actividades y campamentos."
      }
      size="sm"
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
            form="grupo-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            {grupo ? "Guardar cambios" : "Crear grupo"}
          </button>
        </>
      }
    >
      <form id="grupo-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="field-label" htmlFor="grp-nombre">
            Nombre del grupo *
          </label>
          <input
            id="grp-nombre"
            className="field-input"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={120}
            placeholder="Ej. Leones del Norte"
            required
            autoComplete="off"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="grp-color">
            Color del grupo
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="grp-color"
              type="color"
              className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-input"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Color del grupo"
            />
            <span className="font-mono text-sm text-cream/70">{color}</span>
            <div className="ml-auto flex items-center gap-1.5">
              {COLORES_SUGERIDOS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full border transition ${
                    color.toLowerCase() === c.toLowerCase()
                      ? "border-cream ring-2 ring-gold/40"
                      : "border-white/20 hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Usar color ${c}`}
                />
              ))}
            </div>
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
