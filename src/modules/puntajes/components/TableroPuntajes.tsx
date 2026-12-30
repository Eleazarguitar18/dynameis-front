import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import {
  CalendarDays,
  ChevronDown,
  Clock,
  Crown,
  History,
  ListChecks,
  Loader2,
  MapPin,
  Medal,
  RefreshCw,
  Sparkles,
  Star,
  Tent,
  TrendingUp,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { SOCKET_URL, getApiErrorMessage } from "../../../api/http";
import { useSocket } from "../../../context/SocketContext";
import type { DataChangedPayload } from "../../../context/SocketContext";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { formatFecha, hoyISO } from "../../../utils/format";
import { calcularPuntosPorLugar } from "../../../utils/puntuacion";
import { puntajesService } from "../services/puntajesService";
import type {
  ActividadTablero,
  CampamentoPublico,
  GrupoTablero,
  TableroPuntajes as TableroData,
} from "../interfaces/tablero.interface";

interface TableroPuntajesProps {
  idCampamentoInicial?: number | null;
  idGrupoResaltado?: number | null;
}

const EVENTOS_TABLERO = ["campamento", "grupo", "actividad", "puntuacion"];

function formatearPuntos(valor: number): string {
  return new Intl.NumberFormat("es-BO", {
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));
}

function rangoFechas(campamento: {
  fecha_inicio: string;
  fecha_fin: string | null;
}): string {
  const inicio = formatFecha(campamento.fecha_inicio);
  if (!campamento.fecha_fin || campamento.fecha_fin === campamento.fecha_inicio) {
    return inicio;
  }
  return `${inicio} → ${formatFecha(campamento.fecha_fin)}`;
}

function estadoCampamento(campamento: {
  fecha_inicio: string;
  fecha_fin: string | null;
}): { label: string; badge: string } {
  const hoy = hoyISO();
  if (campamento.fecha_inicio > hoy) {
    return { label: "Próximo", badge: "badge-blue" };
  }
  if (campamento.fecha_fin && campamento.fecha_fin < hoy) {
    return { label: "Finalizado", badge: "badge-muted" };
  }
  return { label: "En curso", badge: "badge-green" };
}

function iconoPosicion(posicion: number) {
  if (posicion === 1) return Crown;
  if (posicion === 2) return Medal;
  if (posicion === 3) return Star;
  return null;
}

function etiquetaGenero(genero: string): string {
  if (genero === "M") return "M";
  if (genero === "F") return "F";
  return genero || "—";
}

function TarjetaGrupo({
  grupo,
  maxPuntos,
  esMiGrupo,
}: {
  grupo: GrupoTablero;
  maxPuntos: number;
  esMiGrupo: boolean;
}) {
  const color = grupo.color_hex || "#e9c67c";
  const Icono = iconoPosicion(grupo.posicion);
  const pct = Math.max(
    grupo.puntos_total > 0 ? 4 : 0,
    Math.min(
      100,
      Math.round((Math.max(0, grupo.puntos_total) / maxPuntos) * 100),
    ),
  );
  const clasePosicion =
    grupo.posicion === 1
      ? "border-gold/50 bg-gold/[0.14] text-gold"
      : grupo.posicion === 2
        ? "border-cream/30 bg-black/15 text-cream/85"
        : grupo.posicion === 3
          ? "border-gold/30 bg-gold/[0.07] text-gold-light"
          : "border-line bg-black/20 text-cream/60";

  return (
    <article
      className={`panel overflow-hidden transition-colors ${
        esMiGrupo ? "ring-2 ring-gold/60" : ""
      }`}
      style={
        esMiGrupo
          ? { borderColor: `${color}cc` }
          : undefined
      }
    >
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 sm:p-4 [&::-webkit-details-marker]:hidden">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-semibold ${clasePosicion}`}
            aria-label={`Posición ${grupo.posicion}`}
          >
            {Icono ? <Icono size={18} /> : `#${grupo.posicion}`}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                  style={{ backgroundColor: color }}
                />
                <h3 className="truncate font-display text-base font-semibold tracking-wide text-cream sm:text-lg">
                  {grupo.nombre}
                </h3>
                {esMiGrupo ? (
                  <span className="badge badge-gold">
                    <Sparkles size={11} /> Tu grupo
                  </span>
                ) : null}
              </div>
              <span className="shrink-0 text-right">
                <span className="font-display text-xl font-bold text-gold-light sm:text-2xl">
                  {formatearPuntos(grupo.puntos_total)}
                </span>
                <span className="ml-1 text-[0.68rem] text-cream/45">pts</span>
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-line/50 bg-black/30">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${color}dd, ${color}66)`,
                }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.7rem] text-cream/55">
                <Users size={12} className="mr-1 inline align-[-2px]" />
                {grupo.total_integrantes} integrante
                {grupo.total_integrantes === 1 ? "" : "s"}
                <span className="mx-1.5 text-cream/25">·</span>
                {grupo.puntos_por_actividad.length} actividad
                {grupo.puntos_por_actividad.length === 1 ? "" : "es"} con
                puntos
              </p>
              <span className="inline-flex items-center gap-1 text-[0.68rem] font-medium text-gold/80">
                Ver detalle
                <ChevronDown
                  size={13}
                  className="transition-transform duration-200 group-open:rotate-180"
                />
              </span>
            </div>
          </div>
        </summary>

        <div className="border-t border-line/60 bg-black/15 px-3.5 py-4 sm:px-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                Integrantes
              </p>
              {grupo.integrantes.length === 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Este grupo aún no tiene integrantes asignados.
                </p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {grupo.integrantes.map((integrante) => (
                    <li
                      key={integrante.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-black/20 px-2.5 py-1 text-xs text-cream/85"
                    >
                      <span>{integrante.nombre}</span>
                      <span className="text-[0.65rem] text-cream/45">
                        {integrante.edad !== null
                          ? `${integrante.edad}a`
                          : "—"}
                        {" · "}
                        {etiquetaGenero(integrante.genero)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                Puntos por actividad
              </p>
              {grupo.puntos_por_actividad.length === 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Todavía no tiene puntos registrados.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {grupo.puntos_por_actividad.map((item) => (
                    <li
                      key={`${item.id_actividad ?? "general"}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-black/15 px-2.5 py-1.5 text-xs"
                    >
                      <span className="min-w-0 truncate text-cream/80">
                        {item.actividad_nombre}
                      </span>
                      <span
                        className={`shrink-0 font-semibold ${
                          item.puntos < 0 ? "text-red-300" : "text-gold-light"
                        }`}
                      >
                        {item.puntos > 0 ? "+" : ""}
                        {formatearPuntos(item.puntos)} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </details>
    </article>
  );
}

function TarjetaActividad({ actividad }: { actividad: ActividadTablero }) {
  const esNegativo = actividad.puntos_base < 0;
  return (
    <article className="panel flex flex-col p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {actividad.categoria ? (
            <span className="badge badge-muted">{actividad.categoria}</span>
          ) : null}
          <h3 className="mt-2 font-display text-base font-semibold leading-snug tracking-wide text-cream">
            {actividad.nombre}
          </h3>
        </div>
        <span
          className={`badge shrink-0 ${
            esNegativo ? "badge-red" : "badge-gold"
          }`}
          title="Puntos del 1.er lugar"
        >
          <Star size={11} />
          {esNegativo ? "" : "+"}
          {formatearPuntos(actividad.puntos_base)} pts
        </span>
      </div>
      {actividad.descripcion ? (
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">
          {actividad.descripcion}
        </p>
      ) : null}

      {actividad.puntos_base > 0 ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.68rem] text-cream/45">
          <span className="font-medium text-cream/60">Escala por lugar:</span>
          {[1, 2, 3, 4].map((lugar) => (
            <span key={lugar}>
              {lugar}.º{" "}
              {formatearPuntos(
                calcularPuntosPorLugar(
                  actividad.puntos_base,
                  actividad.porcentaje_reduccion ?? 50,
                  lugar,
                ),
              )}
            </span>
          ))}
          <span>…</span>
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-2 border-t border-line/50 pt-3 text-[0.7rem] text-cream/55">
        <TrendingUp size={13} className="shrink-0 text-gold/80" />
        <span>
          {formatearPuntos(actividad.total_otorgado)} pts repartidos
          <span className="mx-1.5 text-cream/25">·</span>
          {actividad.veces_puntuada} puntaje
          {actividad.veces_puntuada === 1 ? "" : "s"}
        </span>
      </div>

      {actividad.puntuaciones.length > 0 ? (
        <ul className="mt-2.5 space-y-1.5">
          {actividad.puntuaciones.map((puntuacion, indice) => (
            <li
              key={`${puntuacion.id_grupo}-${indice}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-line/50 bg-black/15 px-2.5 py-1.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full border border-white/20"
                  style={{
                    backgroundColor: puntuacion.grupo_color || "#e9c67c",
                  }}
                />
                <span className="truncate text-cream/80">
                  {puntuacion.grupo_nombre}
                </span>
              </span>
              <span
                className={`shrink-0 font-semibold ${
                  puntuacion.monto < 0 ? "text-red-300" : "text-gold-light"
                }`}
              >
                {puntuacion.monto > 0 ? "+" : ""}
                {formatearPuntos(puntuacion.monto)} pts
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2.5 rounded-lg border border-dashed border-line/60 px-2.5 py-2 text-xs text-muted">
          Aún no se han registrado puntajes en esta actividad.
        </p>
      )}
    </article>
  );
}

export function TableroPuntajes({
  idCampamentoInicial,
  idGrupoResaltado,
}: TableroPuntajesProps) {
  const { socket: socketContexto, connected: conectadoContexto } = useSocket();
  const [socketPropio, setSocketPropio] = useState<Socket | null>(null);
  const [conectadoPropio, setConectadoPropio] = useState(false);

  const [campamentos, setCampamentos] = useState<CampamentoPublico[]>([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [campamentoId, setCampamentoId] = useState<number | null>(null);
  const [tablero, setTablero] = useState<TableroData | null>(null);
  const [cargando, setCargando] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [verTodosMovimientos, setVerTodosMovimientos] = useState(false);
  const [ultimaCarga, setUltimaCarga] = useState<Date | null>(null);

  const temporizadorRef = useRef<number | null>(null);
  const campamentoInicialAplicadoRef = useRef<number | null>(null);

  const programarRefresco = useCallback(() => {
    if (temporizadorRef.current !== null) {
      window.clearTimeout(temporizadorRef.current);
    }
    temporizadorRef.current = window.setTimeout(() => {
      temporizadorRef.current = null;
      setTick((valor) => valor + 1);
    }, 350);
  }, []);

  useEffect(
    () => () => {
      if (temporizadorRef.current !== null) {
        window.clearTimeout(temporizadorRef.current);
      }
    },
    [],
  );

  // Carga la lista de campamentos públicos disponibles.
  useEffect(() => {
    let activo = true;
    setCargandoLista(true);
    puntajesService
      .campamentosPublicos()
      .then((lista) => {
        if (!activo) return;
        setCampamentos(lista);
        const inicialDisponible =
          idCampamentoInicial &&
          lista.some((c) => c.id === idCampamentoInicial)
            ? idCampamentoInicial
            : null;
        if (inicialDisponible) {
          campamentoInicialAplicadoRef.current = inicialDisponible;
        }
        setCampamentoId((actual) => {
          if (actual && lista.some((c) => c.id === actual)) return actual;
          if (inicialDisponible) return inicialDisponible;
          return lista[0]?.id ?? null;
        });
      })
      .catch((err) => {
        if (!activo) return;
        setError(
          getApiErrorMessage(err, "No se pudieron cargar los campamentos."),
        );
      })
      .finally(() => {
        if (activo) setCargandoLista(false);
      });
    return () => {
      activo = false;
    };
  }, [idCampamentoInicial]);

  // Si llega más tarde el campamento del participante, lo prioriza una vez.
  useEffect(() => {
    if (!idCampamentoInicial) return;
    if (!campamentos.some((c) => c.id === idCampamentoInicial)) return;
    if (campamentoInicialAplicadoRef.current === idCampamentoInicial) return;
    campamentoInicialAplicadoRef.current = idCampamentoInicial;
    setCampamentoId(idCampamentoInicial);
  }, [idCampamentoInicial, campamentos]);

  // Carga el tablero del campamento seleccionado.
  useEffect(() => {
    if (campamentoId === null) {
      setTablero(null);
      setCargando(false);
      return;
    }
    let activo = true;
    const esOtroCampamento =
      !tablero || tablero.campamento.id !== campamentoId;
    if (esOtroCampamento) setCargando(true);
    else setActualizando(true);
    setError(null);
    puntajesService
      .tablero(campamentoId)
      .then((data) => {
        if (!activo) return;
        setTablero(data);
        setUltimaCarga(new Date());
      })
      .catch((err) => {
        if (!activo) return;
        setError(
          getApiErrorMessage(err, "No se pudo cargar el tablero de puntajes."),
        );
      })
      .finally(() => {
        if (!activo) return;
        setCargando(false);
        setActualizando(false);
      });
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campamentoId, tick]);

  // Socket propio para la vista pública (sin sesión iniciada).
  useEffect(() => {
    if (socketContexto) return;
    const nuevo = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1500,
    });
    setSocketPropio(nuevo);
    const onConnect = () => setConectadoPropio(true);
    const onDisconnect = () => setConectadoPropio(false);
    nuevo.on("connect", onConnect);
    nuevo.on("disconnect", onDisconnect);
    if (nuevo.connected) setConectadoPropio(true);
    return () => {
      nuevo.off("connect", onConnect);
      nuevo.off("disconnect", onDisconnect);
      nuevo.disconnect();
      setSocketPropio(null);
      setConectadoPropio(false);
    };
  }, [socketContexto]);

  const socketActivo = socketContexto ?? socketPropio;
  const conectado = socketContexto ? conectadoContexto : conectadoPropio;

  useEffect(() => {
    if (!socketActivo) return;
    const onData = (payload: DataChangedPayload) => {
      if (!EVENTOS_TABLERO.includes(payload.entity)) return;
      programarRefresco();
    };
    socketActivo.on("dataChanged", onData);
    return () => {
      socketActivo.off("dataChanged", onData);
    };
  }, [socketActivo, programarRefresco]);

  // Respaldo silencioso por si el socket se cae.
  useEffect(() => {
    if (campamentoId === null) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setTick((valor) => valor + 1);
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [campamentoId]);

  const recargar = () => {
    setActualizando(true);
    setTick((valor) => valor + 1);
  };

  const seleccionarCampamento = (id: number) => {
    if (id === campamentoId) return;
    setVerTodosMovimientos(false);
    setCampamentoId(id);
  };

  const grupos = useMemo(() => tablero?.grupos ?? [], [tablero]);
  const actividades = useMemo(() => tablero?.actividades ?? [], [tablero]);
  const puntuaciones = useMemo(() => tablero?.puntuaciones ?? [], [tablero]);
  const movimientosVisibles = verTodosMovimientos
    ? puntuaciones
    : puntuaciones.slice(0, 8);

  const maxPuntos = useMemo(() => {
    const maximo = Math.max(
      0,
      ...grupos.map((grupo) => Number(grupo.puntos_total || 0)),
    );
    return Math.max(1, maximo);
  }, [grupos]);

  const estado = tablero ? estadoCampamento(tablero.campamento) : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Selector y estado en vivo */}
      <section className="panel p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full min-w-0 lg:max-w-md">
            <label className="field-label" htmlFor="tablero-campamento">
              Campamento
            </label>
            {cargandoLista ? (
              <div className="skeleton h-[42px] w-full" />
            ) : (
              <select
                id="tablero-campamento"
                className="field-select"
                value={campamentoId ?? ""}
                onChange={(e) =>
                  seleccionarCampamento(Number(e.target.value))
                }
                disabled={campamentos.length === 0}
              >
                {campamentos.length === 0 ? (
                  <option value="">Sin campamentos activos</option>
                ) : null}
                {campamentos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {formatFecha(c.fecha_inicio)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`badge ${conectado ? "badge-green" : "badge-muted"}`}
              title={
                conectado
                  ? "Los puntajes se actualizan automáticamente en tiempo real"
                  : "Reconectando en tiempo real..."
              }
            >
              {conectado ? (
                <>
                  <Wifi size={12} /> En vivo
                </>
              ) : (
                <>
                  <WifiOff size={12} /> Reconectando
                </>
              )}
            </span>
            {actualizando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <Loader2 size={13} className="animate-spin-slow" />{" "}
                Actualizando
              </span>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={recargar}
              disabled={campamentoId === null || actualizando}
            >
              <RefreshCw
                size={14}
                className={actualizando ? "animate-spin-slow" : ""}
              />
              Actualizar
            </button>
          </div>
        </div>
        {error && tablero ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
          >
            {error}
          </p>
        ) : null}
      </section>

      {cargandoLista && !tablero ? (
        <LoadingState label="Cargando puntajes en vivo..." />
      ) : campamentos.length === 0 && !cargandoLista ? (
        <div className="panel">
          <EmptyState
            icon={<Trophy size={22} />}
            title="Aún no hay campamentos activos"
            description="Cuando un campamento esté activo, aquí verás la tabla de posiciones de los grupos y el valor de cada actividad en tiempo real."
          />
        </div>
      ) : error && !tablero ? (
        <ErrorState message={error} onRetry={recargar} />
      ) : cargando && !tablero ? (
        <LoadingState label="Cargando puntajes en vivo..." />
      ) : tablero ? (
        <>
          {/* Cabecera del campamento */}
          <section className="panel relative overflow-hidden p-5 sm:p-6">
            <div
              className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-20 blur-3xl"
              style={{ backgroundColor: "#e9c67c" }}
              aria-hidden="true"
            />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                {estado ? (
                  <span className={`badge ${estado.badge}`}>
                    {estado.label}
                  </span>
                ) : null}
                <span className="badge badge-gold">
                  <Sparkles size={11} /> Puntajes en tiempo real
                </span>
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold leading-tight tracking-wide text-cream sm:text-3xl">
                {tablero.campamento.nombre}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-cream/70 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-gold" />
                  {rangoFechas(tablero.campamento)}
                </span>
                {tablero.campamento.lugar ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-gold" />
                    {tablero.campamento.lugar}
                  </span>
                ) : null}
                {ultimaCarga ? (
                  <span className="inline-flex items-center gap-1.5 text-cream/50">
                    <Clock size={13} className="text-gold/70" />
                    Actualizado{" "}
                    {formatFecha(ultimaCarga.toISOString(), {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                ) : null}
              </div>
              {tablero.campamento.descripcion ? (
                <p className="mt-3 max-w-3xl border-t border-line/60 pt-3 text-sm leading-relaxed text-muted">
                  {tablero.campamento.descripcion}
                </p>
              ) : null}
            </div>

            <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-xl border border-gold/25 bg-gold/[0.07] px-3 py-3">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-cream/50">
                  Puntos en juego
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-gold-light">
                  {formatearPuntos(tablero.resumen.total_puntos)}
                </p>
              </div>
              <div className="rounded-xl border border-line/60 bg-black/15 px-3 py-3">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-cream/50">
                  Grupos
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-cream">
                  {tablero.resumen.total_grupos}
                </p>
              </div>
              <div className="rounded-xl border border-line/60 bg-black/15 px-3 py-3">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-cream/50">
                  Participantes
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-cream">
                  {tablero.resumen.total_participantes}
                </p>
              </div>
              <div className="rounded-xl border border-line/60 bg-black/15 px-3 py-3">
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-cream/50">
                  Actividades
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-cream">
                  {tablero.resumen.total_actividades}
                </p>
              </div>
            </div>
          </section>

          {/* Tabla de posiciones */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide text-cream sm:text-xl">
                  <Trophy size={19} className="text-gold" /> Tabla de
                  posiciones
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Puntaje acumulado de cada grupo. Toca un grupo para ver sus
                  integrantes y puntos por actividad.
                </p>
              </div>
              <span className="badge badge-gold">
                {grupos.length} grupo{grupos.length === 1 ? "" : "s"}
              </span>
            </div>

            {grupos.length === 0 ? (
              <div className="panel">
                <EmptyState
                  icon={<Users size={21} />}
                  title="Aún no hay grupos en este campamento"
                  description="Cuando se creen los grupos y se registren los primeros puntajes, aparecerán aquí ordenados por puntaje."
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                {grupos.map((grupo) => (
                  <TarjetaGrupo
                    key={grupo.id}
                    grupo={grupo}
                    maxPuntos={maxPuntos}
                    esMiGrupo={
                      idGrupoResaltado !== null &&
                      idGrupoResaltado !== undefined &&
                      grupo.id === idGrupoResaltado
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {/* Actividades y su valor */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-wide text-cream sm:text-xl">
                  <ListChecks size={19} className="text-gold" /> Actividades y
                  su valor
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Valor base de cada actividad y cuántos puntos ha repartido
                  hasta ahora.
                </p>
              </div>
              <span className="badge badge-muted">
                {actividades.length} actividad
                {actividades.length === 1 ? "" : "es"}
              </span>
            </div>

            {actividades.length === 0 ? (
              <div className="panel">
                <EmptyState
                  icon={<ListChecks size={21} />}
                  title="Aún no hay actividades registradas"
                  description="Las actividades del campamento aparecerán aquí con su puntaje base y los puntos otorgados."
                />
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {actividades.map((actividad) => (
                  <TarjetaActividad key={actividad.id} actividad={actividad} />
                ))}
              </div>
            )}
          </section>

          {/* Últimos puntajes */}
          <section className="panel overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-4 py-4 sm:px-6">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream sm:text-lg">
                  <History size={18} className="text-gold" /> Últimos
                  puntajes
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Movimientos más recientes del campamento.
                </p>
              </div>
              <span className="badge badge-gold">
                {puntuaciones.length} registro
                {puntuaciones.length === 1 ? "" : "s"}
              </span>
            </div>

            {puntuaciones.length === 0 ? (
              <EmptyState
                icon={<History size={21} />}
                title="Todavía no hay puntajes"
                description="Cuando los líderes registren los primeros puntajes, los verás aquí al instante."
              />
            ) : (
              <>
                <ul className="divide-y divide-line/60">
                  {movimientosVisibles.map((puntuacion) => {
                    const color = puntuacion.grupo_color || "#e9c67c";
                    return (
                      <li
                        key={puntuacion.id}
                        className="flex items-start gap-3 px-4 py-3.5 sm:px-6"
                      >
                        <span
                          className="mt-0.5 h-9 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                            <p className="text-sm font-medium text-cream/90">
                              {puntuacion.grupo_nombre}
                              {puntuacion.actividad_nombre ? (
                                <span className="font-normal text-cream/55">
                                  {" "}
                                  · {puntuacion.actividad_nombre}
                                </span>
                              ) : null}
                            </p>
                            <span
                              className={`badge shrink-0 ${
                                puntuacion.monto < 0
                                  ? "badge-red"
                                  : "badge-green"
                              }`}
                            >
                              {puntuacion.monto > 0 ? "+" : ""}
                              {formatearPuntos(puntuacion.monto)} pts
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">
                            {puntuacion.motivo}
                          </p>
                          <p className="mt-1 text-[0.66rem] text-cream/40">
                            {formatFecha(puntuacion.created_at, {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {puntuaciones.length > 8 ? (
                  <div className="flex justify-center border-t border-line/60 px-4 py-3">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        setVerTodosMovimientos((valor) => !valor)
                      }
                    >
                      {verTodosMovimientos
                        ? "Mostrar menos"
                        : `Ver los ${puntuaciones.length} puntajes`}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </>
      ) : (
        <div className="panel">
          <EmptyState
            icon={<Tent size={21} />}
            title="Selecciona un campamento"
            description="Elige un campamento activo para ver sus puntajes en tiempo real."
          />
        </div>
      )}
    </div>
  );
}
