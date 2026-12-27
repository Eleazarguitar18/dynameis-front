import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Download,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { PageHeader } from "../../../components/common/PageHeader";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import {
  copiarImagenDataUrl,
  copiarTexto,
  descargarArchivo,
} from "../../../utils/clipboard";
import { archivoADataUrl, pesoDataUrl, tamanoLegible } from "../../../utils/imagen";
import { comunicadosService } from "../services/comunicadosService";
import {
  comunicadoIaService,
  type NivelEmojisComunicado,
  type PropuestaComunicadoIa,
  type TonoComunicado,
} from "../services/comunicadoIaService";
import { jovenesService } from "../../jovenes/services/jovenesService";
import type { ParticipanteOpcion } from "../../jovenes/interfaces/joven.interface";
import type {
  BgMode,
  Comunicado,
  ComunicadoPayload,
  ParticipantePayload,
  PreviewComunicado,
} from "../interfaces/comunicado.interface";

interface ComunicadoEditorModalProps {
  open: boolean;
  comunicado: Comunicado | null;
  onClose: () => void;
  onSaved: (c: Comunicado) => void;
  variant?: "modal" | "page";
}

interface EditorParticipante {
  key: string;
  id_joven: number | null;
  nombre: string;
  rol: string;
  seleccionado: boolean;
}

const OPCIONES_FONDO: Array<{ valor: BgMode; label: string; ayuda: string }> = [
  { valor: "poster", label: "Póster", ayuda: "Fondo ilustrado con textura dorada" },
  { valor: "clean", label: "Limpio", ayuda: "Fondo borgoña sobrio" },
  { valor: "custom", label: "Personalizado", ayuda: "Sube tu propia imagen" },
];

function keyAleatoria(): string {
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ComunicadoEditorModal({
  open,
  comunicado,
  onClose,
  onSaved,
  variant = "modal",
}: ComunicadoEditorModalProps) {
  const toast = useToast();
  const esPaginaNuevo = variant === "page" && !comunicado;

  const [titulo, setTitulo] = useState("");
  const [motivo, setMotivo] = useState("");
  const [fechaTexto, setFechaTexto] = useState("");
  const [lugar, setLugar] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [bgMode, setBgMode] = useState<BgMode>("poster");
  const [bgCustom, setBgCustom] = useState<string | null>(null);
  const [scrim, setScrim] = useState(0.62);
  const [participantes, setParticipantes] = useState<EditorParticipante[]>([]);
  const [mostrarIconos, setMostrarIconos] = useState(true);
  const [formularioAbierto, setFormularioAbierto] = useState(!esPaginaNuevo);

  const [ideaIa, setIdeaIa] = useState("");
  const [tonoIa, setTonoIa] = useState<TonoComunicado>("cercano");
  const [emojisIa, setEmojisIa] = useState<NivelEmojisComunicado>("sutil");
  const [generandoIa, setGenerandoIa] = useState(false);
  const [propuestasIa, setPropuestasIa] = useState<PropuestaComunicadoIa[]>([]);
  const [errorIa, setErrorIa] = useState<string | null>(null);
  const [mejorandoMotivo, setMejorandoMotivo] = useState(false);
  const [errorMotivoIa, setErrorMotivoIa] = useState<string | null>(null);
  const [mejorandoMensaje, setMejorandoMensaje] = useState(false);
  const [errorMensajeIa, setErrorMensajeIa] = useState<string | null>(null);

  const [preview, setPreview] = useState<PreviewComunicado | null>(null);
  const [previewCargando, setPreviewCargando] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [opciones, setOpciones] = useState<ParticipanteOpcion[]>([]);
  const [buscandoOpciones, setBuscandoOpciones] = useState(false);
  const [mostrarOpciones, setMostrarOpciones] = useState(false);
  const [libreNombre, setLibreNombre] = useState("");
  const [libreRol, setLibreRol] = useState("");

  const [preparandoBg, setPreparandoBg] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewSeq = useRef(0);
  const detalleSeq = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const opcionesRef = useRef<HTMLDivElement>(null);
  const formularioRef = useRef<HTMLDivElement>(null);

  const cargarDesde = useCallback((c: Comunicado, conFondo: boolean) => {
    setTitulo(c.titulo ?? "");
    setMotivo(c.motivo ?? "");
    setFechaTexto(c.fecha_texto ?? "");
    setLugar(c.lugar ?? "");
    setMensaje(c.mensaje ?? "");
    setBgMode(c.bg_mode ?? "poster");
    if (conFondo) setBgCustom(c.bg_custom ?? null);
    setScrim(typeof c.scrim === "number" ? c.scrim : 0.62);
    setMostrarIconos(c.mostrar_iconos !== false);
    setParticipantes(
      (c.participantes ?? []).map((p) => ({
        key: keyAleatoria(),
        id_joven: p.id_joven ?? null,
        nombre: p.nombre ?? "",
        rol: p.rol ?? "",
        seleccionado: p.seleccionado !== false,
      })),
    );
  }, []);

  // Inicializa el formulario cada vez que se abre el editor.
  useEffect(() => {
    if (!open) return;
    setError(null);
    setPreview(null);
    setPreviewError(null);
    setBusqueda("");
    setOpciones([]);
    setMostrarOpciones(false);
    setLibreNombre("");
    setLibreRol("");
    setGuardando(false);
    setBgCustom(null);
    setFormularioAbierto(!esPaginaNuevo);
    setIdeaIa("");
    setPropuestasIa([]);
    setErrorIa(null);
    setErrorMotivoIa(null);
    setErrorMensajeIa(null);
    setGenerandoIa(false);
    setMejorandoMotivo(false);
    setMejorandoMensaje(false);

    if (comunicado) {
      cargarDesde(comunicado, false);
      setCargandoDetalle(true);
      const seq = ++detalleSeq.current;
      void comunicadosService
        .obtener(comunicado.id)
        .then((full) => {
          if (seq !== detalleSeq.current) return;
          cargarDesde(full, true);
        })
        .catch(() => {
          // Seguimos con los datos básicos del listado.
        })
        .finally(() => {
          if (seq === detalleSeq.current) setCargandoDetalle(false);
        });
    } else {
      detalleSeq.current++;
      setCargandoDetalle(false);
      setTitulo("");
      setMotivo("");
      setFechaTexto("");
      setLugar("");
      setMensaje("");
      setBgMode("poster");
      setScrim(0.62);
      setMostrarIconos(true);
      setParticipantes([]);
    }
  }, [open, comunicado, cargarDesde, esPaginaNuevo]);

  // Búsqueda de jóvenes para participantes (con debounce).
  useEffect(() => {
    if (!open || !mostrarOpciones) return;
    let activo = true;
    setBuscandoOpciones(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await jovenesService.participantes(busqueda.trim() || undefined);
        if (activo) setOpciones(data);
      } catch {
        if (activo) setOpciones([]);
      } finally {
        if (activo) setBuscandoOpciones(false);
      }
    }, 280);
    return () => {
      activo = false;
      window.clearTimeout(timer);
    };
  }, [open, mostrarOpciones, busqueda]);

  // Cierra el desplegable de participantes al hacer clic fuera.
  useEffect(() => {
    if (!mostrarOpciones) return;
    const handler = (event: MouseEvent) => {
      if (
        opcionesRef.current &&
        event.target instanceof Node &&
        !opcionesRef.current.contains(event.target)
      ) {
        setMostrarOpciones(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [mostrarOpciones]);

  const payload = useMemo<ComunicadoPayload>(() => {
    const participantesPayload: ParticipantePayload[] = participantes
      .filter((p) => p.nombre.trim())
      .map((p, index) => ({
        id_joven: p.id_joven ?? undefined,
        nombre: p.nombre.trim(),
        rol: p.rol.trim() || undefined,
        seleccionado: p.seleccionado,
        orden: index,
      }));
    const data: ComunicadoPayload = {
      titulo: titulo.trim() || "COMUNICADO OFICIAL",
      motivo: motivo.trim() || undefined,
      fecha_texto: fechaTexto.trim() || undefined,
      lugar: lugar.trim() || undefined,
      mensaje: mensaje.trim() || undefined,
      bg_mode: bgMode,
      scrim,
      mostrar_iconos: mostrarIconos,
      participantes: participantesPayload,
    };
    if (bgMode === "custom" && bgCustom) data.bg_custom = bgCustom;
    return data;
  }, [titulo, motivo, fechaTexto, lugar, mensaje, bgMode, bgCustom, scrim, mostrarIconos, participantes]);

  const mostrarFormulario = !esPaginaNuevo || formularioAbierto;

  // Vista previa en vivo con debounce.
  useEffect(() => {
    if (!open || !mostrarFormulario) {
      setPreviewCargando(false);
      return;
    }
    const seq = ++previewSeq.current;
    setPreviewCargando(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await comunicadosService.preview(payload);
        if (seq !== previewSeq.current) return;
        setPreview(data);
        setPreviewError(null);
      } catch (err) {
        if (seq !== previewSeq.current) return;
        setPreviewError(
          getApiErrorMessage(err, "No se pudo generar la vista previa."),
        );
      } finally {
        if (seq === previewSeq.current) setPreviewCargando(false);
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [open, payload, mostrarFormulario]);

  const agregarJoven = (op: ParticipanteOpcion) => {
    setParticipantes((prev) => {
      if (prev.some((p) => p.id_joven === op.id)) return prev;
      return [
        ...prev,
        {
          key: keyAleatoria(),
          id_joven: op.id,
          nombre: op.alias?.trim() || op.nombre_completo,
          rol: "",
          seleccionado: true,
        },
      ];
    });
    setBusqueda("");
    setMostrarOpciones(false);
  };

  const agregarLibre = () => {
    const nombre = libreNombre.trim();
    if (!nombre) {
      toast.info("Escribe el nombre del participante.");
      return;
    }
    setParticipantes((prev) => [
      ...prev,
      {
        key: keyAleatoria(),
        id_joven: null,
        nombre,
        rol: libreRol.trim(),
        seleccionado: true,
      },
    ]);
    setLibreNombre("");
    setLibreRol("");
  };

  const onEnterLibre = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      agregarLibre();
    }
  };

  const actualizarParticipante = (
    key: string,
    cambios: Partial<EditorParticipante>,
  ) =>
    setParticipantes((prev) =>
      prev.map((p) => (p.key === key ? { ...p, ...cambios } : p)),
    );

  const quitarParticipante = (key: string) =>
    setParticipantes((prev) => prev.filter((p) => p.key !== key));

  const moverParticipante = (index: number, delta: -1 | 1) =>
    setParticipantes((prev) => {
      const destino = index + delta;
      if (destino < 0 || destino >= prev.length) return prev;
      const copia = [...prev];
      const [item] = copia.splice(index, 1);
      copia.splice(destino, 0, item);
      return copia;
    });

  const subirFondo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Selecciona un archivo de imagen (JPG, PNG o WebP).");
      return;
    }
    setPreparandoBg(true);
    try {
      const dataUrl = await archivoADataUrl(file);
      setBgCustom(dataUrl);
      setBgMode("custom");
      toast.success("Fondo personalizado listo.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "No se pudo procesar la imagen."));
    } finally {
      setPreparandoBg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const copiarImagen = async () => {
    if (!preview) return;
    const ok = await copiarImagenDataUrl(preview.data_url);
    if (ok) toast.success("Imagen copiada al portapapeles.");
    else toast.error("Tu navegador no permitió copiar la imagen.");
  };

  const copiarMensaje = async () => {
    if (!preview) return;
    const ok = await copiarTexto(preview.mensaje);
    if (ok) toast.success("Mensaje copiado al portapapeles.");
    else toast.error("No se pudo copiar el mensaje.");
  };

  const descargar = () => {
    if (!preview) return;
    descargarArchivo(preview.data_url, preview.filename);
  };

  const reemplazarParticipantes = (texto: string): string => {
    if (!texto.includes("{{participantes}}")) return texto;
    const seleccionados = participantes.filter(
      (p) => p.seleccionado && p.nombre.trim(),
    );
    if (!seleccionados.length) {
      return texto
        .replace(/[ \t]*\{\{participantes\}\}[ \t]*\n?/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }
    const lineas = seleccionados.map((p) => {
      const nombre = p.nombre.trim();
      const rol = p.rol.trim();
      return rol ? `• ${nombre} — ${rol}` : `• ${nombre}`;
    });
    const bloque = `👥 Participantes (${seleccionados.length}):\n${lineas.join("\n")}`;
    return texto.replace(/\{\{participantes\}\}/g, bloque);
  };

  const redactarConIa = async () => {
    const idea = ideaIa.trim();
    setErrorIa(null);
    if (!idea) {
      setErrorIa("Escribe primero tu idea.");
      return;
    }
    setGenerandoIa(true);
    try {
      const propuestas = await comunicadoIaService.redactar({
        idea,
        tono: tonoIa,
        emojis: emojisIa,
      });
      setPropuestasIa(propuestas);
      if (!propuestas.length) {
        setErrorIa("La IA no devolvió propuestas utilizables. Inténtalo de nuevo.");
      }
    } catch (err) {
      setErrorIa(
        getApiErrorMessage(err, "No se pudieron generar las propuestas."),
      );
    } finally {
      setGenerandoIa(false);
    }
  };

  const aplicarPropuesta = (propuesta: PropuestaComunicadoIa) => {
    setTitulo(propuesta.titulo);
    setMotivo(propuesta.motivo);
    setFechaTexto(propuesta.fecha);
    setLugar(propuesta.lugar);
    setMensaje(reemplazarParticipantes(propuesta.mensaje));
    if (esPaginaNuevo) {
      setFormularioAbierto(true);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          formularioRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      });
    }
    toast.success("Propuesta aplicada al formulario.");
  };

  const mejorarMotivoIa = async () => {
    setErrorMotivoIa(null);
    if (!motivo.trim()) {
      setErrorMotivoIa("Escribe primero un motivo para mejorar.");
      return;
    }
    setMejorandoMotivo(true);
    try {
      const res = await comunicadoIaService.mejorarMotivo({
        motivo: motivo.trim(),
        titulo: titulo.trim() || undefined,
        fecha_texto: fechaTexto.trim() || undefined,
        lugar: lugar.trim() || undefined,
        tono: tonoIa,
      });
      if (res?.motivo) setMotivo(res.motivo);
    } catch (err) {
      setErrorMotivoIa(
        getApiErrorMessage(err, "No se pudo mejorar el motivo."),
      );
    } finally {
      setMejorandoMotivo(false);
    }
  };

  const mejorarMensajeIa = async () => {
    setErrorMensajeIa(null);
    if (!mensaje.trim()) {
      setErrorMensajeIa("Escribe primero un mensaje para mejorar.");
      return;
    }
    setMejorandoMensaje(true);
    try {
      const res = await comunicadoIaService.mejorarMensaje({
        mensaje: mensaje.trim(),
        titulo: titulo.trim() || undefined,
        tono: tonoIa,
        emojis: emojisIa,
      });
      if (res?.mensaje) setMensaje(reemplazarParticipantes(res.mensaje));
    } catch (err) {
      setErrorMensajeIa(
        getApiErrorMessage(err, "No se pudo mejorar el mensaje."),
      );
    } finally {
      setMejorandoMensaje(false);
    }
  };

  const guardar = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!titulo.trim()) {
      setError("El título del comunicado es obligatorio.");
      return;
    }
    setGuardando(true);
    try {
      const guardado = comunicado
        ? await comunicadosService.actualizar(comunicado.id, payload)
        : await comunicadosService.crear(payload);
      toast.success(
        comunicado
          ? "Comunicado actualizado correctamente."
          : "Comunicado guardado correctamente. Ya puedes editarlo o enviarlo por WhatsApp.",
      );
      onSaved(guardado);
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo guardar el comunicado."),
      );
    } finally {
      setGuardando(false);
    }
  };

  const cerrar = () => {
    if (guardando) return;
    onClose();
  };

  const yaAgregados = useMemo(
    () => new Set(participantes.map((p) => p.id_joven).filter((v): v is number => v !== null)),
    [participantes],
  );
  const opcionesFiltradas = opciones.filter((o) => !yaAgregados.has(o.id));

  const acciones = (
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
        form="comunicado-form"
        className="btn btn-gold"
        disabled={guardando || preparandoBg}
      >
        {guardando ? (
          <Loader2 size={16} className="animate-spin-slow" />
        ) : (
          <Save size={16} />
        )}
        {comunicado ? "Guardar cambios" : "Guardar comunicado"}
      </button>
    </>
  );

  const formulario = (
      <form id="comunicado-form" onSubmit={guardar} noValidate>
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Columna de edición */}
          <div className="space-y-5">
            <section className="rounded-2xl border border-gold/30 bg-gold/[0.06] p-4">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <Sparkles size={15} /> Asistente de redacción IA
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Describe tu idea y la IA propondrá 2 versiones del comunicado.
                Nada se reemplaza hasta que pulses «Aplicar propuesta».
              </p>
              <label className="field-label mt-3" htmlFor="com-ia-idea">
                Tu idea
              </label>
              <textarea
                id="com-ia-idea"
                className="field-textarea"
                rows={3}
                value={ideaIa}
                onChange={(e) => setIdeaIa(e.target.value)}
                maxLength={1000}
                placeholder="Ej. Ensayo general del teatro el sábado 26 a las 17:00 en el Teatro San Pablo; que vengan con su vestuario."
                disabled={generandoIa}
              />
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="com-ia-tono">
                    Tono
                  </label>
                  <select
                    id="com-ia-tono"
                    className="field-input"
                    value={tonoIa}
                    onChange={(e) => setTonoIa(e.target.value as TonoComunicado)}
                    disabled={generandoIa}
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
                    className="field-input"
                    value={emojisIa}
                    onChange={(e) =>
                      setEmojisIa(e.target.value as NivelEmojisComunicado)
                    }
                    disabled={generandoIa}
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
                onClick={() => void redactarConIa()}
                disabled={generandoIa || !ideaIa.trim()}
              >
                {generandoIa ? (
                  <Loader2 size={15} className="animate-spin-slow" />
                ) : (
                  <Sparkles size={15} />
                )}
                {generandoIa ? "Redactando..." : "Redactar propuestas"}
              </button>
              {errorIa ? (
                <p
                  role="alert"
                  className="mt-2.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                >
                  {errorIa}
                </p>
              ) : null}
              {propuestasIa.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {propuestasIa.map((propuesta, index) => (
                    <li
                      key={`${index}-${propuesta.titulo}`}
                      className="rounded-xl border border-line bg-black/20 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 text-sm font-semibold text-cream">
                          Propuesta {index + 1}
                        </p>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm shrink-0"
                          onClick={() => aplicarPropuesta(propuesta)}
                        >
                          <Check size={13} /> Aplicar propuesta
                        </button>
                      </div>
                      <dl className="mt-2 space-y-1 text-xs leading-relaxed text-cream/80">
                        <div>
                          <dt className="inline text-gold-light">Título: </dt>
                          <dd className="inline">{propuesta.titulo}</dd>
                        </div>
                        {propuesta.motivo ? (
                          <div>
                            <dt className="inline text-gold-light">Motivo: </dt>
                            <dd className="inline">{propuesta.motivo}</dd>
                          </div>
                        ) : null}
                        {propuesta.fecha ? (
                          <div>
                            <dt className="inline text-gold-light">Fecha: </dt>
                            <dd className="inline">{propuesta.fecha}</dd>
                          </div>
                        ) : null}
                        {propuesta.lugar ? (
                          <div>
                            <dt className="inline text-gold-light">Lugar: </dt>
                            <dd className="inline">{propuesta.lugar}</dd>
                          </div>
                        ) : null}
                      </dl>
                      <pre className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-line/70 bg-black/15 px-2.5 py-2 font-sans text-[0.68rem] leading-relaxed text-cream/75">
                        {reemplazarParticipantes(propuesta.mensaje)}
                      </pre>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {esPaginaNuevo ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line-strong bg-black/15 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-cream">
                    <Pencil size={14} className="text-gold" />
                    ¿Prefieres llenarlo manualmente?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Despliega el formulario y escribe tú mismo el título, los
                    datos y el mensaje. También se abrirá solo al aplicar una
                    propuesta de la IA.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm shrink-0"
                  onClick={() => setFormularioAbierto((v) => !v)}
                  aria-expanded={formularioAbierto}
                  aria-controls="com-formulario-manual"
                >
                  {formularioAbierto ? (
                    <ChevronUp size={14} />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                  {formularioAbierto
                    ? "Ocultar formulario manual"
                    : "Llenar manualmente"}
                </button>
              </div>
            ) : null}

            {mostrarFormulario ? (
              <div
                id="com-formulario-manual"
                ref={formularioRef}
                className="space-y-5"
              >
            <div>
              <label className="field-label" htmlFor="com-titulo">
                Título *
              </label>
              <input
                id="com-titulo"
                className="field-input"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                maxLength={160}
                placeholder="ENSAYO GENERAL"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="field-label mb-0" htmlFor="com-motivo">
                  Motivo o descripción
                </label>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-light transition hover:text-gold disabled:opacity-40"
                  onClick={() => void mejorarMotivoIa()}
                  disabled={mejorandoMotivo || !motivo.trim()}
                >
                  {mejorandoMotivo ? (
                    <Loader2 size={13} className="animate-spin-slow" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {mejorandoMotivo ? "Mejorando..." : "Mejorar con IA"}
                </button>
              </div>
              <textarea
                id="com-motivo"
                className="field-textarea mt-1.5"
                rows={2}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                maxLength={400}
                placeholder="Obra de teatro: El nacimiento del Rey"
              />
              {errorMotivoIa ? (
                <p
                  role="alert"
                  className="mt-1.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                >
                  {errorMotivoIa}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="com-fecha">
                  Fecha y hora (texto)
                </label>
                <input
                  id="com-fecha"
                  className="field-input"
                  value={fechaTexto}
                  onChange={(e) => setFechaTexto(e.target.value)}
                  maxLength={160}
                  placeholder="Sábado 28 de diciembre · 19:00"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="com-lugar">
                  Lugar
                </label>
                <input
                  id="com-lugar"
                  className="field-input"
                  value={lugar}
                  onChange={(e) => setLugar(e.target.value)}
                  maxLength={200}
                  placeholder="Salón principal de la iglesia"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="field-label mb-0" htmlFor="com-mensaje">
                  Mensaje para WhatsApp
                </label>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs font-medium text-gold-light transition hover:text-gold disabled:opacity-40"
                  onClick={() => void mejorarMensajeIa()}
                  disabled={mejorandoMensaje || !mensaje.trim()}
                >
                  {mejorandoMensaje ? (
                    <Loader2 size={13} className="animate-spin-slow" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  {mejorandoMensaje ? "Mejorando..." : "Mejorar con IA"}
                </button>
              </div>
              <textarea
                id="com-mensaje"
                className="field-textarea mt-1.5"
                rows={4}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                maxLength={4000}
                placeholder="Déjalo vacío para generar automáticamente el mensaje con los datos del comunicado."
              />
              {errorMensajeIa ? (
                <p
                  role="alert"
                  className="mt-1.5 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                >
                  {errorMensajeIa}
                </p>
              ) : null}
              <p className="mt-1.5 text-xs text-muted">
                Si lo dejas vacío, se genera automáticamente con el título,
                motivo, fecha, lugar y participantes seleccionados.
              </p>
            </div>

            <div className="gold-rule" />

            <section>
              <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <Users size={15} /> Participantes
              </h3>

              {/* Selector desde Jóvenes */}
              <div className="relative" ref={opcionesRef}>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
                    />
                    <label className="sr-only" htmlFor="com-buscar-joven">
                      Buscar joven del registro
                    </label>
                    <input
                      id="com-buscar-joven"
                      className="field-input pl-9"
                      value={busqueda}
                      onChange={(e) => {
                        setBusqueda(e.target.value);
                        setMostrarOpciones(true);
                      }}
                      onFocus={() => setMostrarOpciones(true)}
                      placeholder="Buscar joven por nombre, alias o celular..."
                      autoComplete="off"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setMostrarOpciones((v) => !v)}
                  >
                    <UserPlus size={15} /> Jóvenes
                  </button>
                </div>
                {mostrarOpciones ? (
                  <div className="absolute z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-line-strong bg-panel p-1.5 shadow-2xl">
                    {buscandoOpciones ? (
                      <p className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted">
                        <Spinner size={14} /> Buscando jóvenes...
                      </p>
                    ) : opcionesFiltradas.length === 0 ? (
                      <p className="px-3 py-2.5 text-sm text-muted">
                        {opciones.length === 0
                          ? "No hay jóvenes que coincidan con la búsqueda."
                          : "Todos los jóvenes encontrados ya están agregados."}
                      </p>
                    ) : (
                      opcionesFiltradas.slice(0, 30).map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => agregarJoven(op)}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-gold/10"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm text-cream">
                              {op.nombre_completo}
                            </span>
                            <span className="block truncate text-xs text-muted">
                              {[op.alias ? `«${op.alias}»` : "", op.celular]
                                .filter(Boolean)
                                .join(" · ") || "Sin celular registrado"}
                            </span>
                          </span>
                          <Plus size={15} className="shrink-0 text-gold" />
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              {/* Nombre libre */}
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <div>
                  <label className="field-label" htmlFor="com-libre-nombre">
                    Nombre libre
                  </label>
                  <input
                    id="com-libre-nombre"
                    className="field-input"
                    value={libreNombre}
                    onChange={(e) => setLibreNombre(e.target.value)}
                    onKeyDown={onEnterLibre}
                    maxLength={120}
                    placeholder="Ej. Pastora Ana"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="com-libre-rol">
                    Rol en el comunicado
                  </label>
                  <input
                    id="com-libre-rol"
                    className="field-input"
                    value={libreRol}
                    onChange={(e) => setLibreRol(e.target.value)}
                    onKeyDown={onEnterLibre}
                    maxLength={160}
                    placeholder="Ej. Invitada especial"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    className="btn btn-ghost w-full sm:w-auto"
                    onClick={agregarLibre}
                  >
                    <Plus size={15} /> Agregar
                  </button>
                </div>
              </div>

              {participantes.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">
                  Aún no hay participantes. Agrégalos desde el registro de
                  Jóvenes o escribe un nombre libre.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {participantes.map((p, index) => (
                    <li
                      key={p.key}
                      className={`rounded-xl border p-2.5 transition ${
                        p.seleccionado
                          ? "border-line bg-black/20"
                          : "border-line/50 bg-black/5 opacity-70"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <label
                          className="mt-2 flex items-center"
                          title="Incluir en el comunicado y como destinatario"
                        >
                          <input
                            type="checkbox"
                            checked={p.seleccionado}
                            onChange={(e) =>
                              actualizarParticipante(p.key, {
                                seleccionado: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-gold"
                            aria-label={`Incluir a ${p.nombre || "participante"}`}
                          />
                        </label>
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                          <div>
                            <label className="sr-only" htmlFor={`part-nombre-${p.key}`}>
                              Nombre del participante {index + 1}
                            </label>
                            <input
                              id={`part-nombre-${p.key}`}
                              className="field-input py-1.5 text-sm"
                              value={p.nombre}
                              onChange={(e) =>
                                actualizarParticipante(p.key, {
                                  nombre: e.target.value,
                                })
                              }
                              maxLength={120}
                              placeholder="Nombre"
                            />
                          </div>
                          <div>
                            <label className="sr-only" htmlFor={`part-rol-${p.key}`}>
                              Rol de {p.nombre || "participante"} en el comunicado
                            </label>
                            <input
                              id={`part-rol-${p.key}`}
                              className="field-input py-1.5 text-sm"
                              value={p.rol}
                              onChange={(e) =>
                                actualizarParticipante(p.key, {
                                  rol: e.target.value,
                                })
                              }
                              maxLength={160}
                              placeholder="Rol (opcional)"
                            />
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center">
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-cream/40 transition hover:bg-white/5 hover:text-cream disabled:opacity-30"
                            onClick={() => moverParticipante(index, -1)}
                            disabled={index === 0}
                            aria-label="Subir participante"
                          >
                            <ChevronUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-cream/40 transition hover:bg-white/5 hover:text-cream disabled:opacity-30"
                            onClick={() => moverParticipante(index, 1)}
                            disabled={index === participantes.length - 1}
                            aria-label="Bajar participante"
                          >
                            <ChevronDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-red-300/80 transition hover:bg-red-400/10 hover:text-red-200"
                            onClick={() => quitarParticipante(p.key)}
                            aria-label="Quitar participante"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 pl-6">
                        {p.id_joven ? (
                          <span className="badge badge-gold">
                            <Check size={11} /> Joven del registro
                          </span>
                        ) : (
                          <span className="badge badge-muted">Nombre libre</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="gold-rule" />

            <section>
              <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <ImageIcon size={15} /> Diseño del afiche
              </h3>
              <div
                className="grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="Fondo del comunicado"
              >
                {OPCIONES_FONDO.map((op) => {
                  const activo = bgMode === op.valor;
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      role="radio"
                      aria-checked={activo}
                      onClick={() => setBgMode(op.valor)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        activo
                          ? "border-gold/60 bg-gold/10 text-gold-light"
                          : "border-line bg-black/15 text-cream/70 hover:border-line-strong"
                      }`}
                    >
                      <span className="block text-sm font-semibold">
                        {op.label}
                      </span>
                      <span className="mt-0.5 block text-[0.66rem] leading-snug text-muted">
                        {op.ayuda}
                      </span>
                    </button>
                  );
                })}
              </div>

              {bgMode === "custom" ? (
                <div className="mt-3 rounded-xl border border-line bg-black/15 p-3">
                  <input
                    ref={fileInputRef}
                    id="com-bg-file"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void subirFondo(e.target.files?.[0])}
                  />
                  {bgCustom ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={bgCustom}
                        alt="Fondo personalizado"
                        className="h-16 w-12 shrink-0 rounded-lg border border-line object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-cream">Imagen cargada</p>
                        <p className="text-xs text-muted">
                          {tamanoLegible(pesoDataUrl(bgCustom))}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={preparandoBg}
                      >
                        <Upload size={13} /> Cambiar
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm text-red-300"
                        onClick={() => setBgCustom(null)}
                        aria-label="Quitar fondo personalizado"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-muted">
                        {preparandoBg
                          ? "Procesando imagen..."
                          : "Sube una imagen (JPG, PNG o WebP). Se optimizará para el afiche."}
                      </p>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={preparandoBg}
                      >
                        {preparandoBg ? (
                          <Loader2 size={14} className="animate-spin-slow" />
                        ) : (
                          <ImagePlus size={14} />
                        )}
                        Elegir imagen
                      </button>
                    </div>
                  )}
                  {cargandoDetalle ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                      <Spinner size={12} /> Cargando fondo guardado...
                    </p>
                  ) : null}
                  {!bgCustom && !preparandoBg ? (
                    <p className="mt-2 text-xs text-amber-100/70">
                      Sin imagen personalizada se usará el póster por defecto.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="field-label mb-0" htmlFor="com-scrim">
                    Oscurecimiento del fondo
                  </label>
                  <span className="text-xs font-medium text-gold-light">
                    {Math.round(scrim * 100)}%
                  </span>
                </div>
                <input
                  id="com-scrim"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={scrim}
                  onChange={(e) => setScrim(Number(e.target.value))}
                  className="w-full accent-gold"
                />
                <p className="mt-1 text-xs text-muted">
                  Aumenta el oscurecimiento para mejorar la legibilidad del
                  texto sobre el fondo.
                </p>
              </div>

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-black/15 p-3">
                <input
                  type="checkbox"
                  checked={mostrarIconos}
                  onChange={(e) => setMostrarIconos(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-gold"
                />
                <span>
                  <span className="block text-sm font-medium text-cream">
                    Iconos dorados en el afiche
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                    Muestra iconos de calendario, lugar y participantes junto a
                    los datos del póster. Se guarda con el comunicado.
                  </span>
                </span>
              </label>
            </section>

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
              >
                {error}
              </p>
            ) : null}
              </div>
            ) : null}
          </div>

          {/* Columna de vista previa */}
          {mostrarFormulario ? (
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
                        <ImageIcon size={28} className="text-gold/50" />
                        <p className="text-sm text-muted">
                          Escribe un título para ver la vista previa del
                          afiche.
                        </p>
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

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void copiarImagen()}
                disabled={!preview}
              >
                <ClipboardCopy size={14} /> Copiar imagen
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={descargar}
                disabled={!preview}
              >
                <Download size={14} /> PNG
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void copiarMensaje()}
                disabled={!preview}
              >
                <ClipboardCopy size={14} /> Mensaje
              </button>
            </div>

            {preview ? (
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                    Mensaje de WhatsApp
                  </p>
                  {preview.width && preview.height ? (
                    <span className="text-[0.68rem] text-cream/40">
                      {preview.width} × {preview.height} px
                    </span>
                  ) : null}
                </div>
                <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line/70 bg-black/20 px-3.5 py-3 font-sans text-xs leading-relaxed text-cream/85">
                  {preview.mensaje}
                </pre>
              </div>
            ) : null}
          </div>
          ) : (
            <aside className="panel p-5 lg:sticky lg:top-0 lg:self-start">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <Sparkles size={15} /> Cómo crear tu comunicado
              </h3>
              <ol className="mt-4 space-y-4 text-sm leading-relaxed text-cream/80">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-xs font-semibold text-gold">
                    1
                  </span>
                  <span>
                    Describe tu idea en el asistente y elige el tono y el nivel
                    de emojis.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-xs font-semibold text-gold">
                    2
                  </span>
                  <span>
                    Pulsa <strong>Redactar propuestas</strong> y revisa las 2
                    opciones generadas.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-xs font-semibold text-gold">
                    3
                  </span>
                  <span>
                    Pulsa <strong>Aplicar propuesta</strong>: el formulario se
                    abrirá automáticamente con todos los campos completos para
                    que los ajustes.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-xs font-semibold text-gold">
                    4
                  </span>
                  <span>
                    Si prefieres no usar la IA, pulsa{" "}
                    <strong>Llenar manualmente</strong> y escribe el contenido
                    desde cero.
                  </span>
                </li>
              </ol>
              <p className="mt-4 rounded-xl border border-line/70 bg-black/15 px-3.5 py-3 text-xs leading-relaxed text-muted">
                Nada se guarda ni se envía hasta que pulses{" "}
                <strong className="text-cream/80">Guardar comunicado</strong>.
                Después podrás editarlo o enviarlo por WhatsApp desde la lista.
              </p>
            </aside>
          )}
        </div>
      </form>
  );

  if (variant === "page") {
    return (
      <div className="animate-rise">
        <button
          type="button"
          onClick={cerrar}
          disabled={guardando}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-cream/65 transition hover:text-gold-light disabled:opacity-40"
        >
          <ArrowLeft size={15} /> Volver a comunicados
        </button>
        <PageHeader
          eyebrow="Comunicación"
          title="Nuevo comunicado"
          subtitle="Crea el comunicado con ayuda de la IA o llena el formulario manualmente; revisa la vista previa antes de guardarlo."
        />
        {formulario}
        {mostrarFormulario ? (
          <div className="sticky bottom-4 z-30 mt-6 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-line-strong bg-panel-deep/95 p-3 shadow-2xl backdrop-blur">
            {acciones}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title={comunicado ? "Editar comunicado" : "Nuevo comunicado"}
      description="Completa los datos, agrega participantes y revisa la vista previa antes de guardar."
      size="xl"
      footer={acciones}
    >
      {formulario}
    </Modal>
  );
}
