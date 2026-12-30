import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Crown,
  History,
  ListChecks,
  Loader2,
  MapPin,
  Medal,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Tent,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { formatFecha, hoyISO, iniciales } from "../../../utils/format";
import {
  calcularPuntosPorLugar,
  formatearPuntosLugar,
} from "../../../utils/puntuacion";
import { campamentosService } from "../services/campamentosService";
import type {
  Actividad,
  Campamento,
  Grupo,
  JovenCampamento,
  RegistroCampamento,
  TipoMovimiento,
} from "../interfaces/campamento.interface";
import { CampamentoFormModal } from "../components/CampamentoFormModal";
import { AsociarJovenesModal } from "../components/AsociarJovenesModal";
import { GrupoFormModal } from "../components/GrupoFormModal";
import { ActividadFormModal } from "../components/ActividadFormModal";
import { PuntuacionFormModal } from "../components/PuntuacionFormModal";
import { GruposMasivoModal } from "../components/GruposMasivoModal";
import { ResultadoActividadModal } from "../components/ResultadoActividadModal";

type Tab = "gestiones" | "grupos" | "actividades";

type PorEliminar =
  | { tipo: "campamento"; item: Campamento }
  | { tipo: "grupo"; item: Grupo }
  | { tipo: "actividad"; item: Actividad };

const CAMPAMENTO_STORAGE_KEY = "dynameis.campamentoActivo";

const TABS: Array<{ id: Tab; label: string; icon: typeof ClipboardList }> = [
  { id: "gestiones", label: "Gestiones", icon: ClipboardList },
  { id: "grupos", label: "Grupos", icon: Palette },
  { id: "actividades", label: "Actividades", icon: ListChecks },
];

const TIPO_MOVIMIENTO: Record<
  TipoMovimiento,
  { label: string; badge: string; icon: typeof Star }
> = {
  puntuacion: { label: "Puntaje", badge: "badge-gold", icon: Star },
  grupo: { label: "Grupo", badge: "badge-blue", icon: Palette },
  actividad: { label: "Actividad", badge: "badge-amber", icon: ListChecks },
  joven: { label: "Joven", badge: "badge-green", icon: Users },
};

function leerCampamentoGuardado(): number | null {
  try {
    const raw = window.localStorage.getItem(CAMPAMENTO_STORAGE_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function guardarCampamento(id: number | null) {
  try {
    if (id) {
      window.localStorage.setItem(CAMPAMENTO_STORAGE_KEY, String(id));
    } else {
      window.localStorage.removeItem(CAMPAMENTO_STORAGE_KEY);
    }
  } catch {
    // Sin almacenamiento local: la selección vive solo en la sesión.
  }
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

function elegirCampamento(
  campamentos: Campamento[],
  preferido: number | null,
): Campamento | null {
  if (preferido) {
    const guardado = campamentos.find((c) => c.id === preferido);
    if (guardado) return guardado;
  }
  if (campamentos.length === 0) return null;
  const hoy = hoyISO();
  const enCurso = campamentos.find(
    (c) =>
      c.fecha_inicio <= hoy && (!c.fecha_fin || c.fecha_fin >= hoy),
  );
  if (enCurso) return enCurso;
  const proximos = campamentos
    .filter((c) => c.fecha_inicio > hoy)
    .sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
  if (proximos.length > 0) return proximos[0];
  return campamentos[0];
}

function estiloPodio(posicion: number): {
  icon: typeof Crown;
  iconClass: string;
  ring: string;
} | null {
  if (posicion === 1) {
    return {
      icon: Crown,
      iconClass: "text-gold",
      ring: "border-gold/45 bg-gold/[0.12]",
    };
  }
  if (posicion === 2) {
    return {
      icon: Medal,
      iconClass: "text-cream/75",
      ring: "border-cream/25 bg-black/10",
    };
  }
  if (posicion === 3) {
    return {
      icon: Star,
      iconClass: "text-gold-deep",
      ring: "border-gold/25 bg-gold/[0.06]",
    };
  }
  return null;
}

export default function CampamentosPage() {
  const { canWrite } = useAuth();
  const { lastDataChange } = useSocket();
  const toast = useToast();

  const [tab, setTab] = useState<Tab>("gestiones");
  const [campamentos, setCampamentos] = useState<Campamento[]>([]);
  const [campamentosEliminados, setCampamentosEliminados] = useState<
    Campamento[]
  >([]);
  const [campamentoId, setCampamentoId] = useState<number | null>(() =>
    leerCampamentoGuardado(),
  );
  const [registro, setRegistro] = useState<RegistroCampamento | null>(null);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [eliminados, setEliminados] = useState<Grupo[]>([]);
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const iniciadoRef = useRef(false);

  const [campamentoFormOpen, setCampamentoFormOpen] = useState(false);
  const [editandoCampamento, setEditandoCampamento] =
    useState<Campamento | null>(null);
  const [grupoFormOpen, setGrupoFormOpen] = useState(false);
  const [editandoGrupo, setEditandoGrupo] = useState<Grupo | null>(null);
  const [actividadFormOpen, setActividadFormOpen] = useState(false);
  const [editandoActividad, setEditandoActividad] = useState<Actividad | null>(
    null,
  );
  const [puntuacionOpen, setPuntuacionOpen] = useState(false);
  const [grupoParaPuntuar, setGrupoParaPuntuar] = useState<number | null>(null);
  const [resultadoOpen, setResultadoOpen] = useState(false);
  const [actividadParaResultado, setActividadParaResultado] = useState<
    number | null
  >(null);
  const [asociarOpen, setAsociarOpen] = useState(false);
  const [masivoOpen, setMasivoOpen] = useState(false);
  const [porEliminar, setPorEliminar] = useState<PorEliminar | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [quitandoJoven, setQuitandoJoven] = useState<number | null>(null);
  const [asignandoJoven, setAsignandoJoven] = useState<number | null>(null);
  const [movimientosCompletos, setMovimientosCompletos] = useState(false);

  const refrescar = useCallback(() => {
    setRefrescando(true);
    setTick((valor) => valor + 1);
  }, []);

  // Carga campamentos y, si hay uno seleccionado, solo sus grupos,
  // actividades y registro (filtrados por id_campamento).
  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      if (!iniciadoRef.current) setCargando(true);
      else setRefrescando(true);
      setError(null);
      try {
        const [camps, elimCamps] = await Promise.all([
          campamentosService.campamentos(),
          campamentosService
            .campamentosEliminados()
            .catch(() => [] as Campamento[]),
        ]);
        if (!activo) return;
        setCampamentos(camps);
        setCampamentosEliminados(elimCamps);
        const elegido = elegirCampamento(camps, campamentoId);
        const id = elegido?.id ?? null;
        if (id !== campamentoId) {
          setCampamentoId(id);
          guardarCampamento(id);
        }
        if (id === null) {
          setRegistro(null);
          setGrupos([]);
          setEliminados([]);
          setActividades([]);
          return;
        }
        const [reg, g, e, a] = await Promise.all([
          campamentosService.registro(id),
          campamentosService.grupos(id),
          campamentosService
            .gruposEliminados(id)
            .catch(() => [] as Grupo[]),
          campamentosService.actividades(id),
        ]);
        if (!activo) return;
        setRegistro(reg);
        setGrupos(g);
        setEliminados(e);
        setActividades(a);
      } catch (err) {
        if (!activo) return;
        setError(
          getApiErrorMessage(
            err,
            "No se pudo cargar la información de campamentos.",
          ),
        );
      } finally {
        if (activo) {
          setCargando(false);
          setRefrescando(false);
          iniciadoRef.current = true;
        }
      }
    };
    void cargar();
    return () => {
      activo = false;
    };
  }, [campamentoId, tick]);

  // Actualización en vivo por Socket.IO (con un pequeño agrupado).
  useEffect(() => {
    if (!lastDataChange) return;
    if (
      !["campamento", "grupo", "actividad", "puntuacion"].includes(
        lastDataChange.entity,
      )
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setRefrescando(true);
      setTick((valor) => valor + 1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [lastDataChange]);

  const campamento = useMemo(
    () => campamentos.find((c) => c.id === campamentoId) ?? null,
    [campamentos, campamentoId],
  );

  const resumen = registro?.resumen;
  const jovenes: JovenCampamento[] = registro?.jovenes ?? [];
  const movimientos = registro?.movimientos ?? [];
  const totalPuntos =
    resumen?.total_puntos ?? campamento?.total_puntos ?? 0;

  const gruposOrdenados = useMemo(
    () =>
      [...grupos].sort(
        (a, b) =>
          Number(b.puntos_total || 0) - Number(a.puntos_total || 0) ||
          a.nombre.localeCompare(b.nombre),
      ),
    [grupos],
  );

  const maxPuntos = Math.max(
    1,
    ...gruposOrdenados.map((g) => Math.abs(Number(g.puntos_total || 0))),
  );

  const movimientosVisibles = movimientosCompletos
    ? movimientos
    : movimientos.slice(0, 12);

  const seleccionarCampamento = (id: number) => {
    if (id === campamentoId) return;
    setCampamentoId(id);
    guardarCampamento(id);
    setRefrescando(true);
    setMovimientosCompletos(false);
  };

  const abrirNuevoCampamento = () => {
    setEditandoCampamento(null);
    setCampamentoFormOpen(true);
  };

  const abrirEditarCampamento = () => {
    if (!campamento) return;
    setEditandoCampamento(campamento);
    setCampamentoFormOpen(true);
  };

  const abrirNuevoGrupo = () => {
    setEditandoGrupo(null);
    setGrupoFormOpen(true);
  };

  const abrirEditarGrupo = (grupo: Grupo) => {
    setEditandoGrupo(grupo);
    setGrupoFormOpen(true);
  };

  const abrirNuevaActividad = () => {
    setEditandoActividad(null);
    setActividadFormOpen(true);
  };

  const abrirEditarActividad = (actividad: Actividad) => {
    setEditandoActividad(actividad);
    setActividadFormOpen(true);
  };

  const abrirPuntuar = (idGrupo?: number) => {
    setGrupoParaPuntuar(idGrupo ?? null);
    setPuntuacionOpen(true);
  };

  const abrirResultadoActividad = (idActividad?: number) => {
    setActividadParaResultado(idActividad ?? null);
    setResultadoOpen(true);
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setProcesando(true);
    try {
      if (porEliminar.tipo === "campamento") {
        await campamentosService.eliminarCampamento(porEliminar.item.id);
        toast.success(
          `El campamento «${porEliminar.item.nombre}» fue enviado a la papelera.`,
        );
        if (campamentoId === porEliminar.item.id) {
          setCampamentoId(null);
          guardarCampamento(null);
          setRegistro(null);
          setGrupos([]);
          setEliminados([]);
          setActividades([]);
          setRefrescando(true);
        } else {
          refrescar();
        }
      } else if (porEliminar.tipo === "grupo") {
        await campamentosService.eliminarGrupo(porEliminar.item.id);
        toast.success("Grupo desactivado correctamente.");
        refrescar();
      } else {
        await campamentosService.eliminarActividad(porEliminar.item.id);
        toast.success("Actividad desactivada correctamente.");
        refrescar();
      }
      setPorEliminar(null);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo eliminar el registro."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const restaurarCampamento = async (campamentoEliminado: Campamento) => {
    setProcesando(true);
    try {
      const restaurado = await campamentosService.restaurarCampamento(
        campamentoEliminado.id,
      );
      toast.success(`Campamento «${restaurado.nombre}» restaurado.`);
      setCampamentoId(restaurado.id);
      guardarCampamento(restaurado.id);
      setTab("gestiones");
      refrescar();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo restaurar el campamento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const restaurarGrupo = async (grupo: Grupo) => {
    setProcesando(true);
    try {
      await campamentosService.restaurarGrupo(grupo.id);
      toast.success("Grupo restaurado correctamente.");
      refrescar();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo restaurar el grupo."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const quitarJoven = async (joven: JovenCampamento) => {
    if (!campamento) return;
    setQuitandoJoven(joven.id);
    try {
      const data = await campamentosService.quitarJoven(
        campamento.id,
        joven.id,
      );
      toast.success(data.message || "Joven quitado del campamento.");
      refrescar();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo quitar el joven del campamento."),
      );
    } finally {
      setQuitandoJoven(null);
    }
  };

  const asignarGrupo = async (
    joven: JovenCampamento,
    idGrupo: number | null,
  ) => {
    if (!campamento) return;
    setAsignandoJoven(joven.id);
    try {
      const data = await campamentosService.asignarGrupoJoven(
        campamento.id,
        joven.id,
        idGrupo,
      );
      toast.success(data.message || "Grupo actualizado.");
      refrescar();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo actualizar el grupo del joven."),
      );
    } finally {
      setAsignandoJoven(null);
    }
  };

  if (cargando && campamentos.length === 0 && !error) {
    return <LoadingState label="Cargando campamentos..." />;
  }

  const estado = campamento ? estadoCampamento(campamento) : null;

  const papeleraCampamentos =
    campamentosEliminados.length > 0 ? (
      <section className="panel p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
          <RotateCcw size={16} className="text-gold" /> Campamentos en papelera
        </h2>
        <p className="mt-1 text-xs text-muted">
          Puedes restaurarlos sin perder sus grupos, actividades, jóvenes ni
          puntajes.
        </p>
        <ul className="mt-3 space-y-2">
          {campamentosEliminados.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-black/15 px-3 py-2.5"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm text-cream/85">
                  {c.nombre}
                </span>
                <span className="text-xs text-cream/45">
                  {rangoFechas(c)}
                </span>
              </span>
              {canWrite ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void restaurarCampamento(c)}
                  disabled={procesando}
                >
                  <RotateCcw size={13} /> Restaurar
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Vida del grupo"
        title="Campamentos"
        subtitle="Inicia campamentos y organiza a los jóvenes en grupos y actividades. Lleva el registro de todo lo que pasa en cada encuentro."
        actions={
          <>
            {refrescando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <RefreshCw size={13} className="animate-spin-slow" />{" "}
                Actualizando
              </span>
            ) : null}
            {canWrite ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => abrirResultadoActividad()}
                  disabled={
                    !campamento ||
                    grupos.length === 0 ||
                    actividades.length === 0
                  }
                  title={
                    actividades.length === 0
                      ? "Crea una actividad para registrar su resultado"
                      : "Reparte puntos por lugar entre todos los grupos"
                  }
                >
                  <Trophy size={15} /> Resultado de actividad
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => abrirPuntuar()}
                  disabled={!campamento || grupos.length === 0}
                >
                  <Star size={15} /> Registrar puntaje
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={abrirNuevoCampamento}
                >
                  <Plus size={15} /> Iniciar campamento
                </button>
              </>
            ) : null}
          </>
        }
      />

      {error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError(null);
            refrescar();
          }}
        />
      ) : !campamento ? (
        <div className="space-y-5">
          <div className="panel">
            <EmptyState
              icon={<Tent size={21} />}
              title="Todavía no hay campamentos"
              description="Inicia el primer campamento para asociar jóvenes y organizar sus grupos, actividades y puntajes. Todo lo que ocurra quedará registrado aquí."
              action={
                canWrite ? (
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={abrirNuevoCampamento}
                  >
                    <Plus size={14} /> Iniciar nuevo campamento
                  </button>
                ) : undefined
              }
            />
          </div>
          {papeleraCampamentos}
        </div>
      ) : (
        <>
          {/* Selector de campamento */}
          <section className="panel mb-5 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold sm:flex">
                  <Tent size={20} />
                </div>
                <div className="w-full min-w-0 sm:max-w-md">
                  <label className="field-label" htmlFor="campamento-select">
                    Campamento seleccionado
                  </label>
                  <select
                    id="campamento-select"
                    className="field-select"
                    value={campamento.id}
                    onChange={(e) =>
                      seleccionarCampamento(Number(e.target.value))
                    }
                    aria-label="Seleccionar campamento"
                  >
                    {campamentos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} · {formatFecha(c.fecha_inicio)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {estado ? (
                  <span className={`badge ${estado.badge}`}>
                    {estado.label}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 text-xs text-cream/65">
                  <CalendarDays size={13} className="text-gold" />{" "}
                  {rangoFechas(campamento)}
                </span>
                {campamento.lugar ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-cream/65">
                    <MapPin size={13} className="text-gold" />{" "}
                    {campamento.lugar}
                  </span>
                ) : null}
              </div>
            </div>
            {campamento.descripcion ? (
              <p className="mt-3 border-t border-line/60 pt-3 text-sm leading-relaxed text-muted">
                {campamento.descripcion}
              </p>
            ) : null}
          </section>

          {/* Submódulos del campamento */}
          <div
            className="mb-5 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-black/20 p-1"
            role="tablist"
            aria-label="Secciones de campamentos"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const activo = tab === t.id;
              const count =
                t.id === "grupos"
                  ? grupos.length
                  : t.id === "actividades"
                    ? actividades.length
                    : null;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-camp-${t.id}`}
                  aria-selected={activo}
                  aria-controls={`panel-camp-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    activo
                      ? "bg-gold/15 text-gold-light"
                      : "text-cream/60 hover:text-cream"
                  }`}
                >
                  <Icon size={15} /> {t.label}
                  {count !== null ? (
                    <span className="rounded-full bg-black/25 px-1.5 text-[0.66rem] font-semibold text-cream/60">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {tab === "gestiones" ? (
            <div
              id="panel-camp-gestiones"
              role="tabpanel"
              aria-labelledby="tab-camp-gestiones"
              className="space-y-5"
            >
              {/* Tarjetas resumen */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="panel flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <Users size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Jóvenes asociados
                    </p>
                    <p className="font-display text-xl font-semibold text-cream">
                      {resumen?.total_jovenes ?? jovenes.length}
                    </p>
                  </div>
                </div>
                <div className="panel flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <Palette size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Grupos activos
                    </p>
                    <p className="font-display text-xl font-semibold text-cream">
                      {resumen?.total_grupos ?? grupos.length}
                    </p>
                  </div>
                </div>
                <div className="panel flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <ListChecks size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Actividades
                    </p>
                    <p className="font-display text-xl font-semibold text-cream">
                      {resumen?.total_actividades ?? actividades.length}
                    </p>
                  </div>
                </div>
                <div className="panel flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
                    <Star size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Puntos en juego
                    </p>
                    <p className="font-display text-xl font-semibold text-cream">
                      {totalPuntos}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
                {/* Participantes */}
                <section className="panel p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
                        <Users size={17} className="text-gold" /> Participantes
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        Jóvenes asociados a este campamento.
                      </p>
                    </div>
                    {canWrite ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setAsociarOpen(true)}
                      >
                        <UserPlus size={14} /> Añadir jóvenes
                      </button>
                    ) : null}
                  </div>

                  {jovenes.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center">
                      <p className="text-sm leading-relaxed text-muted">
                        Aún no hay jóvenes asociados a «{campamento.nombre}».
                      </p>
                      {canWrite ? (
                        <button
                          type="button"
                          className="btn btn-gold btn-sm mt-3"
                          onClick={() => setAsociarOpen(true)}
                        >
                          <UserPlus size={14} /> Asociar jóvenes
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {jovenes.map((j) => {
                        const colorGrupo = j.id_grupo
                          ? grupos.find((g) => g.id === j.id_grupo)?.color_hex ||
                            "#e9c67c"
                          : null;
                        return (
                          <li
                            key={j.id_asociacion}
                            className="rounded-xl border border-line/60 bg-black/15 px-3 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-[0.68rem] font-semibold text-gold-light">
                                {iniciales(j.nombre_completo)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-cream">
                                  {j.nombre_completo}
                                </p>
                                <p className="mt-0.5 truncate text-[0.7rem] text-muted">
                                  {[
                                    j.edad !== null && j.edad !== undefined
                                      ? `${j.edad} años`
                                      : null,
                                    j.genero === "M" || j.genero === "F"
                                      ? j.genero
                                      : null,
                                    j.alias ? `“${j.alias}”` : null,
                                    j.celular,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "Sin alias ni celular"}
                                </p>
                              </div>
                              {canWrite ? (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-icon btn-sm shrink-0 text-red-300 hover:text-red-200"
                                  onClick={() => void quitarJoven(j)}
                                  disabled={quitandoJoven === j.id}
                                  title="Quitar del campamento"
                                  aria-label={`Quitar a ${j.nombre_completo} del campamento`}
                                >
                                  {quitandoJoven === j.id ? (
                                    <Loader2
                                      size={14}
                                      className="animate-spin-slow"
                                    />
                                  ) : (
                                    <X size={14} />
                                  )}
                                </button>
                              ) : null}
                            </div>
                            {canWrite && grupos.length > 0 ? (
                              <div className="mt-2 flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                                  style={{
                                    backgroundColor:
                                      colorGrupo || "rgba(248,239,223,0.25)",
                                  }}
                                  aria-hidden="true"
                                />
                                <label
                                  className="sr-only"
                                  htmlFor={`joven-grupo-${j.id}`}
                                >
                                  Grupo de {j.nombre_completo}
                                </label>
                                <select
                                  id={`joven-grupo-${j.id}`}
                                  className="field-select !py-1.5 !text-xs"
                                  value={j.id_grupo ?? ""}
                                  onChange={(e) =>
                                    void asignarGrupo(
                                      j,
                                      e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                    )
                                  }
                                  disabled={asignandoJoven === j.id}
                                >
                                  <option value="">Sin grupo</option>
                                  {grupos.map((g) => (
                                    <option key={g.id} value={g.id}>
                                      {g.nombre}
                                    </option>
                                  ))}
                                </select>
                                {asignandoJoven === j.id ? (
                                  <Loader2
                                    size={14}
                                    className="shrink-0 animate-spin-slow text-gold"
                                  />
                                ) : null}
                              </div>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <div className="space-y-5">
                  {/* Ficha del campamento */}
                  <section className="panel p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
                          <Tent size={17} className="text-gold" /> Ficha del
                          campamento
                        </h2>
                        <p className="mt-1 truncate text-xs text-muted">
                          {campamento.nombre}
                        </p>
                      </div>
                      {estado ? (
                        <span className={`badge ${estado.badge}`}>
                          {estado.label}
                        </span>
                      ) : null}
                    </div>

                    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-line/60 bg-black/15 p-3">
                        <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                          Inicio
                        </dt>
                        <dd className="mt-1 text-sm text-cream/85">
                          {formatFecha(campamento.fecha_inicio, {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line/60 bg-black/15 p-3">
                        <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                          Fin
                        </dt>
                        <dd className="mt-1 text-sm text-cream/85">
                          {campamento.fecha_fin
                            ? formatFecha(campamento.fecha_fin, {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })
                            : "Sin fecha de cierre"}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line/60 bg-black/15 p-3">
                        <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                          Lugar
                        </dt>
                        <dd className="mt-1 text-sm text-cream/85">
                          {campamento.lugar || "Por definir"}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-line/60 bg-black/15 p-3">
                        <dt className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                          Movimientos
                        </dt>
                        <dd className="mt-1 text-sm text-cream/85">
                          {resumen?.total_puntuaciones ?? 0} puntaje(s) ·{" "}
                          {resumen?.total_grupos ?? grupos.length} grupo(s)
                        </dd>
                      </div>
                    </dl>

                    {canWrite ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={abrirEditarCampamento}
                        >
                          <Pencil size={14} /> Editar campamento
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setPorEliminar({
                              tipo: "campamento",
                              item: campamento,
                            })
                          }
                        >
                          <Trash2 size={14} /> Enviar a papelera
                        </button>
                      </div>
                    ) : null}
                  </section>

                  {papeleraCampamentos}
                </div>
              </div>

              {/* Registro de todo lo que pasa */}
              <section className="panel overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
                      <History size={17} className="text-gold" /> Registro del
                      campamento
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Todo lo que va pasando: jóvenes asociados, grupos,
                      actividades y puntajes.
                    </p>
                  </div>
                  <span className="badge badge-gold">
                    {movimientos.length} movimiento
                    {movimientos.length === 1 ? "" : "s"}
                  </span>
                </div>

                {movimientos.length === 0 ? (
                  <EmptyState
                    icon={<History size={21} />}
                    title="Aún no hay movimientos registrados"
                    description="Asocia jóvenes, crea los grupos y actividades del campamento y comienza a registrar puntajes para ver aquí todo el historial."
                  />
                ) : (
                  <>
                    <ul className="divide-y divide-line/60 sm:hidden">
                      {movimientosVisibles.map((m) => {
                        const info = TIPO_MOVIMIENTO[m.tipo];
                        const Icon = info.icon;
                        return (
                          <li key={m.id} className="px-4 py-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`badge ${info.badge}`}>
                                <Icon size={12} /> {info.label}
                              </span>
                              {m.monto !== null ? (
                                <span
                                  className={`badge ${
                                    m.monto >= 0 ? "badge-green" : "badge-red"
                                  }`}
                                >
                                  {m.monto > 0 ? `+${m.monto}` : m.monto} pts
                                </span>
                              ) : (
                                <span className="text-xs text-cream/35">—</span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-medium text-cream/90">
                              {m.titulo}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">
                              {m.detalle}
                            </p>
                            <p className="mt-1.5 text-[0.68rem] text-cream/45">
                              {formatFecha(m.fecha, {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="table-wrap hidden sm:block">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Tipo</th>
                            <th>Movimiento</th>
                            <th className="text-right">Puntos</th>
                          </tr>
                        </thead>
                        <tbody>
                          {movimientosVisibles.map((m) => {
                            const info = TIPO_MOVIMIENTO[m.tipo];
                            const Icon = info.icon;
                            return (
                              <tr key={m.id}>
                                <td className="whitespace-nowrap text-xs text-cream/60">
                                  {formatFecha(m.fecha, {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td>
                                  <span className={`badge ${info.badge}`}>
                                    <Icon size={12} /> {info.label}
                                  </span>
                                </td>
                                <td>
                                  <p className="text-sm font-medium text-cream/90">
                                    {m.titulo}
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                                    {m.detalle}
                                  </p>
                                </td>
                                <td className="text-right">
                                  {m.monto !== null ? (
                                    <span
                                      className={`badge ${
                                        m.monto >= 0
                                          ? "badge-green"
                                          : "badge-red"
                                      }`}
                                    >
                                      {m.monto > 0 ? `+${m.monto}` : m.monto}{" "}
                                      pts
                                    </span>
                                  ) : (
                                    <span className="text-xs text-cream/35">
                                      —
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {movimientos.length > 12 ? (
                      <div className="flex justify-center border-t border-line/60 px-4 py-3">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            setMovimientosCompletos((valor) => !valor)
                          }
                        >
                          {movimientosCompletos
                            ? "Mostrar menos"
                            : `Ver los ${movimientos.length} movimientos`}
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </section>
            </div>
          ) : tab === "grupos" ? (
            <div
              id="panel-camp-grupos"
              role="tabpanel"
              aria-labelledby="tab-camp-grupos"
              className="space-y-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                    Grupos de «{campamento.nombre}»
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Solo se muestran los grupos asociados a este campamento,
                    ordenados por puntaje.
                  </p>
                </div>
                {canWrite ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => setMasivoOpen(true)}
                      disabled={jovenes.length === 0}
                    >
                      <Sparkles size={14} /> Creación masiva con IA
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={abrirNuevoGrupo}
                    >
                      <Plus size={14} /> Nuevo grupo
                    </button>
                  </div>
                ) : null}
              </div>

              {gruposOrdenados.length === 0 ? (
                <div className="panel">
                  <EmptyState
                    icon={<Palette size={21} />}
                    title="Este campamento aún no tiene grupos"
                    description={`Crea los grupos que participarán en «${campamento.nombre}» para comenzar a sumar puntos.`}
                    action={
                      canWrite ? (
                        <div className="flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={abrirNuevoGrupo}
                          >
                            <Plus size={14} /> Crear grupo
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setMasivoOpen(true)}
                            disabled={jovenes.length === 0}
                          >
                            <Sparkles size={14} /> Creación masiva con IA
                          </button>
                        </div>
                      ) : undefined
                    }
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {gruposOrdenados.map((g, index) => {
                    const posicion = index + 1;
                    const podio = estiloPodio(posicion);
                    const PodioIcon = podio?.icon;
                    const color = g.color_hex || "#e9c67c";
                    const integrantes = jovenes.filter(
                      (j) => j.id_grupo === g.id,
                    );
                    const pct = Math.max(
                      6,
                      Math.round(
                        (Math.abs(Number(g.puntos_total || 0)) / maxPuntos) *
                          100,
                      ),
                    );
                    return (
                      <article
                        key={g.id}
                        className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-display text-sm font-semibold ${
                              podio
                                ? `${podio.ring} ${podio.iconClass}`
                                : "border-line bg-black/15 text-cream/55"
                            }`}
                          >
                            {PodioIcon ? (
                              <PodioIcon size={18} />
                            ) : (
                              `#${posicion}`
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                                  style={{ backgroundColor: color }}
                                />
                                <h3 className="truncate font-display text-base font-semibold tracking-wide text-cream">
                                  {g.nombre}
                                </h3>
                              </div>
                              <span className="shrink-0 text-right">
                                <span className="font-display text-lg font-bold text-gold-light">
                                  {g.puntos_total}
                                </span>
                                <span className="ml-1 text-[0.68rem] text-cream/45">
                                  pts
                                </span>
                              </span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-line/50 bg-black/30">
                              <div
                                className="h-full rounded-full transition-[width] duration-700 ease-out"
                                style={{
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg, ${color}cc, ${color}66)`,
                                }}
                              />
                            </div>
                            <p className="mt-1.5 text-[0.68rem] text-cream/40">
                              Creado {formatFecha(g.created_at)} ·{" "}
                              {g.color_hex || "Sin color"}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {integrantes.length === 0 ? (
                                <span className="text-[0.68rem] italic text-cream/35">
                                  Sin integrantes asignados
                                </span>
                              ) : (
                                <>
                                  <span className="text-[0.68rem] text-cream/45">
                                    {integrantes.length} integrante
                                    {integrantes.length === 1 ? "" : "s"}:
                                  </span>
                                  {integrantes.map((j) => (
                                    <span
                                      key={j.id}
                                      className="inline-flex max-w-full items-center gap-1 rounded-full border border-line/70 bg-black/20 py-0.5 pl-2 pr-1 text-[0.68rem] text-cream/80"
                                    >
                                      <span className="max-w-[8.5rem] truncate">
                                        {j.nombre_completo}
                                      </span>
                                      {canWrite ? (
                                        <button
                                          type="button"
                                          className="rounded-full p-0.5 text-cream/45 transition hover:bg-red-400/15 hover:text-red-200 disabled:opacity-50"
                                          onClick={() =>
                                            void asignarGrupo(j, null)
                                          }
                                          disabled={asignandoJoven === j.id}
                                          title={`Quitar a ${j.nombre_completo} de ${g.nombre}`}
                                          aria-label={`Quitar a ${j.nombre_completo} de ${g.nombre}`}
                                        >
                                          {asignandoJoven === j.id ? (
                                            <Loader2
                                              size={11}
                                              className="animate-spin-slow"
                                            />
                                          ) : (
                                            <X size={11} />
                                          )}
                                        </button>
                                      ) : null}
                                    </span>
                                  ))}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        {canWrite ? (
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => abrirPuntuar(g.id)}
                              title={`Registrar puntaje a ${g.nombre}`}
                              aria-label={`Registrar puntaje a ${g.nombre}`}
                            >
                              <Star size={14} /> Puntuar
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => abrirEditarGrupo(g)}
                              title="Editar grupo"
                              aria-label={`Editar ${g.nombre}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm text-red-300 hover:text-red-200"
                              onClick={() =>
                                setPorEliminar({ tipo: "grupo", item: g })
                              }
                              title="Desactivar grupo"
                              aria-label={`Desactivar ${g.nombre}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}

              {canWrite && jovenes.some((j) => !j.id_grupo) ? (
                <section className="panel p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
                    <Users size={16} className="text-gold" /> Jóvenes sin grupo
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {jovenes.filter((j) => !j.id_grupo).length} joven
                    {jovenes.filter((j) => !j.id_grupo).length === 1
                      ? ""
                      : "es"}{" "}
                    aún no tiene
                    {jovenes.filter((j) => !j.id_grupo).length === 1
                      ? ""
                      : "n"}{" "}
                    grupo. Asígnalos manualmente; no hay límite de integrantes
                    por grupo.
                  </p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {jovenes
                      .filter((j) => !j.id_grupo)
                      .map((j) => (
                        <li
                          key={j.id}
                          className="flex items-center gap-2.5 rounded-xl border border-line/60 bg-black/15 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-cream/90">
                              {j.nombre_completo}
                            </p>
                            <p className="truncate text-[0.68rem] text-muted">
                              {[
                                j.edad !== null && j.edad !== undefined
                                  ? `${j.edad} años`
                                  : null,
                                j.genero === "M" || j.genero === "F"
                                  ? j.genero
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "Sin datos"}
                            </p>
                          </div>
                          <label
                            className="sr-only"
                            htmlFor={`sin-grupo-${j.id}`}
                          >
                            Asignar grupo a {j.nombre_completo}
                          </label>
                          <select
                            id={`sin-grupo-${j.id}`}
                            className="field-select !w-auto max-w-[10.5rem] !py-1.5 !text-xs"
                            value=""
                            onChange={(e) => {
                              if (e.target.value === "") return;
                              void asignarGrupo(j, Number(e.target.value));
                            }}
                            disabled={
                              asignandoJoven === j.id || grupos.length === 0
                            }
                          >
                            <option value="">
                              {grupos.length === 0
                                ? "Crea un grupo primero"
                                : "Asignar a..."}
                            </option>
                            {grupos.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.nombre}
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                  </ul>
                </section>
              ) : null}

              {eliminados.length > 0 ? (
                <div className="panel p-5">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-wide text-cream">
                    <RotateCcw size={16} className="text-gold" /> Grupos
                    desactivados
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Los grupos conservan su historial de puntajes. Puedes
                    restaurarlos para que vuelvan al ranking de este campamento.
                  </p>
                  <ul className="mt-3 space-y-2">
                    {eliminados.map((g) => (
                      <li
                        key={g.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-black/15 px-3 py-2.5"
                      >
                        <span className="flex items-center gap-2 text-sm text-cream/80">
                          <span
                            className="h-3 w-3 rounded-full border border-white/20"
                            style={{
                              backgroundColor: g.color_hex || "#e9c67c",
                            }}
                          />
                          {g.nombre}
                          <span className="text-xs text-cream/40">
                            · {g.puntos_total} pts
                          </span>
                        </span>
                        {canWrite ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void restaurarGrupo(g)}
                            disabled={procesando}
                          >
                            <RotateCcw size={13} /> Restaurar
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <div
              id="panel-camp-actividades"
              role="tabpanel"
              aria-labelledby="tab-camp-actividades"
              className="space-y-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                    Actividades de «{campamento.nombre}»
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Solo se muestran las actividades creadas para este
                    campamento.
                  </p>
                </div>
                {canWrite ? (
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={abrirNuevaActividad}
                  >
                    <Plus size={14} /> Nueva actividad
                  </button>
                ) : null}
              </div>

              {actividades.length === 0 ? (
                <div className="panel">
                  <EmptyState
                    icon={<ListChecks size={21} />}
                    title="Este campamento aún no tiene actividades"
                    description={`Crea actividades con sus puntos base para asociarlas a los puntajes de «${campamento.nombre}».`}
                    action={
                      canWrite ? (
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={abrirNuevaActividad}
                        >
                          <Plus size={14} /> Nueva actividad
                        </button>
                      ) : undefined
                    }
                  />
                </div>
              ) : (
                <div className="panel overflow-hidden">
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Actividad</th>
                          <th>Categoría</th>
                          <th>Puntos por lugar</th>
                          <th className="text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {actividades.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <p className="font-medium text-cream">
                                {a.nombre}
                              </p>
                              {a.descripcion ? (
                                <p className="mt-0.5 line-clamp-2 max-w-md text-xs leading-relaxed text-muted">
                                  {a.descripcion}
                                </p>
                              ) : null}
                            </td>
                            <td>
                              {a.categoria ? (
                                <span className="badge badge-muted">
                                  {a.categoria}
                                </span>
                              ) : (
                                <span className="text-xs text-cream/35">
                                  —
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="font-display text-base font-semibold text-gold-light">
                                {formatearPuntosLugar(a.puntos_base)} pts
                              </span>
                              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.68rem] text-cream/45">
                                {[1, 2, 3, 4].map((lugar) => (
                                  <span key={lugar}>
                                    {lugar}.º{" "}
                                    {formatearPuntosLugar(
                                      calcularPuntosPorLugar(
                                        Number(a.puntos_base || 0),
                                        Number(a.porcentaje_reduccion ?? 50),
                                        lugar,
                                      ),
                                    )}
                                  </span>
                                ))}
                              </p>
                            </td>
                            <td>
                              <div className="flex items-center justify-end gap-1.5">
                                {canWrite ? (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-sm"
                                      onClick={() => abrirResultadoActividad(a.id)}
                                      title={`Registrar resultado de ${a.nombre}`}
                                      aria-label={`Registrar resultado de ${a.nombre}`}
                                    >
                                      <Trophy size={14} /> Resultado
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-icon btn-sm"
                                      onClick={() => abrirEditarActividad(a)}
                                      title="Editar actividad"
                                      aria-label={`Editar ${a.nombre}`}
                                    >
                                      <Pencil size={15} />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-icon btn-sm text-red-300 hover:text-red-200"
                                      onClick={() =>
                                        setPorEliminar({
                                          tipo: "actividad",
                                          item: a,
                                        })
                                      }
                                      title="Desactivar actividad"
                                      aria-label={`Desactivar ${a.nombre}`}
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          <CampamentoFormModal
            open={campamentoFormOpen}
            campamento={editandoCampamento}
            onClose={() => setCampamentoFormOpen(false)}
            onSaved={(guardado) => {
              setCampamentoId(guardado.id);
              guardarCampamento(guardado.id);
              setTab("gestiones");
              refrescar();
            }}
          />

          <GrupoFormModal
            open={grupoFormOpen}
            grupo={editandoGrupo}
            idCampamento={campamento.id}
            nombreCampamento={campamento.nombre}
            onClose={() => setGrupoFormOpen(false)}
            onSaved={() => refrescar()}
          />

          <ActividadFormModal
            open={actividadFormOpen}
            actividad={editandoActividad}
            idCampamento={campamento.id}
            nombreCampamento={campamento.nombre}
            onClose={() => setActividadFormOpen(false)}
            onSaved={() => refrescar()}
          />

          <PuntuacionFormModal
            open={puntuacionOpen}
            grupos={grupos}
            actividades={actividades}
            grupoPreseleccionado={grupoParaPuntuar}
            onClose={() => setPuntuacionOpen(false)}
            onSaved={() => refrescar()}
          />

          <ResultadoActividadModal
            open={resultadoOpen}
            grupos={grupos}
            actividades={actividades}
            nombreCampamento={campamento.nombre}
            actividadPreseleccionada={actividadParaResultado}
            puntuaciones={registro?.puntuaciones ?? []}
            onClose={() => setResultadoOpen(false)}
            onSaved={() => refrescar()}
          />

          <AsociarJovenesModal
            open={asociarOpen}
            campamentoId={campamento.id}
            nombreCampamento={campamento.nombre}
            yaAsociados={jovenes.map((j) => j.id)}
            onClose={() => setAsociarOpen(false)}
            onSaved={() => refrescar()}
          />

          <GruposMasivoModal
            open={masivoOpen}
            campamentoId={campamento.id}
            nombreCampamento={campamento.nombre}
            jovenes={jovenes}
            gruposExistentes={grupos}
            onClose={() => setMasivoOpen(false)}
            onCreated={(respuesta) => {
              toast.success(respuesta.message);
              setMasivoOpen(false);
              refrescar();
            }}
          />
        </>
      )}

      {!campamento ? (
        <CampamentoFormModal
          open={campamentoFormOpen}
          campamento={editandoCampamento}
          onClose={() => setCampamentoFormOpen(false)}
          onSaved={(guardado) => {
            setCampamentoId(guardado.id);
            guardarCampamento(guardado.id);
            setTab("gestiones");
            refrescar();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title={
          porEliminar?.tipo === "campamento"
            ? "Enviar campamento a papelera"
            : porEliminar?.tipo === "grupo"
              ? "Desactivar grupo"
              : "Desactivar actividad"
        }
        message={
          porEliminar?.tipo === "campamento"
            ? `¿Enviar el campamento «${porEliminar.item.nombre}» a la papelera? Sus grupos, actividades, jóvenes y puntajes se conservan y podrás restaurarlo cuando quieras.`
            : porEliminar?.tipo === "grupo"
              ? `¿Desactivar el grupo «${porEliminar.item.nombre}»? Su historial de puntajes se conservará y podrás restaurarlo desde esta misma sección.`
              : porEliminar?.tipo === "actividad"
                ? `¿Desactivar la actividad «${porEliminar.item.nombre}»? Dejará de aparecer al registrar puntajes, pero los puntajes ya registrados se conservarán.`
                : ""
        }
        confirmLabel={
          porEliminar?.tipo === "campamento" ? "Enviar a papelera" : "Desactivar"
        }
        loading={procesando}
        onConfirm={() => void confirmarEliminar()}
        onClose={() => {
          if (!procesando) setPorEliminar(null);
        }}
      />
    </div>
  );
}
