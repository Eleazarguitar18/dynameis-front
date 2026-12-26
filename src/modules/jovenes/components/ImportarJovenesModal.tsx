import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardPaste,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { jovenesService } from "../services/jovenesService";
import type { PreviewImportado } from "../interfaces/joven.interface";

interface ImportarJovenesModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

type Paso = "pegar" | "revisar";

const EJEMPLO = `Nombre completo: María Fernanda Quispe Mamani
Fecha de nacimiento: 15/04/2007
CI: 12345678
N° Celular: 71234567
Género: F
Nombre del padre: Juan Quispe
N° Celular: 70000001
Dirección: Zona Villa Adela, calle 3 #120`;

function editar(
  item: PreviewImportado,
  campo: keyof PreviewImportado,
  valor: string | boolean,
): PreviewImportado {
  return { ...item, [campo]: valor };
}

export function ImportarJovenesModal({
  open,
  onClose,
  onImported,
}: ImportarJovenesModalProps) {
  const toast = useToast();
  const [paso, setPaso] = useState<Paso>("pegar");
  const [texto, setTexto] = useState("");
  const [registros, setRegistros] = useState<PreviewImportado[]>([]);
  const [analizando, setAnalizando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPaso("pegar");
    setTexto("");
    setRegistros([]);
    setError(null);
  }, [open]);

  const seleccionados = useMemo(
    () => registros.filter((r) => r.incluir).length,
    [registros],
  );

  const analizar = async () => {
    setError(null);
    if (!texto.trim()) {
      setError("Pega el texto con los registros de jóvenes antes de analizar.");
      return;
    }
    setAnalizando(true);
    try {
      const data = await jovenesService.previewImportar(texto);
      if (!data.length) {
        setError(
          "No se reconocieron registros en el texto. Verifica el formato e intenta nuevamente.",
        );
        return;
      }
      setRegistros(data);
      setPaso("revisar");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo analizar el texto pegado."),
      );
    } finally {
      setAnalizando(false);
    }
  };

  const confirmar = async () => {
    setError(null);
    const elegidos = registros.filter((r) => r.incluir);
    if (!elegidos.length) {
      setError("Selecciona al menos un registro para importar.");
      return;
    }
    if (elegidos.some((r) => !r.nombres?.trim() || !r.p_apellido?.trim())) {
      setError(
        "Todos los registros seleccionados deben tener nombres y apellido paterno.",
      );
      return;
    }
    setImportando(true);
    try {
      const res = await jovenesService.confirmarImportar(elegidos);
      toast.success(res.message || "Jóvenes importados correctamente.");
      onImported();
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo confirmar la importación."),
      );
    } finally {
      setImportando(false);
    }
  };

  const cerrar = () => {
    if (analizando || importando) return;
    onClose();
  };

  const setCampo = (
    index: number,
    campo: keyof PreviewImportado,
    valor: string | boolean,
  ) =>
    setRegistros((prev) =>
      prev.map((r, i) => (i === index ? editar(r, campo, valor) : r)),
    );

  const quitar = (index: number) =>
    setRegistros((prev) => prev.filter((_, i) => i !== index));

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title="Importar jóvenes desde texto"
      description={
        paso === "pegar"
          ? "Pega el texto crudo (por ejemplo, el resultado de un formulario). Dynameis detectará los datos automáticamente."
          : "Revisa, corrige y selecciona los registros antes de confirmar. La importación se guarda en una sola transacción."
      }
      size="xl"
      footer={
        paso === "pegar" ? (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={cerrar}
              disabled={analizando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => void analizar()}
              disabled={analizando || !texto.trim()}
            >
              {analizando ? (
                <Loader2 size={16} className="animate-spin-slow" />
              ) : (
                <Sparkles size={16} />
              )}
              Analizar texto
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setPaso("pegar");
                setError(null);
              }}
              disabled={importando}
            >
              Volver al texto
            </button>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => void confirmar()}
              disabled={importando || seleccionados === 0}
            >
              {importando ? (
                <Loader2 size={16} className="animate-spin-slow" />
              ) : (
                <Upload size={16} />
              )}
              Importar {seleccionados}{" "}
              {seleccionados === 1 ? "registro" : "registros"}
            </button>
          </>
        )
      }
    >
      {paso === "pegar" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-line/70 bg-black/15 p-3.5 text-sm leading-relaxed text-muted">
            <p className="flex items-center gap-2 font-medium text-cream/90">
              <ClipboardPaste size={15} className="text-gold" /> Consejo
            </p>
            <p className="mt-1.5">
              Puedes pegar uno o varios registros. Reconoce etiquetas como
              «Nombre completo», «Fecha de nacimiento», «CI», «N° Celular»,
              «Dirección», contactos de padre/madre y datos espirituales.
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="import-texto">
              Texto de jóvenes
            </label>
            <textarea
              id="import-texto"
              className="field-textarea font-mono text-[0.8rem]"
              rows={12}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={EJEMPLO}
              spellCheck={false}
            />
          </div>
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-gold">
                <FileText size={12} /> {registros.length} detectados
              </span>
              <span className="badge badge-green">
                <Check size={12} /> {seleccionados} seleccionados
              </span>
              {registros.length - seleccionados > 0 ? (
                <span className="badge badge-muted">
                  {registros.length - seleccionados} excluidos
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setRegistros((prev) => prev.map((r) => ({ ...r, incluir: true })))
                }
              >
                Seleccionar todos
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setRegistros((prev) =>
                    prev.map((r) => ({ ...r, incluir: false })),
                  )
                }
              >
                Ninguno
              </button>
            </div>
          </div>

          <ul className="space-y-3">
            {registros.map((r, index) => (
              <li
                key={`${r.fila}-${index}`}
                className={`rounded-xl border p-4 transition ${
                  r.incluir
                    ? "border-line-strong bg-black/20"
                    : "border-line/50 bg-black/5 opacity-70"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-cream">
                    <input
                      type="checkbox"
                      checked={r.incluir}
                      onChange={(e) =>
                        setCampo(index, "incluir", e.target.checked)
                      }
                      className="h-4 w-4 accent-gold"
                    />
                    <span className="font-display tracking-wide">
                      Registro #{r.fila}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    {r.advertencias.length ? (
                      <span className="badge badge-amber">
                        <AlertTriangle size={12} />{" "}
                        {r.advertencias.length}{" "}
                        {r.advertencias.length === 1
                          ? "advertencia"
                          : "advertencias"}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon text-red-300"
                      onClick={() => quitar(index)}
                      aria-label={`Quitar registro ${r.fila}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {r.advertencias.length ? (
                  <ul className="mt-2 space-y-1 rounded-lg border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-100/90">
                    {r.advertencias.map((a, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                        {a}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-nombres-${index}`}
                    >
                      Nombres *
                    </label>
                    <input
                      id={`imp-nombres-${index}`}
                      className="field-input"
                      value={r.nombres ?? ""}
                      onChange={(e) =>
                        setCampo(index, "nombres", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-pap-${index}`}
                    >
                      Apellido paterno *
                    </label>
                    <input
                      id={`imp-pap-${index}`}
                      className="field-input"
                      value={r.p_apellido ?? ""}
                      onChange={(e) =>
                        setCampo(index, "p_apellido", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-sap-${index}`}
                    >
                      Apellido materno
                    </label>
                    <input
                      id={`imp-sap-${index}`}
                      className="field-input"
                      value={r.s_apellido ?? ""}
                      onChange={(e) =>
                        setCampo(index, "s_apellido", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-alias-${index}`}
                    >
                      Alias
                    </label>
                    <input
                      id={`imp-alias-${index}`}
                      className="field-input"
                      value={r.alias ?? ""}
                      onChange={(e) =>
                        setCampo(index, "alias", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-fnac-${index}`}
                    >
                      Fecha nacimiento
                    </label>
                    <input
                      id={`imp-fnac-${index}`}
                      type="date"
                      className="field-input"
                      value={r.fecha_nacimiento?.slice(0, 10) ?? ""}
                      onChange={(e) =>
                        setCampo(index, "fecha_nacimiento", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor={`imp-ci-${index}`}>
                      CI
                    </label>
                    <input
                      id={`imp-ci-${index}`}
                      className="field-input"
                      value={r.ci ?? ""}
                      onChange={(e) => setCampo(index, "ci", e.target.value)}
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-cel-${index}`}
                    >
                      Celular
                    </label>
                    <input
                      id={`imp-cel-${index}`}
                      className="field-input"
                      value={r.celular ?? ""}
                      onChange={(e) =>
                        setCampo(index, "celular", e.target.value)
                      }
                    />
                  </div>
                  <div>
                    <label
                      className="field-label"
                      htmlFor={`imp-gen-${index}`}
                    >
                      Género
                    </label>
                    <select
                      id={`imp-gen-${index}`}
                      className="field-select"
                      value={r.genero ?? ""}
                      onChange={(e) =>
                        setCampo(index, "genero", e.target.value)
                      }
                    >
                      <option value="">Sin especificar</option>
                      <option value="M">Masculino</option>
                      <option value="F">Femenino</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-cream/80">
                    <input
                      type="checkbox"
                      checked={r.recibe_comunicados}
                      onChange={(e) =>
                        setCampo(index, "recibe_comunicados", e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-gold"
                    />
                    Recibe comunicados
                  </label>
                  <p className="max-w-full truncate text-[0.68rem] text-cream/35 sm:max-w-md">
                    Original: {r.texto_original}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}

          {seleccionados === 0 ? (
            <div className="rounded-xl border border-line bg-black/15 px-4 py-5 text-center text-sm text-muted">
              <UserPlus size={20} className="mx-auto mb-2 text-gold/70" />
              No hay registros seleccionados. Marca al menos uno para importar.
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
