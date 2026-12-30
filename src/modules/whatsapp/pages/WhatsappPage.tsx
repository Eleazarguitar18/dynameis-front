import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Power,
  QrCode,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { formatFecha } from "../../../utils/format";
import { whatsappService } from "../services/whatsappService";
import type {
  GrupoWhatsapp,
  PabloEstado,
  PabloRespuesta,
  WhatsappStatus,
} from "../interfaces/whatsapp.interface";

function estadoInfo(status: WhatsappStatus): {
  label: string;
  badge: string;
  descripcion: string;
} {
  switch (status.estado) {
    case "conectado":
      return {
        label: "Conectado",
        badge: "badge-green",
        descripcion:
          status.mensaje ||
          "El número está vinculado y listo para enviar comunicados.",
      };
    case "esperando_qr":
      return {
        label: "Esperando escaneo",
        badge: "badge-gold",
        descripcion:
          "Escanea el código QR desde WhatsApp > Dispositivos vinculados.",
      };
    case "conectando":
      return {
        label: "Conectando",
        badge: "badge-amber",
        descripcion: "Iniciando la conexión con WhatsApp, espera un momento...",
      };
    case "cerrando":
      return {
        label: "Cerrando sesión",
        badge: "badge-muted",
        descripcion: "Cerrando la sesión vinculada de forma segura...",
      };
    case "error":
      return {
        label: "Error de conexión",
        badge: "badge-red",
        descripcion:
          status.ultimoError ||
          status.mensaje ||
          "Ocurrió un problema al conectar WhatsApp.",
      };
    default:
      return {
        label: "Desconectado",
        badge: "badge-muted",
        descripcion:
          status.mensaje ||
          "Aún no hay un número vinculado. Conecta WhatsApp para empezar.",
      };
  }
}

function fuenteBadge(fuente: string): string {
  if (fuente === "groq") return "badge-gold";
  if (fuente === "reglas") return "badge-green";
  return "badge-muted";
}

function fuenteLabel(fuente: string): string {
  if (fuente === "groq") return "Groq";
  if (fuente === "reglas") return "Reglas locales";
  return "Respaldo";
}

const SUGERENCIAS_PABLO = [
  "Ayuda",
  "¿Qué cumpleaños hay este mes?",
  "Resumen de comunicados recientes",
  "Redacta un borrador de comunicado para el ensayo del sábado",
];

export default function WhatsappPage() {
  const { isAdmin, canWrite } = useAuth();
  const { whatsappEstado } = useSocket();
  const toast = useToast();

  const [status, setStatus] = useState<WhatsappStatus | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accion, setAccion] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<"cerrar" | "reset" | null>(null);

  const [grupos, setGrupos] = useState<GrupoWhatsapp[] | null>(null);
  const [cargandoGrupos, setCargandoGrupos] = useState(false);
  const [gruposError, setGruposError] = useState<string | null>(null);
  const gruposCargados = useRef(false);

  const [telefonoPrueba, setTelefonoPrueba] = useState("");
  const [mensajePrueba, setMensajePrueba] = useState("");
  const [enviandoPrueba, setEnviandoPrueba] = useState(false);

  const [pablo, setPablo] = useState<PabloEstado | null>(null);
  const [pabloError, setPabloError] = useState<string | null>(null);
  const [pabloTexto, setPabloTexto] = useState("");
  const [pabloCargando, setPabloCargando] = useState(false);
  const [pabloRespuesta, setPabloRespuesta] = useState<PabloRespuesta | null>(
    null,
  );
  const [pabloErrorPrueba, setPabloErrorPrueba] = useState<string | null>(null);

  const cargarEstado = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      const data = await whatsappService.estado();
      setStatus(data);
      setError(null);
    } catch (err) {
      if (!silencioso) {
        setError(
          getApiErrorMessage(err, "No se pudo obtener el estado de WhatsApp."),
        );
      }
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  const cargarGrupos = useCallback(async () => {
    setCargandoGrupos(true);
    setGruposError(null);
    try {
      const data = await whatsappService.grupos();
      setGrupos(data);
      gruposCargados.current = true;
    } catch (err) {
      setGruposError(
        getApiErrorMessage(err, "No se pudieron obtener los grupos de WhatsApp."),
      );
    } finally {
      setCargandoGrupos(false);
    }
  }, []);

  const cargarPablo = useCallback(async () => {
    setPabloError(null);
    try {
      const data = await whatsappService.pabloEstado();
      setPablo(data);
    } catch (err) {
      setPabloError(
        getApiErrorMessage(err, "No se pudo obtener el estado de Pablo."),
      );
    }
  }, []);

  useEffect(() => {
    void cargarEstado();
    void cargarPablo();
  }, [cargarEstado, cargarPablo]);

  // Sondeo periódico del estado de conexión (el QR cambia con frecuencia).
  useEffect(() => {
    const timer = window.setInterval(() => void cargarEstado(true), 4000);
    return () => window.clearInterval(timer);
  }, [cargarEstado]);

  // Actualización inmediata cuando el backend emite cambios de estado.
  useEffect(() => {
    if (whatsappEstado) void cargarEstado(true);
  }, [whatsappEstado, cargarEstado]);

  // Si se conecta por primera vez, carga los grupos automáticamente.
  useEffect(() => {
    if (
      status?.conectado &&
      canWrite &&
      !gruposCargados.current &&
      !cargandoGrupos
    ) {
      void cargarGrupos();
    }
  }, [status?.conectado, canWrite, cargandoGrupos, cargarGrupos]);

  const ejecutarAccion = async (
    nombre: string,
    fn: () => Promise<WhatsappStatus>,
    mensajeExito: string,
  ) => {
    setAccion(nombre);
    try {
      const data = await fn();
      setStatus(data);
      toast.success(mensajeExito);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo completar la acción solicitada."),
      );
      void cargarEstado(true);
    } finally {
      setAccion(null);
    }
  };

  const onConectar = () =>
    void ejecutarAccion(
      "conectar",
      () => whatsappService.conectar(),
      "Generando código QR de vinculación...",
    );

  const onReconectar = () =>
    void ejecutarAccion(
      "reconectar",
      () => whatsappService.reconectar(),
      "Reiniciando la conexión de WhatsApp...",
    );

  const onCerrarSesion = async () => {
    setConfirmar(null);
    gruposCargados.current = false;
    setGrupos(null);
    await ejecutarAccion(
      "cerrar",
      () => whatsappService.cerrarSesion(),
      "Sesión de WhatsApp cerrada correctamente.",
    );
  };

  const onReset = async () => {
    setConfirmar(null);
    gruposCargados.current = false;
    setGrupos(null);
    await ejecutarAccion(
      "reset",
      () => whatsappService.reset(),
      "Sesión local borrada. Se generará un nuevo código QR.",
    );
  };

  const enviarPrueba = async (event: FormEvent) => {
    event.preventDefault();
    setEnviandoPrueba(true);
    try {
      const res = await whatsappService.enviarPrueba(
        telefonoPrueba,
        mensajePrueba,
      );
      toast.success(res.message || "Mensaje de prueba enviado.");
      setMensajePrueba("");
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo enviar el mensaje de prueba."),
      );
    } finally {
      setEnviandoPrueba(false);
    }
  };

  const probarPablo = async (texto?: string) => {
    const consulta = (texto ?? pabloTexto).trim();
    if (!consulta) {
      toast.info("Escribe un mensaje para probar a Pablo.");
      return;
    }
    setPabloCargando(true);
    setPabloErrorPrueba(null);
    setPabloRespuesta(null);
    if (texto !== undefined) setPabloTexto(texto);
    try {
      const res = await whatsappService.pabloProbar(consulta);
      setPabloRespuesta(res);
    } catch (err) {
      setPabloErrorPrueba(
        getApiErrorMessage(err, "Pablo no pudo responder la consulta."),
      );
    } finally {
      setPabloCargando(false);
    }
  };

  if (cargando && !status) {
    return <LoadingState label="Cargando estado de WhatsApp..." />;
  }
  if (error && !status) {
    return <ErrorState message={error} onRetry={() => void cargarEstado()} />;
  }
  if (!status) return null;

  const info = estadoInfo(status);
  const conectado = status.conectado;
  const enProceso =
    status.estado === "conectando" ||
    status.estado === "cerrando" ||
    accion !== null;
  const telefonoLegible = status.telefono
    ? `+${status.telefono}`
    : null;

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Administración"
        title="WhatsApp y Pablo"
        subtitle="Vincula el número de la comunidad para enviar comunicados y permitir que Pablo responda consultas por WhatsApp."
      />

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] px-4 py-3 text-sm text-amber-100/90">
        <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-300" />
        <div>
          <p className="font-medium text-amber-100">
            Recomendación anti-bloqueo
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-amber-100/75">
            Pide a los administradores y a los jóvenes que guarden el número de
            la comunidad en su agenda de WhatsApp. Los mensajes de contactos
            guardados tienen menos riesgo de ser marcados como spam.
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        {/* Conexión */}
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  conectado
                    ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                    : "border-gold/30 bg-gold/10 text-gold"
                }`}
              >
                {conectado ? <Wifi size={20} /> : <WifiOff size={20} />}
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                  Conexión de WhatsApp
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className={`badge ${info.badge}`}>{info.label}</span>
                  {status.intentosReconexion > 0 ? (
                    <span>
                      {status.intentosReconexion}{" "}
                      {status.intentosReconexion === 1
                        ? "reintento"
                        : "reintentos"}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => void cargarEstado(true)}
              aria-label="Actualizar estado de WhatsApp"
              title="Actualizar estado"
              disabled={enProceso}
            >
              <RefreshCw
                size={14}
                className={cargando ? "animate-spin-slow" : ""}
              />
            </button>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted">
            {info.descripcion}
          </p>

          {!conectado ? (
            <div className="mt-5">
              {status.estado === "esperando_qr" && status.qrBase64 ? (
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  <div className="relative shrink-0 rounded-2xl border border-line-strong bg-[#f8efdf] p-2.5 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.9)]">
                    <img
                      src={status.qrBase64}
                      alt="Código QR para vincular WhatsApp"
                      className="h-44 w-44 rounded-xl"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 font-display text-base font-semibold text-cream">
                      <QrCode size={17} className="text-gold" /> Escanea el
                      código QR
                    </h3>
                    <ol className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
                      <li>1. Abre WhatsApp en el teléfono de la comunidad.</li>
                      <li>
                        2. Entra en <strong className="text-cream/90">Dispositivos vinculados</strong>{" "}
                        y elige <strong className="text-cream/90">Vincular un dispositivo</strong>.
                      </li>
                      <li>3. Apunta la cámara a este código.</li>
                    </ol>
                    {status.qrActualizadoEn ? (
                      <p className="mt-3 text-xs text-cream/40">
                        Actualizado{" "}
                        {formatFecha(status.qrActualizadoEn, {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-amber-100/70">
                      El código se renueva automáticamente. Si vence, genera uno
                      nuevo con «Reconectar».
                    </p>
                  </div>
                </div>
              ) : status.estado === "conectando" || status.estado === "cerrando" ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-black/15 px-6 py-10 text-center">
                  <Spinner size={26} className="text-gold" />
                  <p className="text-sm text-muted">
                    {status.estado === "conectando"
                      ? "Iniciando conexión. El código QR aparecerá en unos segundos..."
                      : "Cerrando la sesión vinculada..."}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-black/15 px-6 py-9 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                    <Smartphone size={22} />
                  </div>
                  <div>
                    <p className="font-display text-base font-semibold tracking-wide text-cream">
                      WhatsApp está desconectado
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
                      {isAdmin
                        ? "Genera un código QR e inicia sesión desde el teléfono de la comunidad para vincular el número."
                        : "Pide a un administrador que vincule el número desde su cuenta."}
                    </p>
                  </div>
                  {isAdmin ? (
                    <button
                      type="button"
                      className="btn btn-gold mt-1"
                      onClick={onConectar}
                      disabled={enProceso}
                    >
                      {accion === "conectar" ? (
                        <Loader2 size={16} className="animate-spin-slow" />
                      ) : (
                        <Power size={16} />
                      )}
                      Conectar WhatsApp
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400" />
                  </span>
                  <div>
                    <p className="font-medium text-cream">
                      {status.nombre || "Número vinculado"}
                    </p>
                    <p className="text-xs text-muted">
                      {telefonoLegible ? `${telefonoLegible} · ` : ""}
                      {status.conectadoEn
                        ? `Conectado ${formatFecha(status.conectadoEn)}`
                        : "Sesión activa"}
                    </p>
                  </div>
                </div>
                <span className="badge badge-green">
                  <Check size={11} /> Listo para enviar
                </span>
              </div>
            </div>
          )}

          {status.ultimoError && !conectado ? (
            <p
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              {status.ultimoError}
            </p>
          ) : null}

          {isAdmin ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {!conectado && status.estado !== "conectando" ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onReconectar}
                  disabled={enProceso}
                >
                  {accion === "reconectar" ? (
                    <Loader2 size={15} className="animate-spin-slow" />
                  ) : (
                    <RotateCcw size={15} />
                  )}
                  {status.estado === "esperando_qr"
                    ? "Generar nuevo QR"
                    : "Reconectar"}
                </button>
              ) : null}
              {conectado ? (
                <>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={onReconectar}
                    disabled={enProceso}
                  >
                    {accion === "reconectar" ? (
                      <Loader2 size={15} className="animate-spin-slow" />
                    ) : (
                      <RotateCcw size={15} />
                    )}
                    Reconectar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirmar("cerrar")}
                    disabled={enProceso}
                  >
                    {accion === "cerrar" ? (
                      <Loader2 size={15} className="animate-spin-slow" />
                    ) : (
                      <LogOut size={15} />
                    )}
                    Cerrar sesión
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setConfirmar("reset")}
                disabled={enProceso}
              >
                {accion === "reset" ? (
                  <Loader2 size={15} className="animate-spin-slow" />
                ) : (
                  <RotateCcw size={15} />
                )}
                Reiniciar vinculación
              </button>
            </div>
          ) : (
            <p className="mt-4 text-xs text-muted">
              Solo un administrador puede conectar, cerrar sesión o reiniciar la
              vinculación de WhatsApp. Puedes consultar el estado y los grupos.
            </p>
          )}

          {isAdmin && conectado ? (
            <form
              onSubmit={enviarPrueba}
              className="mt-6 border-t border-line pt-5"
            >
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                <Send size={14} /> Enviar mensaje de prueba
              </h3>
              <p className="mt-1.5 text-xs text-muted">
                Verifica que la conexión funciona enviando un mensaje a tu
                propio número.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
                <div>
                  <label className="field-label" htmlFor="wa-tel-prueba">
                    Número de teléfono
                  </label>
                  <input
                    id="wa-tel-prueba"
                    type="tel"
                    inputMode="tel"
                    className="field-input"
                    value={telefonoPrueba}
                    onChange={(e) => setTelefonoPrueba(e.target.value)}
                    placeholder="Ej. 75879070"
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="wa-msg-prueba">
                    Mensaje (opcional)
                  </label>
                  <input
                    id="wa-msg-prueba"
                    className="field-input"
                    value={mensajePrueba}
                    onChange={(e) => setMensajePrueba(e.target.value)}
                    maxLength={500}
                    placeholder="Hola, esta es una prueba de Dynameis."
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-wa"
                  disabled={enviandoPrueba || !telefonoPrueba.trim()}
                >
                  {enviandoPrueba ? (
                    <Loader2 size={15} className="animate-spin-slow" />
                  ) : (
                    <Send size={15} />
                  )}
                  Enviar prueba
                </button>
              </div>
            </form>
          ) : null}
        </section>

        {/* Pablo */}
        <section className="panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                <Bot size={20} />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                  Pablo
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Asistente exclusivo por WhatsApp
                </p>
              </div>
            </div>
            <span className="badge badge-green">
              <MessageCircle size={11} /> Solo WhatsApp
            </span>
          </div>

          {pabloError && !pablo ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              {pabloError}
              <button
                type="button"
                className="ml-2 underline underline-offset-2"
                onClick={() => void cargarPablo()}
              >
                Reintentar
              </button>
            </div>
          ) : pablo ? (
            <>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {pablo.mensaje}
              </p>

              <dl className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-line/70 bg-black/15 px-3 py-2.5">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                    Canal
                  </dt>
                  <dd className="mt-0.5 text-sm text-cream/90">{pablo.canal}</dd>
                </div>
                <div className="rounded-xl border border-line/70 bg-black/15 px-3 py-2.5">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                    Motor
                  </dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-sm text-cream/90">
                    <Sparkles size={13} className="text-gold" />
                    {pablo.groq_configurado ? pablo.modelo : "Reglas locales"}
                  </dd>
                </div>
                <div className="rounded-xl border border-line/70 bg-black/15 px-3 py-2.5 sm:col-span-2">
                  <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                    Números autorizados ({pablo.total_numeros_autorizados})
                  </dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {pablo.numeros_autorizados.length > 0 ? (
                      pablo.numeros_autorizados.map((n) => (
                        <span key={n} className="badge badge-gold">
                          {n}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-muted">
                        Ninguno configurado (variable PABLO_NUMEROS_AUTORIZADOS).
                      </span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-xl border border-line/70 bg-black/15 p-3.5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-cream/60">
                  <Lock size={13} className="text-gold" /> Datos protegidos
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pablo.datos_privados_protegidos.map((d) => (
                    <span key={d} className="badge badge-muted">
                      {d}
                    </span>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">
                  {pablo.alcance} Ignora grupos, mensajes antiguos y mensajes
                  propios.
                </p>
              </div>

              {isAdmin ? (
                <div className="mt-5 border-t border-line pt-5">
                  <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                    <ShieldCheck size={14} /> Simulador de prueba
                  </h3>
                  <p className="mt-1.5 text-xs text-muted">
                    Prueba cómo respondería Pablo a un mensaje de WhatsApp. Es
                    una herramienta de verificación solo para administradores;
                    Pablo no tiene chat web para los demás usuarios.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {SUGERENCIAS_PABLO.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="rounded-full border border-line bg-black/15 px-2.5 py-1 text-[0.7rem] text-cream/70 transition hover:border-line-strong hover:text-cream"
                        onClick={() => void probarPablo(s)}
                        disabled={pabloCargando}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  <form
                    className="mt-3 space-y-2.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void probarPablo();
                    }}
                  >
                    <label className="sr-only" htmlFor="pablo-texto">
                      Mensaje para Pablo
                    </label>
                    <textarea
                      id="pablo-texto"
                      className="field-textarea"
                      rows={2}
                      value={pabloTexto}
                      onChange={(e) => setPabloTexto(e.target.value)}
                      maxLength={1000}
                      placeholder="Ej. ¿Qué cumpleaños hay este mes?"
                    />
                    <button
                      type="submit"
                      className="btn btn-gold w-full"
                      disabled={pabloCargando || !pabloTexto.trim()}
                    >
                      {pabloCargando ? (
                        <Loader2 size={15} className="animate-spin-slow" />
                      ) : (
                        <Send size={15} />
                      )}
                      Probar respuesta de Pablo
                    </button>
                  </form>

                  {pabloErrorPrueba ? (
                    <p
                      role="alert"
                      className="mt-3 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
                    >
                      {pabloErrorPrueba}
                    </p>
                  ) : null}

                  {pabloCargando ? (
                    <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                      <Spinner size={14} /> Pablo está pensando...
                    </p>
                  ) : pabloRespuesta ? (
                    <div className="mt-3 rounded-xl border border-line-strong bg-black/25 p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-gold/80">
                          Respuesta de Pablo
                        </span>
                        <span className={`badge ${fuenteBadge(pabloRespuesta.fuente)}`}>
                          {fuenteLabel(pabloRespuesta.fuente)}
                        </span>
                      </div>
                      <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-cream/90">
                        {pabloRespuesta.respuesta}
                      </pre>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-4 text-xs text-muted">
                  El simulador de prueba está reservado para administradores.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted">
              <Spinner size={14} /> Cargando estado de Pablo...
            </p>
          )}
        </section>
      </div>

      {/* Grupos */}
      <section className="panel mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide text-cream">
              <Users size={18} className="text-gold" /> Grupos de WhatsApp
            </h2>
            <p className="mt-1 text-sm text-muted">
              Grupos donde participa el número conectado. Puedes usarlos como
              destino al enviar un comunicado.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void cargarGrupos()}
            disabled={!conectado || !canWrite || cargandoGrupos}
          >
            <RefreshCw
              size={15}
              className={cargandoGrupos ? "animate-spin-slow" : ""}
            />
            Actualizar grupos
          </button>
        </div>

        <div className="mt-4">
          {!conectado ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              Conecta WhatsApp para listar los grupos disponibles.
            </p>
          ) : gruposError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
            >
              {gruposError}
            </div>
          ) : cargandoGrupos && (!grupos || grupos.length === 0) ? (
            <p className="flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-6 text-sm text-muted">
              <Spinner size={16} /> Obteniendo grupos de WhatsApp...
            </p>
          ) : !grupos ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              Pulsa «Actualizar grupos» para consultar los grupos del número
              conectado.
            </p>
          ) : grupos.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              El número conectado no participa en ningún grupo.
            </p>
          ) : (
            <div className="table-wrap rounded-xl border border-line/70">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Participantes</th>
                  </tr>
                </thead>
                <tbody>
                  {grupos.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <p className="font-medium text-cream">{g.nombre}</p>
                        <p className="mt-0.5 font-mono text-[0.68rem] text-cream/35">
                          {g.id}
                        </p>
                      </td>
                      <td className="whitespace-nowrap text-cream/75">
                        {g.participantes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmar === "cerrar"}
        title="Cerrar sesión de WhatsApp"
        message="Se cerrará la sesión del número vinculado. Los comunicados dejarán de enviarse hasta que vuelvas a escanear un código QR. ¿Deseas continuar?"
        confirmLabel="Cerrar sesión"
        loading={accion === "cerrar"}
        onConfirm={() => void onCerrarSesion()}
        onClose={() => setConfirmar(null)}
      />

      <ConfirmDialog
        open={confirmar === "reset"}
        title="Reiniciar vinculación"
        message="Se borrarán las credenciales locales de WhatsApp y se iniciará una vinculación desde cero con un nuevo código QR. ¿Deseas continuar?"
        confirmLabel="Reiniciar vinculación"
        loading={accion === "reset"}
        onConfirm={() => void onReset()}
        onClose={() => setConfirmar(null)}
      />
    </div>
  );
}
