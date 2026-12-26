import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Smartphone,
  Users,
  XCircle,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { useSocket } from "../../../context/SocketContext";
import { getApiErrorMessage } from "../../../api/http";
import { formatFecha } from "../../../utils/format";
import { comunicadosService } from "../services/comunicadosService";
import type {
  ComunicadoEnvio,
  DestinoEnvio,
  EnvioDestino,
} from "../interfaces/comunicado.interface";

interface EnvioDetalleModalProps {
  envioId: number | null;
  canWrite: boolean;
  onClose: () => void;
  onChanged: () => void;
}

function etiquetaEstado(estado: string): string {
  switch (estado) {
    case "completado":
      return "Completado";
    case "fallido":
      return "Fallido";
    case "en_progreso":
      return "En progreso";
    case "pendiente":
      return "Pendiente";
    case "parcial":
      return "Parcial";
    case "enviado":
      return "Enviado";
    case "omitido":
      return "Omitido";
    default:
      return estado.replace(/_/g, " ");
  }
}

function claseEstado(estado: string): string {
  switch (estado) {
    case "completado":
    case "enviado":
      return "badge-green";
    case "fallido":
      return "badge-red";
    case "en_progreso":
    case "pendiente":
      return "badge-amber";
    default:
      return "badge-muted";
  }
}

function IconoDestino({ destino }: { destino: DestinoEnvio }) {
  if (destino === "grupo") return <MessageCircle size={15} />;
  if (destino === "prueba") return <Smartphone size={15} />;
  return <Users size={15} />;
}

function etiquetaDestino(envio: ComunicadoEnvio): string {
  if (envio.destino === "grupo") {
    return envio.grupo_nombre || "Grupo de WhatsApp";
  }
  if (envio.destino === "prueba") {
    return `Prueba · ${envio.telefono_prueba ?? ""}`.trim();
  }
  return "Jóvenes seleccionados";
}

function IconoEstadoDestino({ estado }: { estado: string }) {
  if (estado === "enviado" || estado === "completado") {
    return <CheckCircle2 size={15} className="shrink-0 text-emerald-300" />;
  }
  if (estado === "fallido") {
    return <XCircle size={15} className="shrink-0 text-red-300" />;
  }
  if (estado === "en_progreso") {
    return <Loader2 size={15} className="shrink-0 animate-spin-slow text-gold" />;
  }
  return <Clock size={15} className="shrink-0 text-gold/60" />;
}

const ESTADOS_ACTIVOS = new Set(["pendiente", "en_progreso"]);

export function EnvioDetalleModal({
  envioId,
  canWrite,
  onClose,
  onChanged,
}: EnvioDetalleModalProps) {
  const toast = useToast();
  const { lastProgress } = useSocket();
  const [actualId, setActualId] = useState<number | null>(envioId);
  const [envio, setEnvio] = useState<ComunicadoEnvio | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintentando, setReintentando] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    setActualId(envioId);
    setEnvio(null);
    setError(null);
  }, [envioId]);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (actualId === null) return;
      const mySeq = ++seq.current;
      if (!silencioso) setCargando(true);
      try {
        const data = await comunicadosService.obtenerEnvio(actualId);
        if (mySeq !== seq.current) return;
        setEnvio(data);
        setError(null);
      } catch (err) {
        if (mySeq !== seq.current) return;
        if (!silencioso) {
          setError(
            getApiErrorMessage(err, "No se pudo cargar el detalle del envío."),
          );
        }
      } finally {
        if (mySeq === seq.current) setCargando(false);
      }
    },
    [actualId],
  );

  useEffect(() => {
    if (actualId === null) return;
    void cargar();
  }, [actualId, cargar]);

  // Progreso en tiempo real vía Socket.IO.
  useEffect(() => {
    if (!lastProgress || actualId === null) return;
    if (lastProgress.envio_id !== actualId) return;
    setEnvio((prev) =>
      prev
        ? {
            ...prev,
            estado: lastProgress.estado,
            total: lastProgress.total,
            enviados: lastProgress.enviados,
            fallidos: lastProgress.fallidos,
            pendientes: lastProgress.pendientes,
          }
        : prev,
    );
    if (!ESTADOS_ACTIVOS.has(lastProgress.estado)) {
      void cargar(true);
      onChanged();
    }
  }, [lastProgress, actualId, cargar, onChanged]);

  // Respaldo por sondeo mientras el envío sigue activo.
  useEffect(() => {
    if (!envio || !ESTADOS_ACTIVOS.has(envio.estado)) return;
    const timer = window.setInterval(() => void cargar(true), 4000);
    return () => window.clearInterval(timer);
  }, [envio, cargar]);

  const reintentar = async () => {
    if (!envio) return;
    setReintentando(true);
    try {
      const nuevo = await comunicadosService.reintentar(envio.id);
      toast.success("Reintento encolado para los destinos fallidos.");
      setActualId(nuevo.id);
      onChanged();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo reintentar el envío."),
      );
    } finally {
      setReintentando(false);
    }
  };

  const activo = envio ? ESTADOS_ACTIVOS.has(envio.estado) : false;
  const procesados = envio ? envio.enviados + envio.fallidos : 0;
  const porcentaje =
    envio && envio.total > 0
      ? Math.min(100, Math.round((procesados / envio.total) * 100))
      : 0;
  const tieneFallidos = envio ? envio.fallidos > 0 : false;

  return (
    <Modal
      open={envioId !== null}
      onClose={() => {
        if (!reintentando) onClose();
      }}
      title="Detalle del envío"
      description={
        envio?.comunicado?.titulo
          ? `«${envio.comunicado.titulo}»`
          : "Seguimiento de entrega por WhatsApp"
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void cargar(true)}
            disabled={cargando || reintentando}
          >
            <RefreshCw
              size={15}
              className={cargando ? "animate-spin-slow" : ""}
            /> Actualizar
          </button>
          {canWrite && tieneFallidos && !activo ? (
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => void reintentar()}
              disabled={reintentando}
            >
              {reintentando ? (
                <Loader2 size={16} className="animate-spin-slow" />
              ) : (
                <RotateCcw size={16} />
              )}
              Reintentar fallidos ({envio?.fallidos ?? 0})
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cerrar
          </button>
        </>
      }
    >
      {cargando && !envio ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
          <Spinner size={18} className="text-gold" /> Cargando envío...
        </div>
      ) : error && !envio ? (
        <div
          role="alert"
          className="rounded-xl border border-red-400/35 bg-red-400/10 p-5 text-center"
        >
          <AlertTriangle size={20} className="mx-auto mb-2 text-red-300" />
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm mt-3"
            onClick={() => void cargar()}
          >
            Reintentar carga
          </button>
        </div>
      ) : envio ? (
        <div className="space-y-5">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                Destino
              </p>
              <p className="mt-1 flex items-center gap-2 text-sm text-cream/90">
                <IconoDestino destino={envio.destino} />
                <span className="truncate">{etiquetaDestino(envio)}</span>
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                Estado
              </p>
              <p className="mt-1.5">
                <span className={`badge ${claseEstado(envio.estado)}`}>
                  {activo ? (
                    <Loader2 size={11} className="animate-spin-slow" />
                  ) : null}
                  {etiquetaEstado(envio.estado)}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3">
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                Creado
              </p>
              <p className="mt-1 text-sm text-cream/90">
                {formatFecha(envio.created_at)}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-cream/85">
                Progreso:{" "}
                <strong className="text-gold-light">
                  {procesados} de {envio.total}
                </strong>
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-emerald-200">
                  <Send size={12} /> {envio.enviados} enviados
                </span>
                <span className="inline-flex items-center gap-1 text-red-200">
                  <XCircle size={12} /> {envio.fallidos} fallidos
                </span>
                <span className="inline-flex items-center gap-1 text-cream/55">
                  <Clock size={12} /> {envio.pendientes} pendientes
                </span>
              </div>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full border border-line/70 bg-black/30"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={envio.total}
              aria-valuenow={procesados}
              aria-label="Progreso del envío"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold-light via-gold to-gold-deep transition-[width] duration-500 ease-out"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
            {envio.error ? (
              <p className="mt-2 rounded-lg border border-red-400/30 bg-red-400/[0.08] px-3 py-2 text-xs text-red-200">
                {envio.error}
              </p>
            ) : null}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                Destinatarios
              </p>
              <span className="text-xs text-cream/40">
                {envio.destinos?.length ?? envio.total} registros
              </span>
            </div>
            {envio.destinos && envio.destinos.length > 0 ? (
              <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {envio.destinos.map((d: EnvioDestino) => (
                  <li
                    key={d.id}
                    className="flex items-start gap-2.5 rounded-xl border border-line/60 bg-black/15 px-3 py-2.5"
                  >
                    <span className="mt-0.5">
                      <IconoEstadoDestino estado={d.estado} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="truncate text-sm text-cream/90">
                          {d.nombre}
                        </p>
                        <span className={`badge ${claseEstado(d.estado)}`}>
                          {etiquetaEstado(d.estado)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {d.telefono ? `+${d.telefono}` : d.jid || "Sin número"}
                        {d.enviado_en
                          ? ` · ${formatFecha(d.enviado_en, {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : ""}
                      </p>
                      {d.error ? (
                        <p className="mt-1 text-xs leading-relaxed text-red-200/90">
                          {d.error}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-muted">
                El detalle de destinatarios estará disponible en unos
                instantes.
              </p>
            )}
          </div>

          {activo ? (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Spinner size={13} /> Los envíos se procesan en cola con pausas
              entre cada mensaje. Esta ventana se actualiza automáticamente.
            </p>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
