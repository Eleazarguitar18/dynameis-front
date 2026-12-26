import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  KeyRound,
  Loader2,
  Mail,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Server,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Modal } from "../../../components/ui/Modal";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { formatFecha } from "../../../utils/format";
import { configuracionService } from "../services/configuracionService";
import type {
  ConfigItem,
  MailEstado,
  MailPruebaResultado,
} from "../interfaces/configuracion.interface";

const CLAVE_RE = /^[a-zA-Z0-9._-]+$/;

function driverInfo(driver: string): { label: string; badge: string } {
  if (driver === "smtp") return { label: "SMTP", badge: "badge-green" };
  if (driver === "resend") return { label: "Resend", badge: "badge-green" };
  return { label: "Modo desarrollo", badge: "badge-amber" };
}

export default function ConfiguracionPage() {
  const toast = useToast();

  const [items, setItems] = useState<ConfigItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const [mail, setMail] = useState<MailEstado | null>(null);
  const [mailError, setMailError] = useState<string | null>(null);
  const [mailCargando, setMailCargando] = useState(true);

  const [clave, setClave] = useState("");
  const [valor, setValor] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [editandoClave, setEditandoClave] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [porEliminar, setPorEliminar] = useState<ConfigItem | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const [mailDestino, setMailDestino] = useState("");
  const [mailEnviando, setMailEnviando] = useState(false);
  const [mailResultado, setMailResultado] = useState<MailPruebaResultado | null>(
    null,
  );
  const [mailPruebaError, setMailPruebaError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const cargarConfig = useCallback(async (silencioso = false) => {
    if (silencioso) setRefrescando(true);
    else setCargando(true);
    setError(null);
    try {
      const data = await configuracionService.listar();
      setItems(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo cargar la configuración del sistema."),
      );
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  const cargarMail = useCallback(async () => {
    setMailCargando(true);
    setMailError(null);
    try {
      const data = await configuracionService.mailEstado();
      setMail(data);
    } catch (err) {
      setMailError(
        getApiErrorMessage(err, "No se pudo obtener el estado del correo."),
      );
    } finally {
      setMailCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarConfig();
    void cargarMail();
  }, [cargarConfig, cargarMail]);

  const limpiarFormulario = () => {
    setClave("");
    setValor("");
    setDescripcion("");
    setEditandoClave(null);
    setFormError(null);
  };

  const editarItem = (item: ConfigItem) => {
    setClave(item.clave);
    setValor(item.valor);
    setDescripcion(item.descripcion ?? "");
    setEditandoClave(item.clave);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const guardarConfig = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const claveLimpia = clave.trim();
    if (!claveLimpia) {
      setFormError("La clave es obligatoria.");
      return;
    }
    if (!CLAVE_RE.test(claveLimpia)) {
      setFormError(
        "La clave solo puede contener letras, números, puntos, guiones y guiones bajos.",
      );
      return;
    }
    if (!valor.trim()) {
      setFormError("El valor es obligatorio.");
      return;
    }
    setGuardando(true);
    try {
      await configuracionService.establecer(
        claveLimpia,
        valor,
        descripcion,
      );
      toast.success(
        editandoClave
          ? "Configuración actualizada correctamente."
          : "Configuración guardada correctamente.",
      );
      limpiarFormulario();
      void cargarConfig(true);
    } catch (err) {
      setFormError(
        getApiErrorMessage(err, "No se pudo guardar la configuración."),
      );
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await configuracionService.eliminar(porEliminar.clave);
      toast.success("Configuración eliminada correctamente.");
      if (editandoClave === porEliminar.clave) limpiarFormulario();
      setPorEliminar(null);
      void cargarConfig(true);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo eliminar la configuración."),
      );
    } finally {
      setEliminando(false);
    }
  };

  const enviarPrueba = async (event: FormEvent) => {
    event.preventDefault();
    setMailPruebaError(null);
    setMailResultado(null);
    if (!mailDestino.trim()) {
      setMailPruebaError("Ingresa un correo de destino.");
      return;
    }
    setMailEnviando(true);
    try {
      const res = await configuracionService.enviarMailPrueba(
        mailDestino.trim(),
      );
      setMailResultado(res);
      toast.success("Correo de prueba procesado correctamente.");
    } catch (err) {
      setMailPruebaError(
        getApiErrorMessage(err, "No se pudo enviar el correo de prueba."),
      );
    } finally {
      setMailEnviando(false);
    }
  };

  const info = mail ? driverInfo(mail.driver) : null;
  const vistaPrevia = mailResultado?.previewHtml ?? null;

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Administración"
        title="Configuración"
        subtitle="Revisa el estado del correo transaccional, envía un correo de prueba y administra las variables de configuración de Dynameis."
        actions={
          refrescando ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <RefreshCw size={13} className="animate-spin-slow" /> Actualizando
            </span>
          ) : undefined
        }
      />

      {/* Correo transaccional */}
      <section className="panel mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
              <Mail size={20} />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                Correo transaccional
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Bienvenida, recuperación de contraseña y avisos de seguridad
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {mail ? (
              <span className={`badge ${info?.badge ?? "badge-muted"}`}>
                <Server size={11} /> {info?.label ?? mail.driver}
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => void cargarMail()}
              disabled={mailCargando}
              aria-label="Actualizar estado del correo"
              title="Actualizar estado"
            >
              <RefreshCw
                size={14}
                className={mailCargando ? "animate-spin-slow" : ""}
              />
            </button>
          </div>
        </div>

        {mailCargando && !mail ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-muted">
            <Spinner size={14} /> Consultando configuración de correo...
          </p>
        ) : mailError && !mail ? (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/35 bg-red-400/10 px-4 py-3 text-sm text-red-200"
          >
            {mailError}
            <button
              type="button"
              className="ml-2 underline underline-offset-2"
              onClick={() => void cargarMail()}
            >
              Reintentar
            </button>
          </div>
        ) : mail ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {mail.mensaje}
            </p>

            <dl className="mt-4 grid gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
                <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                  Remitente
                </dt>
                <dd className="mt-1 break-all text-sm text-cream/90">
                  {mail.from || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
                <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                  SMTP
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm">
                  {mail.smtpConfigurado ? (
                    <CheckCircle2 size={14} className="text-emerald-300" />
                  ) : (
                    <AlertTriangle size={14} className="text-amber-300" />
                  )}
                  <span className="text-cream/90">
                    {mail.smtpConfigurado ? "Configurado" : "Sin configurar"}
                  </span>
                </dd>
              </div>
              <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
                <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                  Resend
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm">
                  {mail.resendConfigurado ? (
                    <CheckCircle2 size={14} className="text-emerald-300" />
                  ) : (
                    <AlertTriangle size={14} className="text-amber-300" />
                  )}
                  <span className="text-cream/90">
                    {mail.resendConfigurado ? "Configurado" : "Sin configurar"}
                  </span>
                </dd>
              </div>
            </dl>

            {mail.modoDesarrollo ? (
              <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] px-3.5 py-2.5 text-xs leading-relaxed text-amber-100/85">
                En modo desarrollo los correos no salen a internet: se
                registran en el log del servidor y devuelven una vista previa.
                Configura SMTP o Resend en el archivo <code>.env</code> del
                backend para enviarlos de verdad.
              </p>
            ) : null}

            <div className="mt-5 border-t border-line pt-5">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <MailCheck size={15} /> Enviar correo de prueba
              </h3>
              <p className="mt-1.5 text-xs text-muted">
                Se enviará la plantilla de prueba con la identidad visual de
                Dynameis.
              </p>
              <form
                onSubmit={enviarPrueba}
                className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
                noValidate
              >
                <div className="flex-1">
                  <label className="field-label" htmlFor="mail-prueba-to">
                    Correo de destino
                  </label>
                  <input
                    id="mail-prueba-to"
                    type="email"
                    inputMode="email"
                    className="field-input"
                    value={mailDestino}
                    onChange={(e) => setMailDestino(e.target.value)}
                    placeholder="tu-correo@ejemplo.com"
                    autoComplete="off"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-gold"
                  disabled={mailEnviando || !mailDestino.trim()}
                >
                  {mailEnviando ? (
                    <Loader2 size={15} className="animate-spin-slow" />
                  ) : (
                    <Send size={15} />
                  )}
                  Enviar prueba
                </button>
              </form>

              {mailPruebaError ? (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
                >
                  {mailPruebaError}
                </p>
              ) : null}

              {mailResultado ? (
                <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.06] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-emerald-300"
                      />
                      <div>
                        <p className="text-sm font-medium text-emerald-100">
                          {mailResultado.driver === "log"
                            ? "Correo generado en modo desarrollo"
                            : "Correo enviado correctamente"}
                        </p>
                        <p className="mt-0.5 break-all text-xs text-emerald-100/70">
                          Para {mailResultado.to} · {mailResultado.subject} (
                          {mailResultado.driver})
                        </p>
                      </div>
                    </div>
                    {vistaPrevia ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm shrink-0"
                        onClick={() => setPreviewOpen(true)}
                      >
                        <Eye size={14} /> Ver vista previa
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </section>

      {/* Configuración */}
      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="panel h-fit min-w-0 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide text-cream">
              <Settings size={18} className="text-gold" />{" "}
              {editandoClave ? "Editar variable" : "Nueva variable"}
            </h2>
            {editandoClave ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={limpiarFormulario}
                disabled={guardando}
              >
                <X size={13} /> Cancelar edición
              </button>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Las variables se guardan como clave y valor de texto. Puedes
            actualizar una existente escribiendo la misma clave o editar desde
            la tabla.
          </p>

          <form onSubmit={guardarConfig} className="mt-4 space-y-4" noValidate>
            <div>
              <label className="field-label" htmlFor="cfg-clave">
                Clave *
              </label>
              <div className="relative">
                <KeyRound
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
                />
                <input
                  id="cfg-clave"
                  className="field-input pl-9 font-mono text-[0.82rem]"
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  maxLength={120}
                  placeholder="ej. nombre_comunidad"
                  readOnly={Boolean(editandoClave)}
                  autoComplete="off"
                  required
                />
              </div>
              <p className="mt-1 text-[0.68rem] text-muted">
                Solo letras, números, puntos, guiones y guiones bajos.
              </p>
            </div>
            <div>
              <label className="field-label" htmlFor="cfg-valor">
                Valor *
              </label>
              <textarea
                id="cfg-valor"
                className="field-textarea"
                rows={4}
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                maxLength={4000}
                placeholder="Valor de la configuración"
                required
              />
            </div>
            <div>
              <label className="field-label" htmlFor="cfg-desc">
                Descripción (opcional)
              </label>
              <input
                id="cfg-desc"
                className="field-input"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                maxLength={300}
                placeholder="¿Para qué sirve esta variable?"
                autoComplete="off"
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
              >
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn btn-gold w-full"
              disabled={guardando || !clave.trim() || !valor.trim()}
            >
              {guardando ? (
                <Loader2 size={15} className="animate-spin-slow" />
              ) : editandoClave ? (
                <Save size={15} />
              ) : (
                <Plus size={15} />
              )}
              {editandoClave ? "Guardar cambios" : "Guardar variable"}
            </button>
          </form>
        </section>

        <section className="min-w-0">
          {cargando && items.length === 0 ? (
            <LoadingState label="Cargando configuración..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void cargarConfig()} />
          ) : items.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<Database size={21} />}
                title="No hay variables configuradas"
                description="Crea la primera variable usando el formulario. Las variables activas se listarán aquí."
              />
            </div>
          ) : (
            <div className="panel overflow-hidden">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Clave y valor</th>
                      <th>Actualizado</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td className="max-w-md">
                          <p className="font-mono text-[0.78rem] font-semibold text-gold-light">
                            {item.clave}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-cream/85">
                            {item.valor}
                          </p>
                          {item.descripcion ? (
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                              {item.descripcion}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap text-xs text-cream/55">
                          {formatFecha(item.updated_at)}
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => editarItem(item)}
                              aria-label={`Editar ${item.clave}`}
                              title="Editar"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm text-red-300 hover:text-red-200"
                              onClick={() => setPorEliminar(item)}
                              aria-label={`Eliminar ${item.clave}`}
                              title="Eliminar"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={previewOpen && Boolean(vistaPrevia)}
        onClose={() => setPreviewOpen(false)}
        title="Vista previa del correo"
        description={
          mailResultado
            ? `${mailResultado.subject} · para ${mailResultado.to}`
            : undefined
        }
        size="xl"
        footer={
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setPreviewOpen(false)}
          >
            Cerrar
          </button>
        }
      >
        {vistaPrevia ? (
          <div className="overflow-hidden rounded-xl border border-line bg-bg">
            <iframe
              title="Vista previa del correo de prueba"
              srcDoc={vistaPrevia}
              sandbox=""
              className="h-[62vh] w-full bg-bg"
            />
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title="Eliminar configuración"
        message={`¿Seguro que deseas eliminar la variable «${
          porEliminar?.clave ?? ""
        }»? Dejará de estar disponible para el sistema.`}
        confirmLabel="Eliminar"
        loading={eliminando}
        onConfirm={() => void confirmarEliminar()}
        onClose={() => {
          if (!eliminando) setPorEliminar(null);
        }}
      />
    </div>
  );
}
