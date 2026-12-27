import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Check,
  Eye,
  Loader2,
  Pencil,
  Send,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "../../../components/common/PageHeader";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { comunicadosService } from "../services/comunicadosService";
import {
  comunicadoIaService,
  type NivelEmojisComunicado,
  type PropuestaComunicadoIa,
  type TonoComunicado,
} from "../services/comunicadoIaService";
import type {
  Comunicado,
  ComunicadoPayload,
  PreviewComunicado,
} from "../interfaces/comunicado.interface";
import { EnviarComunicadoModal } from "../components/EnviarComunicadoModal";

function limpiarMarcadorParticipantes(texto: string): string {
  return texto
    .replace(/[ \t]*\{\{participantes\}\}[ \t]*\n?/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function payloadDesdePropuesta(
  propuesta: PropuestaComunicadoIa,
): ComunicadoPayload {
  return {
    titulo: propuesta.titulo.trim() || "COMUNICADO OFICIAL",
    motivo: propuesta.motivo.trim() || undefined,
    fecha_texto: propuesta.fecha.trim() || undefined,
    lugar: propuesta.lugar.trim() || undefined,
    mensaje: limpiarMarcadorParticipantes(propuesta.mensaje) || undefined,
    bg_mode: "poster",
    scrim: 0.62,
    mostrar_iconos: true,
    participantes: [],
  };
}

export default function ComunicadoNuevoPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [idea, setIdea] = useState("");
  const [tono, setTono] = useState<TonoComunicado>("cercano");
  const [emojis, setEmojis] = useState<NivelEmojisComunicado>("sutil");
  const [generando, setGenerando] = useState(false);
  const [errorIa, setErrorIa] = useState<string | null>(null);
  const [propuestas, setPropuestas] = useState<PropuestaComunicadoIa[]>([]);
  const [seleccionada, setSeleccionada] = useState(0);
  const [validada, setValidada] = useState<PropuestaComunicadoIa | null>(null);

  const [preview, setPreview] = useState<PreviewComunicado | null>(null);
  const [previewCargando, setPreviewCargando] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewRefresh, setPreviewRefresh] = useState(0);

  const [accion, setAccion] = useState<"editar" | "enviar" | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [creadoParaEnvio, setCreadoParaEnvio] = useState<Comunicado | null>(
    null,
  );
  const [enviarComunicado, setEnviarComunicado] =
    useState<Comunicado | null>(null);

  const previewSeq = useRef(0);
  const propuestaCreadaRef = useRef<PropuestaComunicadoIa | null>(null);
  const envioEnviadoRef = useRef(false);

  const propuestaPreview = validada
    ? validada
    : propuestas.length > 0
      ? propuestas[Math.min(seleccionada, propuestas.length - 1)]
      : null;

  const payloadPreview = useMemo(
    () => (propuestaPreview ? payloadDesdePropuesta(propuestaPreview) : null),
    [propuestaPreview],
  );

  // Vista previa en vivo de la propuesta seleccionada o validada.
  useEffect(() => {
    if (!payloadPreview) {
      setPreview(null);
      setPreviewError(null);
      setPreviewCargando(false);
      return;
    }
    const seq = ++previewSeq.current;
    setPreview(null);
    setPreviewError(null);
    setPreviewCargando(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await comunicadosService.preview(payloadPreview);
        if (seq !== previewSeq.current) return;
        setPreview(data);
      } catch (err) {
        if (seq !== previewSeq.current) return;
        setPreviewError(
          getApiErrorMessage(err, "No se pudo generar la vista previa."),
        );
      } finally {
        if (seq === previewSeq.current) setPreviewCargando(false);
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [payloadPreview, previewRefresh]);

  const redactar = async () => {
    const texto = idea.trim();
    setErrorIa(null);
    if (!texto) {
      setErrorIa("Escribe primero tu idea.");
      return;
    }
    setGenerando(true);
    try {
      const nuevas = await comunicadoIaService.redactar({
        idea: texto,
        tono,
        emojis,
      });
      setPropuestas(nuevas);
      setSeleccionada(0);
      setValidada(null);
      setErrorAccion(null);
      if (!nuevas.length) {
        setErrorIa(
          "La IA no devolvió propuestas utilizables. Inténtalo de nuevo.",
        );
      }
    } catch (err) {
      setErrorIa(
        getApiErrorMessage(err, "No se pudieron generar las propuestas."),
      );
    } finally {
      setGenerando(false);
    }
  };

  const validarPropuesta = (
    propuesta: PropuestaComunicadoIa,
    index: number,
  ) => {
    setSeleccionada(index);
    setValidada(propuesta);
    setErrorAccion(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const volverAPropuestas = () => {
    setValidada(null);
    setErrorAccion(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const asegurarComunicado = async (
    propuesta: PropuestaComunicadoIa,
  ): Promise<Comunicado> => {
    if (creadoParaEnvio) {
      if (propuestaCreadaRef.current === propuesta) {
        return creadoParaEnvio;
      }
      const actualizado = await comunicadosService.actualizar(
        creadoParaEnvio.id,
        payloadDesdePropuesta(propuesta),
      );
      propuestaCreadaRef.current = propuesta;
      setCreadoParaEnvio(actualizado);
      return actualizado;
    }
    const creado = await comunicadosService.crear(
      payloadDesdePropuesta(propuesta),
    );
    propuestaCreadaRef.current = propuesta;
    setCreadoParaEnvio(creado);
    return creado;
  };

  const enviarDirecto = async () => {
    if (!validada || accion) return;
    setErrorAccion(null);
    setAccion("enviar");
    try {
      const creado = await asegurarComunicado(validada);
      envioEnviadoRef.current = false;
      setEnviarComunicado(creado);
    } catch (err) {
      setErrorAccion(
        getApiErrorMessage(err, "No se pudo preparar el envío del comunicado."),
      );
    } finally {
      setAccion(null);
    }
  };

  const editarManualmente = async () => {
    if (!validada || accion) return;
    setErrorAccion(null);
    setAccion("editar");
    try {
      const creado = await asegurarComunicado(validada);
      toast.info("Comunicado guardado. Ajusta lo que quieras y luego envíalo.");
      navigate(`/comunicados/${creado.id}/editar`);
    } catch (err) {
      setErrorAccion(
        getApiErrorMessage(err, "No se pudo abrir la edición del comunicado."),
      );
    } finally {
      setAccion(null);
    }
  };

  const mensajePreview = propuestaPreview
    ? (preview?.mensaje ?? limpiarMarcadorParticipantes(propuestaPreview.mensaje))
    : "";

  return (
    <div className="animate-rise">
      <button
        type="button"
        onClick={() =>
          validada ? volverAPropuestas() : navigate("/comunicados")
        }
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-cream/65 transition hover:text-gold-light"
      >
        <ArrowLeft size={15} />{" "}
        {validada ? "Volver a las propuestas" : "Volver a comunicados"}
      </button>

      {validada ? (
        <>
          <PageHeader
            eyebrow="Comunicación"
            title="Revisa y envía tu comunicado"
            subtitle="Esta es la vista previa exacta del afiche y del mensaje. Es un comunicado general: al enviarlo elegirás a qué jóvenes del registro mandarlo. Si quieres cambiar algo, pasa a la vista de edición."
          />
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="lg:sticky lg:top-0 lg:self-start">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                  <Sparkles size={15} /> Vista previa del afiche
                </h3>
                {previewCargando ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Spinner size={12} /> Actualizando...
                  </span>
                ) : null}
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-line-strong bg-input shadow-[0_24px_50px_-25px_rgba(0,0,0,0.9)]">
                <div className="aspect-[3/4] w-full">
                  {preview ? (
                    <img
                      src={preview.data_url}
                      alt="Vista previa del comunicado"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                      {previewCargando ? (
                        <>
                          <Spinner size={26} className="text-gold" />
                          <p className="text-sm text-muted">
                            Generando vista previa...
                          </p>
                        </>
                      ) : (
                        <>
                          <Eye size={28} className="text-gold/50" />
                          <p className="text-sm text-muted">
                            No se pudo cargar la vista previa.
                          </p>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setPreviewRefresh((n) => n + 1)}
                          >
                            Reintentar
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  {previewCargando && preview ? (
                    <div className="absolute right-2.5 top-2.5 rounded-full border border-line bg-panel-deep/85 p-2 text-gold backdrop-blur">
                      <Spinner size={14} />
                    </div>
                  ) : null}
                </div>
              </div>
              {previewError ? (
                <p
                  role="alert"
                  className="mt-2.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs text-red-200"
                >
                  {previewError}
                </p>
              ) : null}
              {preview?.width && preview?.height ? (
                <p className="mt-2 text-right text-[0.68rem] text-cream/40">
                  {preview.width} × {preview.height} px
                </p>
              ) : null}
            </div>

            <div className="space-y-4">
              <section className="panel p-5">
                <h3 className="font-display text-base font-semibold text-cream">
                  {validada.titulo || "COMUNICADO OFICIAL"}
                </h3>
                <dl className="mt-3 space-y-2 text-sm text-cream/80">
                  {validada.motivo ? (
                    <div>
                      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-gold-light">
                        Motivo
                      </dt>
                      <dd className="mt-0.5 leading-relaxed">{validada.motivo}</dd>
                    </div>
                  ) : null}
                  {validada.fecha ? (
                    <div>
                      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-gold-light">
                        Fecha
                      </dt>
                      <dd className="mt-0.5">{validada.fecha}</dd>
                    </div>
                  ) : null}
                  {validada.lugar ? (
                    <div>
                      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-gold-light">
                        Lugar
                      </dt>
                      <dd className="mt-0.5">{validada.lugar}</dd>
                    </div>
                  ) : null}
                </dl>
                <div className="gold-rule my-4" />
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                  Mensaje de WhatsApp
                </p>
                <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line/70 bg-black/20 px-3.5 py-3 font-sans text-xs leading-relaxed text-cream/85">
                  {mensajePreview}
                </pre>
              </section>

              {errorAccion ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
                >
                  {errorAccion}
                </p>
              ) : null}

              {creadoParaEnvio ? (
                <p className="rounded-xl border border-gold/30 bg-gold/[0.07] px-3.5 py-3 text-xs leading-relaxed text-cream/80">
                  El comunicado ya quedó guardado. Puedes reintentar el envío o
                  editarlo antes de enviarlo.
                </p>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  className="btn btn-wa flex-1"
                  onClick={() => void enviarDirecto()}
                  disabled={accion !== null || previewCargando || !preview}
                >
                  {accion === "enviar" ? (
                    <Loader2 size={16} className="animate-spin-slow" />
                  ) : (
                    <Send size={16} />
                  )}
                  {accion === "enviar"
                    ? "Preparando envío..."
                    : "Enviar por WhatsApp"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost flex-1"
                  onClick={() => void editarManualmente()}
                  disabled={accion !== null}
                >
                  {accion === "editar" ? (
                    <Loader2 size={16} className="animate-spin-slow" />
                  ) : (
                    <Pencil size={15} />
                  )}
                  {accion === "editar"
                    ? "Abriendo edición..."
                    : "Editar manualmente"}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                <strong className="text-cream/75">Enviar por WhatsApp</strong>{" "}
                guarda el comunicado y abre la selección de jóvenes
                destinatarios.{" "}
                <strong className="text-cream/75">Editar manualmente</strong>{" "}
                abre la vista de edición con todo precargado para que cambies lo
                que quieras (incluidos participantes en el afiche, si lo
                necesitas) y luego lo envíes.
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          <PageHeader
            eyebrow="Comunicación"
            title="Nuevo comunicado"
            subtitle="Describe tu idea, elige una propuesta y revisa siempre la vista previa antes de guardar o enviar."
          />
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-gold/30 bg-gold/[0.06] p-4">
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                  <Sparkles size={15} /> Asistente de redacción IA
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Describe tu idea y la IA propondrá 2 versiones del comunicado.
                  Sirve para comunicados generales (sin participantes en el
                  afiche): al enviar elegirás a qué jóvenes del registro
                  mandarlo. Todavía no se guarda nada: primero verás la vista
                  previa y luego decidirás si lo envías o lo editas.
                </p>
                <label className="field-label mt-3" htmlFor="com-ia-idea">
                  Tu idea
                </label>
                <textarea
                  id="com-ia-idea"
                  className="field-textarea"
                  rows={3}
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  maxLength={1000}
                  placeholder="Ej. Ensayo general del teatro el sábado 26 a las 17:00 en el Teatro San Pablo; que vengan con su vestuario."
                  disabled={generando}
                />
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="com-ia-tono">
                      Tono
                    </label>
                    <select
                      id="com-ia-tono"
                      className="field-select"
                      value={tono}
                      onChange={(e) => setTono(e.target.value as TonoComunicado)}
                      disabled={generando}
                    >
                      <option value="cercano">Cercano</option>
                      <option value="formal">Formal</option>
                      <option value="entusiasta">Entusiasta</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="com-ia-emojis">
                      Emojis en el mensaje
                    </label>
                    <select
                      id="com-ia-emojis"
                      className="field-select"
                      value={emojis}
                      onChange={(e) =>
                        setEmojis(e.target.value as NivelEmojisComunicado)
                      }
                      disabled={generando}
                    >
                      <option value="sin">Sin emojis</option>
                      <option value="sutil">Sutiles</option>
                      <option value="gracia">Con gracia</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-gold mt-3 w-full sm:w-auto"
                  onClick={() => void redactar()}
                  disabled={generando || !idea.trim()}
                >
                  {generando ? (
                    <Loader2 size={15} className="animate-spin-slow" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  {generando ? "Redactando..." : "Redactar propuestas"}
                </button>
                {errorIa ? (
                  <p
                    role="alert"
                    className="mt-2.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                  >
                    {errorIa}
                  </p>
                ) : null}
                {propuestas.length > 0 ? (
                  <ul className="mt-3 space-y-2.5">
                    {propuestas.map((propuesta, index) => {
                      const activa = index === seleccionada;
                      return (
                        <li
                          key={`${index}-${propuesta.titulo}`}
                          className={`rounded-xl border p-3 transition ${
                            activa
                              ? "border-gold/55 bg-gold/[0.07]"
                              : "border-line bg-black/20"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-cream">
                              Propuesta {index + 1}
                              {activa ? (
                                <span className="badge badge-gold">
                                  <Eye size={11} /> En vista previa
                                </span>
                              ) : null}
                            </p>
                            <div className="flex shrink-0 flex-wrap gap-2">
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setSeleccionada(index)}
                                disabled={generando}
                              >
                                <Eye size={13} /> Ver vista previa
                              </button>
                              <button
                                type="button"
                                className="btn btn-gold btn-sm"
                                onClick={() => validarPropuesta(propuesta, index)}
                                disabled={generando}
                              >
                                <Check size={13} /> Validar propuesta
                              </button>
                            </div>
                          </div>
                          <dl className="mt-2 space-y-1 text-xs leading-relaxed text-cream/80">
                            <div>
                              <dt className="inline text-gold-light">Título: </dt>
                              <dd className="inline">{propuesta.titulo}</dd>
                            </div>
                            {propuesta.motivo ? (
                              <div>
                                <dt className="inline text-gold-light">
                                  Motivo:{" "}
                                </dt>
                                <dd className="inline">{propuesta.motivo}</dd>
                              </div>
                            ) : null}
                            {propuesta.fecha ? (
                              <div>
                                <dt className="inline text-gold-light">
                                  Fecha:{" "}
                                </dt>
                                <dd className="inline">{propuesta.fecha}</dd>
                              </div>
                            ) : null}
                            {propuesta.lugar ? (
                              <div>
                                <dt className="inline text-gold-light">
                                  Lugar:{" "}
                                </dt>
                                <dd className="inline">{propuesta.lugar}</dd>
                              </div>
                            ) : null}
                          </dl>
                          <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-line/70 bg-black/15 px-2.5 py-2 font-sans text-[0.68rem] leading-relaxed text-cream/75">
                            {limpiarMarcadorParticipantes(propuesta.mensaje)}
                          </pre>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>

              <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line-strong bg-black/15 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-cream">
                    <Pencil size={14} className="text-gold" />
                    ¿No quieres usar la IA?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Abre la vista de edición con el formulario vacío para
                    escribir el comunicado manualmente, con o sin participantes
                    en el afiche.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm shrink-0"
                  onClick={() => navigate("/comunicados/nuevo/manual")}
                >
                  <Pencil size={13} /> Llenar manualmente
                </button>
              </div>
            </div>

            <div className="lg:sticky lg:top-0 lg:self-start">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                  <Sparkles size={15} /> Vista previa
                </h3>
                {previewCargando ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Spinner size={12} /> Actualizando...
                  </span>
                ) : null}
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-line-strong bg-input shadow-[0_24px_50px_-25px_rgba(0,0,0,0.9)]">
                <div className="aspect-[3/4] w-full">
                  {propuestaPreview && preview ? (
                    <img
                      src={preview.data_url}
                      alt="Vista previa de la propuesta"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                      {previewCargando ? (
                        <>
                          <Spinner size={26} className="text-gold" />
                          <p className="text-sm text-muted">
                            Generando vista previa...
                          </p>
                        </>
                      ) : (
                        <>
                          <Eye size={28} className="text-gold/50" />
                          <p className="text-sm text-muted">
                            {propuestaPreview
                              ? "No se pudo cargar la vista previa."
                              : "Genera propuestas para ver aquí cómo se verá el afiche y el mensaje antes de enviarlo."}
                          </p>
                          {propuestaPreview ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setPreviewRefresh((n) => n + 1)}
                            >
                              Reintentar
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                  )}
                  {previewCargando && preview ? (
                    <div className="absolute right-2.5 top-2.5 rounded-full border border-line bg-panel-deep/85 p-2 text-gold backdrop-blur">
                      <Spinner size={14} />
                    </div>
                  ) : null}
                </div>
              </div>

              {previewError ? (
                <p
                  role="alert"
                  className="mt-2.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs text-red-200"
                >
                  {previewError}
                </p>
              ) : null}

              {propuestaPreview ? (
                <div className="mt-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                      Mensaje de WhatsApp
                    </p>
                    {preview?.width && preview?.height ? (
                      <span className="text-[0.68rem] text-cream/40">
                        {preview.width} × {preview.height} px
                      </span>
                    ) : null}
                  </div>
                  <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line/70 bg-black/20 px-3.5 py-3 font-sans text-xs leading-relaxed text-cream/85">
                    {mensajePreview}
                  </pre>
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-line px-3.5 py-3 text-xs leading-relaxed text-muted">
                  Cuando generes propuestas podrás ver aquí el afiche y el
                  mensaje exactos que se enviarán. Puedes cambiar entre las dos
                  propuestas antes de validar.
                </p>
              )}
            </div>
          </div>
        </>
      )}

      <EnviarComunicadoModal
        open={Boolean(enviarComunicado)}
        comunicado={enviarComunicado}
        onClose={() => {
          if (envioEnviadoRef.current) return;
          setEnviarComunicado(null);
        }}
        onSent={(envio) => {
          envioEnviadoRef.current = true;
          navigate(`/comunicados?envio=${envio.id}`, { replace: true });
        }}
      />
    </div>
  );
}
