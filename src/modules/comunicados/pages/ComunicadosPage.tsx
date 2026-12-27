import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  ChevronLeft,
  ChevronRight,
  History,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { formatFecha } from "../../../utils/format";
import { comunicadosService } from "../services/comunicadosService";
import type {
  Comunicado,
  ComunicadoEnvio,
  ComunicadosPagina,
  DestinoEnvio,
} from "../interfaces/comunicado.interface";
import { ComunicadoCard } from "../components/ComunicadoCard";
import { ComunicadoEditorModal } from "../components/ComunicadoEditorModal";
import { ComunicadoImagenModal } from "../components/ComunicadoImagenModal";
import { EnviarComunicadoModal } from "../components/EnviarComunicadoModal";
import { EnvioDetalleModal } from "../components/EnvioDetalleModal";

type Tab = "comunicados" | "envios";

const ACTIVOS = new Set(["pendiente", "en_progreso"]);

function etiquetaEnvio(estado: string): string {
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
    default:
      return estado.replace(/_/g, " ");
  }
}

function claseEnvio(estado: string): string {
  if (estado === "completado") return "badge-green";
  if (estado === "fallido") return "badge-red";
  if (ACTIVOS.has(estado)) return "badge-amber";
  return "badge-muted";
}

function destinoEnvio(envio: ComunicadoEnvio): string {
  const destino: DestinoEnvio = envio.destino;
  if (destino === "grupo") return `Grupo · ${envio.grupo_nombre || envio.grupo_jid || ""}`;
  if (destino === "prueba") return `Prueba · ${envio.telefono_prueba ?? ""}`;
  return "Jóvenes seleccionados";
}

export default function ComunicadosPage() {
  const { canWrite } = useAuth();
  const { lastDataChange, lastProgress } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<Tab>("comunicados");

  const [pagina, setPagina] = useState<ComunicadosPagina | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [refrescando, setRefrescando] = useState(false);

  const [envios, setEnvios] = useState<ComunicadoEnvio[]>([]);
  const [cargandoEnvios, setCargandoEnvios] = useState(true);
  const [errorEnvios, setErrorEnvios] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editando, setEditando] = useState<Comunicado | null>(null);
  const [verImagen, setVerImagen] = useState<Comunicado | null>(null);
  const [enviar, setEnviar] = useState<Comunicado | null>(null);
  const [envioDetalleId, setEnvioDetalleId] = useState<number | null>(null);
  const [porEliminar, setPorEliminar] = useState<Comunicado | null>(null);
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (searchParams.get("nuevo") === "1" && canWrite) {
      navigate("/comunicados/nuevo", { replace: true });
    }
  }, [searchParams, setSearchParams, canWrite, navigate]);

  useEffect(() => {
    const envioParam = searchParams.get("envio");
    if (!envioParam) return;
    const envioId = Number(envioParam);
    if (!Number.isFinite(envioId) || envioId <= 0) return;
    setTab("envios");
    setEnvioDetalleId(envioId);
    const next = new URLSearchParams(searchParams);
    next.delete("envio");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const cargarComunicados = useCallback(
    async (silencioso = false) => {
      if (silencioso) setRefrescando(true);
      else setCargando(true);
      setError(null);
      try {
        const data = await comunicadosService.listar({
          search: search || undefined,
          page,
          limit: 9,
        });
        setPagina(data);
      } catch (err) {
        setError(
          getApiErrorMessage(err, "No se pudo cargar el historial de comunicados."),
        );
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [search, page],
  );

  const cargarEnvios = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargandoEnvios(true);
    setErrorEnvios(null);
    try {
      const data = await comunicadosService.listarEnvios({ limit: 30 });
      setEnvios(data);
    } catch (err) {
      if (!silencioso) {
        setErrorEnvios(
          getApiErrorMessage(err, "No se pudo cargar el historial de envíos."),
        );
      }
    } finally {
      setCargandoEnvios(false);
    }
  }, []);

  useEffect(() => {
    void cargarComunicados();
  }, [cargarComunicados]);

  useEffect(() => {
    void cargarEnvios();
  }, [cargarEnvios]);

  // Actualización en vivo por Socket.IO.
  useEffect(() => {
    if (!lastDataChange) return;
    if (
      lastDataChange.entity === "comunicado" ||
      lastDataChange.entity === "comunicado_envio" ||
      lastDataChange.entity === "joven"
    ) {
      void cargarComunicados(true);
      void cargarEnvios(true);
    }
  }, [lastDataChange, cargarComunicados, cargarEnvios]);

  const ultimoProgreso = useRef<string>("");
  useEffect(() => {
    if (!lastProgress) return;
    const firma = `${lastProgress.envio_id}:${lastProgress.enviados}:${lastProgress.fallidos}:${lastProgress.estado}`;
    if (firma === ultimoProgreso.current) return;
    ultimoProgreso.current = firma;
    void cargarEnvios(true);
  }, [lastProgress, cargarEnvios]);

  const abrirNuevo = () => {
    navigate("/comunicados/nuevo");
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await comunicadosService.eliminar(porEliminar.id);
      toast.success("Comunicado eliminado correctamente.");
      setPorEliminar(null);
      void cargarComunicados(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "No se pudo eliminar el comunicado."));
    } finally {
      setEliminando(false);
    }
  };

  const items = pagina?.data ?? [];
  const total = pagina?.total ?? 0;
  const totalPages = pagina?.totalPages ?? 1;

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Comunicación"
        title="Comunicados"
        subtitle="Crea afiches oficiales con la identidad de la Sociedad de Jóvenes, compártelos como imagen y envíalos por WhatsApp."
        actions={
          <>
            {refrescando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <RefreshCw size={13} className="animate-spin-slow" /> Actualizando
              </span>
            ) : null}
            {canWrite ? (
              <button type="button" className="btn btn-gold" onClick={abrirNuevo}>
                <Plus size={15} /> Nuevo comunicado
              </button>
            ) : null}
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl border border-line bg-black/20 p-1"
          role="tablist"
          aria-label="Secciones de comunicados"
        >
          <button
            type="button"
            role="tab"
            id="tab-comunicados"
            aria-selected={tab === "comunicados"}
            aria-controls="panel-comunicados"
            onClick={() => setTab("comunicados")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              tab === "comunicados"
                ? "bg-gold/15 text-gold-light"
                : "text-cream/60 hover:text-cream"
            }`}
          >
            <Megaphone size={15} /> Comunicados
            <span className="rounded-full bg-black/30 px-1.5 text-[0.66rem] text-cream/60">
              {total}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-envios"
            aria-selected={tab === "envios"}
            aria-controls="panel-envios"
            onClick={() => setTab("envios")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              tab === "envios"
                ? "bg-gold/15 text-gold-light"
                : "text-cream/60 hover:text-cream"
            }`}
          >
            <History size={15} /> Envíos
            <span className="rounded-full bg-black/30 px-1.5 text-[0.66rem] text-cream/60">
              {envios.length}
            </span>
          </button>
        </div>

        {tab === "comunicados" ? (
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
            />
            <label className="sr-only" htmlFor="com-search">
              Buscar comunicados
            </label>
            <input
              id="com-search"
              type="search"
              className="field-input pl-9 pr-9"
              placeholder="Buscar por título, motivo o lugar..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-cream/40 hover:bg-white/5 hover:text-cream"
                aria-label="Limpiar búsqueda"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {tab === "comunicados" ? (
        <div
          id="panel-comunicados"
          role="tabpanel"
          aria-labelledby="tab-comunicados"
        >
          {cargando && !pagina ? (
            <LoadingState label="Cargando comunicados..." />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => void cargarComunicados()}
            />
          ) : items.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<Megaphone size={21} />}
                title={
                  search
                    ? "Sin resultados para esta búsqueda"
                    : "Aún no hay comunicados"
                }
                description={
                  search
                    ? "Prueba con otro título, motivo o lugar."
                    : "Crea el primer comunicado: escribe tu idea o redáctalo manualmente, revisa el afiche y elige a qué jóvenes enviarlo. Los participantes en el afiche son opcionales."
                }
                action={
                  search ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSearchInput("")}
                    >
                      Limpiar búsqueda
                    </button>
                  ) : canWrite ? (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={abrirNuevo}
                    >
                      <Plus size={14} /> Crear comunicado
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((c) => (
                  <ComunicadoCard
                    key={c.id}
                    comunicado={c}
                    canWrite={canWrite}
                    onVer={setVerImagen}
                    onEditar={(com) => {
                      setEditando(com);
                      setEditorOpen(true);
                    }}
                    onEnviar={setEnviar}
                    onEliminar={setPorEliminar}
                  />
                ))}
              </div>

              <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-xs text-muted">
                  Página {pagina?.page ?? page} de {totalPages} · {total}{" "}
                  comunicados
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    <ChevronLeft size={14} /> Anterior
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                  >
                    Siguiente <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div id="panel-envios" role="tabpanel" aria-labelledby="tab-envios">
          {cargandoEnvios && envios.length === 0 ? (
            <LoadingState label="Cargando envíos..." />
          ) : errorEnvios ? (
            <ErrorState
              message={errorEnvios}
              onRetry={() => void cargarEnvios()}
            />
          ) : envios.length === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<Send size={21} />}
                title="Todavía no se ha enviado ningún comunicado"
                description="Cuando envíes un comunicado por WhatsApp verás aquí el progreso, los destinos y la opción de reintentar los fallidos."
                action={
                  canWrite ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={abrirNuevo}
                    >
                      <Plus size={14} /> Crear comunicado
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <div className="space-y-3">
              {envios.map((e) => {
                const procesados = e.enviados + e.fallidos;
                const pct =
                  e.total > 0 ? Math.round((procesados / e.total) * 100) : 0;
                const activo = ACTIVOS.has(e.estado);
                return (
                  <article key={e.id} className="panel p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-display text-base font-semibold tracking-wide text-cream">
                            {e.comunicado?.titulo ??
                              `Comunicado #${e.id_comunicado}`}
                          </h3>
                          <span className={`badge ${claseEnvio(e.estado)}`}>
                            {activo ? (
                              <RefreshCw
                                size={11}
                                className="animate-spin-slow"
                              />
                            ) : null}
                            {etiquetaEnvio(e.estado)}
                          </span>
                          <span className="badge badge-muted">
                            Envío #{e.id}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-muted">
                          {destinoEnvio(e)} · {formatFecha(e.created_at)}
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-2 w-full max-w-sm overflow-hidden rounded-full border border-line/60 bg-black/30">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-gold-light via-gold to-gold-deep transition-[width] duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-xs text-cream/70">
                            {procesados}/{e.total}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                          <span className="text-emerald-200/85">
                            {e.enviados} enviados
                          </span>
                          <span className="text-red-200/85">
                            {e.fallidos} fallidos
                          </span>
                          <span className="text-cream/50">
                            {e.pendientes} pendientes
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost shrink-0"
                        onClick={() => setEnvioDetalleId(e.id)}
                      >
                        Ver detalle <ChevronRight size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ComunicadoEditorModal
        open={editorOpen}
        comunicado={editando}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setTab("comunicados");
          void cargarComunicados(true);
          void cargarEnvios(true);
        }}
      />

      <ComunicadoImagenModal
        comunicado={verImagen}
        onClose={() => setVerImagen(null)}
      />

      <EnviarComunicadoModal
        open={Boolean(enviar)}
        comunicado={enviar}
        onClose={() => setEnviar(null)}
        onSent={(envio) => {
          setTab("envios");
          void cargarEnvios(true);
          setEnvioDetalleId(envio.id);
        }}
      />

      <EnvioDetalleModal
        envioId={envioDetalleId}
        canWrite={canWrite}
        onClose={() => setEnvioDetalleId(null)}
        onChanged={() => void cargarEnvios(true)}
      />

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title="Eliminar comunicado"
        message={`¿Seguro que deseas eliminar «${
          porEliminar?.titulo ?? "este comunicado"
        }»? El historial de envíos ya realizados se conservará, pero el comunicado dejará de aparecer.`}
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
