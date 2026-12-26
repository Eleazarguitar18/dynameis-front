import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Plus, Save, Trash2, UserRound } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { getApiErrorMessage } from "../../../api/http";
import { useToast } from "../../../components/ui/Toast";
import { jovenesService } from "../services/jovenesService";
import type {
  Joven,
  JovenPayload,
  TipoContacto,
} from "../interfaces/joven.interface";

interface JovenFormModalProps {
  open: boolean;
  joven: Joven | null;
  onClose: () => void;
  onSaved: (joven: Joven) => void;
}

interface ContactoForm {
  tipo: TipoContacto;
  nombre: string;
  telefono: string;
  parentesco: string;
}

interface FormState {
  nombres: string;
  p_apellido: string;
  s_apellido: string;
  fecha_nacimiento: string;
  ci: string;
  celular: string;
  genero: string;
  alias: string;
  recibe_comunicados: boolean;
  zona: string;
  calle: string;
  numero: string;
  referencia: string;
  contactos: ContactoForm[];
  fecha_conversion: string;
  fecha_bautizo: string;
  recibio_discipulado: "si" | "no" | "";
  quien_discipulado: string;
  como_llego_iglesia: string;
}

const VACIO: FormState = {
  nombres: "",
  p_apellido: "",
  s_apellido: "",
  fecha_nacimiento: "",
  ci: "",
  celular: "",
  genero: "",
  alias: "",
  recibe_comunicados: true,
  zona: "",
  calle: "",
  numero: "",
  referencia: "",
  contactos: [],
  fecha_conversion: "",
  fecha_bautizo: "",
  recibio_discipulado: "",
  quien_discipulado: "",
  como_llego_iglesia: "",
};

function desdeJoven(j: Joven): FormState {
  return {
    nombres: j.persona.nombres,
    p_apellido: j.persona.p_apellido,
    s_apellido: j.persona.s_apellido ?? "",
    fecha_nacimiento: j.persona.fecha_nacimiento?.slice(0, 10) ?? "",
    ci: j.persona.ci ?? "",
    celular: j.persona.celular ?? "",
    genero: j.persona.genero ?? "",
    alias: j.alias ?? "",
    recibe_comunicados: j.recibe_comunicados,
    zona: j.direccion?.zona ?? "",
    calle: j.direccion?.calle ?? "",
    numero: j.direccion?.numero ?? "",
    referencia: j.direccion?.referencia ?? "",
    contactos: (j.contactos ?? []).map((c) => ({
      tipo: (c.tipo === "padre" || c.tipo === "madre" ? c.tipo : "otro") as TipoContacto,
      nombre: c.nombre ?? "",
      telefono: c.telefono ?? "",
      parentesco: c.parentesco ?? "",
    })),
    fecha_conversion: j.info_espiritual?.fecha_conversion?.slice(0, 10) ?? "",
    fecha_bautizo: j.info_espiritual?.fecha_bautizo?.slice(0, 10) ?? "",
    recibio_discipulado:
      j.info_espiritual?.recibio_discipulado === true
        ? "si"
        : j.info_espiritual?.recibio_discipulado === false
          ? "no"
          : "",
    quien_discipulado: j.info_espiritual?.quien_discipulado ?? "",
    como_llego_iglesia: j.info_espiritual?.como_llego_iglesia ?? "",
  };
}

function construirPayload(f: FormState): JovenPayload {
  const payload: JovenPayload = {
    nombres: f.nombres.trim(),
    p_apellido: f.p_apellido.trim(),
    recibe_comunicados: f.recibe_comunicados,
  };
  if (f.s_apellido.trim()) payload.s_apellido = f.s_apellido.trim();
  if (f.fecha_nacimiento) payload.fecha_nacimiento = f.fecha_nacimiento;
  if (f.ci.trim()) payload.ci = f.ci.trim();
  if (f.celular.trim()) payload.celular = f.celular.trim();
  if (f.genero.trim()) payload.genero = f.genero.trim();
  if (f.alias.trim()) payload.alias = f.alias.trim();

  const direccion = {
    zona: f.zona.trim(),
    calle: f.calle.trim(),
    numero: f.numero.trim(),
    referencia: f.referencia.trim(),
  };
  payload.direccion = direccion;

  const contactos = f.contactos
    .filter((c) => c.nombre.trim() || c.telefono.trim())
    .map((c) => ({
      tipo: c.tipo,
      nombre: c.nombre.trim(),
      telefono: c.telefono.trim(),
      parentesco: c.parentesco.trim(),
    }));
  payload.contactos = contactos;

  payload.info_espiritual = {
    fecha_conversion: f.fecha_conversion,
    fecha_bautizo: f.fecha_bautizo,
    recibio_discipulado:
      f.recibio_discipulado === "" ? undefined : f.recibio_discipulado === "si",
    quien_discipulado: f.quien_discipulado.trim(),
    como_llego_iglesia: f.como_llego_iglesia.trim(),
  };
  return payload;
}

export function JovenFormModal({
  open,
  joven,
  onClose,
  onSaved,
}: JovenFormModalProps) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(joven ? desdeJoven(joven) : VACIO);
    setError(null);
  }, [open, joven]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const addContacto = () =>
    setForm((prev) => ({
      ...prev,
      contactos: [
        ...prev.contactos,
        { tipo: "padre", nombre: "", telefono: "", parentesco: "" },
      ],
    }));

  const updateContacto = (
    index: number,
    campo: keyof ContactoForm,
    valor: string,
  ) =>
    setForm((prev) => ({
      ...prev,
      contactos: prev.contactos.map((c, i) =>
        i === index ? { ...c, [campo]: valor } : c,
      ),
    }));

  const removeContacto = (index: number) =>
    setForm((prev) => ({
      ...prev,
      contactos: prev.contactos.filter((_, i) => i !== index),
    }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.nombres.trim() || !form.p_apellido.trim()) {
      setError("Los nombres y el apellido paterno son obligatorios.");
      return;
    }
    setGuardando(true);
    try {
      const payload = construirPayload(form);
      const guardado = joven
        ? await jovenesService.actualizar(joven.id, payload)
        : await jovenesService.crear(payload);
      toast.success(
        joven ? "Joven actualizado correctamente." : "Joven registrado correctamente.",
      );
      onSaved(guardado);
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo guardar el registro del joven."),
      );
    } finally {
      setGuardando(false);
    }
  };

  const cerrar = () => {
    if (guardando) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title={joven ? "Editar joven" : "Registrar joven"}
      description={
        joven
          ? "Actualiza los datos personales, de contacto y espirituales."
          : "Completa los datos básicos. Solo nombres y apellido paterno son obligatorios."
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="joven-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Save size={16} />
            )}
            {joven ? "Guardar cambios" : "Registrar joven"}
          </button>
        </>
      }
    >
      <form id="joven-form" onSubmit={submit} className="space-y-6">
        <section>
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
            <UserRound size={15} /> Datos personales
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="jf-nombres">
                Nombres *
              </label>
              <input
                id="jf-nombres"
                className="field-input"
                value={form.nombres}
                onChange={(e) => set("nombres", e.target.value)}
                maxLength={100}
                required
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-papellido">
                Apellido paterno *
              </label>
              <input
                id="jf-papellido"
                className="field-input"
                value={form.p_apellido}
                onChange={(e) => set("p_apellido", e.target.value)}
                maxLength={50}
                required
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-sapellido">
                Apellido materno
              </label>
              <input
                id="jf-sapellido"
                className="field-input"
                value={form.s_apellido}
                onChange={(e) => set("s_apellido", e.target.value)}
                maxLength={50}
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-alias">
                Alias o nombre preferido
              </label>
              <input
                id="jf-alias"
                className="field-input"
                value={form.alias}
                onChange={(e) => set("alias", e.target.value)}
                maxLength={80}
                placeholder="Ej. Edu"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-fecha">
                Fecha de nacimiento
              </label>
              <input
                id="jf-fecha"
                type="date"
                className="field-input"
                value={form.fecha_nacimiento}
                onChange={(e) => set("fecha_nacimiento", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-ci">
                Carnet de identidad
              </label>
              <input
                id="jf-ci"
                className="field-input"
                value={form.ci}
                onChange={(e) => set("ci", e.target.value)}
                maxLength={20}
                placeholder="Ej. 9924973"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-celular">
                Celular
              </label>
              <input
                id="jf-celular"
                type="tel"
                inputMode="tel"
                className="field-input"
                value={form.celular}
                onChange={(e) => set("celular", e.target.value)}
                maxLength={30}
                placeholder="Ej. 75879070"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-genero">
                Género
              </label>
              <select
                id="jf-genero"
                className="field-select"
                value={form.genero}
                onChange={(e) => set("genero", e.target.value)}
              >
                <option value="">Sin especificar</option>
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2.5 text-sm text-cream/85">
            <input
              type="checkbox"
              checked={form.recibe_comunicados}
              onChange={(e) => set("recibe_comunicados", e.target.checked)}
              className="h-4 w-4 accent-gold"
            />
            Recibe comunicados por WhatsApp
          </label>
        </section>

        <div className="gold-rule" />

        <section>
          <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
            Dirección
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="jf-zona">
                Zona o barrio
              </label>
              <input
                id="jf-zona"
                className="field-input"
                value={form.zona}
                onChange={(e) => set("zona", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-calle">
                Calle
              </label>
              <input
                id="jf-calle"
                className="field-input"
                value={form.calle}
                onChange={(e) => set("calle", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-numero">
                Número
              </label>
              <input
                id="jf-numero"
                className="field-input"
                value={form.numero}
                onChange={(e) => set("numero", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-referencia">
                Referencia
              </label>
              <input
                id="jf-referencia"
                className="field-input"
                value={form.referencia}
                onChange={(e) => set("referencia", e.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="gold-rule" />

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
              Contactos de emergencia
            </h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={addContacto}
            >
              <Plus size={14} /> Agregar contacto
            </button>
          </div>
          {form.contactos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3 py-3 text-sm text-muted">
              Sin contactos registrados. Agrega padre, madre u otro contacto si
              lo deseas.
            </p>
          ) : (
            <div className="space-y-3">
              {form.contactos.map((c, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-line bg-black/15 p-3"
                >
                  <div className="grid gap-3 sm:grid-cols-[120px_1fr_1fr_1fr_auto] sm:items-end">
                    <div>
                      <label
                        className="field-label"
                        htmlFor={`jf-ct-tipo-${index}`}
                      >
                        Tipo
                      </label>
                      <select
                        id={`jf-ct-tipo-${index}`}
                        className="field-select"
                        value={c.tipo}
                        onChange={(e) =>
                          updateContacto(index, "tipo", e.target.value)
                        }
                      >
                        <option value="padre">Padre</option>
                        <option value="madre">Madre</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <label
                        className="field-label"
                        htmlFor={`jf-ct-nombre-${index}`}
                      >
                        Nombre
                      </label>
                      <input
                        id={`jf-ct-nombre-${index}`}
                        className="field-input"
                        value={c.nombre}
                        onChange={(e) =>
                          updateContacto(index, "nombre", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label
                        className="field-label"
                        htmlFor={`jf-ct-tel-${index}`}
                      >
                        Teléfono
                      </label>
                      <input
                        id={`jf-ct-tel-${index}`}
                        className="field-input"
                        value={c.telefono}
                        onChange={(e) =>
                          updateContacto(index, "telefono", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label
                        className="field-label"
                        htmlFor={`jf-ct-parentesco-${index}`}
                      >
                        Parentesco
                      </label>
                      <input
                        id={`jf-ct-parentesco-${index}`}
                        className="field-input"
                        value={c.parentesco}
                        onChange={(e) =>
                          updateContacto(index, "parentesco", e.target.value)
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon text-red-300 hover:text-red-200"
                      onClick={() => removeContacto(index)}
                      aria-label="Quitar contacto"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="gold-rule" />

        <section>
          <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
            Información espiritual
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="jf-conversion">
                Fecha de conversión
              </label>
              <input
                id="jf-conversion"
                type="date"
                className="field-input"
                value={form.fecha_conversion}
                onChange={(e) => set("fecha_conversion", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-bautizo">
                Fecha de bautizo
              </label>
              <input
                id="jf-bautizo"
                type="date"
                className="field-input"
                value={form.fecha_bautizo}
                onChange={(e) => set("fecha_bautizo", e.target.value)}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="jf-discipulado">
                ¿Recibió discipulado?
              </label>
              <select
                id="jf-discipulado"
                className="field-select"
                value={form.recibio_discipulado}
                onChange={(e) =>
                  set(
                    "recibio_discipulado",
                    e.target.value as FormState["recibio_discipulado"],
                  )
                }
              >
                <option value="">Sin especificar</option>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="jf-quien">
                ¿Quién lo discipuló?
              </label>
              <input
                id="jf-quien"
                className="field-input"
                value={form.quien_discipulado}
                onChange={(e) => set("quien_discipulado", e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="jf-como">
                ¿Cómo llegó a la iglesia?
              </label>
              <textarea
                id="jf-como"
                className="field-textarea"
                value={form.como_llego_iglesia}
                onChange={(e) => set("como_llego_iglesia", e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
