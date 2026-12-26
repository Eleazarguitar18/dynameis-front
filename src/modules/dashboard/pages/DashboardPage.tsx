import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Bot,
  CalendarHeart,
  ChevronRight,
  Gift,
  Megaphone,
  MessageCircle,
  Plus,
  Send,
  Tent,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { Spinner } from "../../../components/ui/Spinner";
import { getApiErrorMessage } from "../../../api/http";
import { dashboardService } from "../services/dashboardService";
import type { DashboardResumen } from "../interfaces/dashboard.interface";
import { StatCard } from "../components/StatCard";
import { fechaLarga, formatFecha } from "../../../utils/format";

function saludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

function primerNombre(nombre?: string): string {
  if (!nombre) return "";
  return nombre.split(" ")[0] ?? "";
}

export default function DashboardPage() {
  const { user, canWrite, isAdmin } = useAuth();
  const { lastDataChange } = useSocket();
  const [resumen, setResumen] = useState<DashboardResumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async (silencioso = false) => {
    if (silencioso) setRefrescando(true);
    else setCargando(true);
    setError(null);
    try {
      const data = await dashboardService.resumen();
      setResumen(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo cargar el resumen del panel."),
      );
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!lastDataChange) return;
    void cargar(true);
  }, [lastDataChange, cargar]);

  const hoy = useMemo(() => fechaLarga(new Date().toISOString()), []);
  const cumpleHoyIds = useMemo(
    () => new Set((resumen?.cumpleanios.hoy ?? []).map((c) => c.id)),
    [resumen],
  );

  if (cargando) return <LoadingState label="Cargando el panel..." />;
  if (error || !resumen) {
    return <ErrorState message={error ?? "Sin datos"} onRetry={() => void cargar()} />;
  }

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow={hoy}
        title={`${saludo()}, ${primerNombre(user?.name) || "líder"}`}
        subtitle="Este es el pulso de la comunidad de jóvenes hoy."
        actions={
          <>
            {refrescando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <Spinner size={13} /> Actualizando
              </span>
            ) : null}
            {canWrite ? (
              <>
                <Link to="/jovenes?nuevo=1" className="btn btn-ghost">
                  <UserPlus size={15} /> Registrar joven
                </Link>
                <Link to="/comunicados?nuevo=1" className="btn btn-gold">
                  <Plus size={15} /> Nuevo comunicado
                </Link>
              </>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Jóvenes activos"
          value={resumen.jovenes.total}
          hint={`${resumen.jovenes.reciben_comunicados} reciben comunicados · ${resumen.jovenes.sin_celular} sin celular`}
          icon={Users}
        />
        <StatCard
          label="Comunicados"
          value={resumen.comunicados.total}
          hint={`${resumen.comunicados.mes} creados este mes (${resumen.mes_actual})`}
          icon={Megaphone}
        />
        <StatCard
          label="Envíos por WhatsApp"
          value={resumen.envios.total}
          hint={`${resumen.envios.completados} completados · ${resumen.envios.mes} este mes`}
          icon={Send}
        />
        <StatCard
          label={`Cumpleaños de ${resumen.mes_actual}`}
          value={resumen.cumpleanios.total_mes}
          hint={
            resumen.cumpleanios.hoy.length
              ? `¡Hoy celebramos a ${resumen.cumpleanios.hoy
                  .map((c) => c.nombre)
                  .join(", ")}!`
              : "Sin cumpleaños hoy"
          }
          icon={Gift}
        />
      </div>

      {!resumen.whatsapp.conectado ? (
        <div className="panel panel-strong mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
              <MessageCircle size={19} />
            </div>
            <div>
              <p className="font-medium text-cream">
                WhatsApp no está conectado
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">
                {resumen.whatsapp.mensaje ||
                  "Vincula el número para poder enviar comunicados."}
              </p>
            </div>
          </div>
          {canWrite ? (
            <Link to="/whatsapp" className="btn btn-ghost shrink-0">
              Ir a WhatsApp <ChevronRight size={15} />
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="panel mt-5 flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <p className="text-sm text-cream/85">
              WhatsApp conectado
              {resumen.whatsapp.nombre ? ` como ${resumen.whatsapp.nombre}` : ""}
              {resumen.whatsapp.telefono ? ` · +${resumen.whatsapp.telefono}` : ""}
            </p>
          </div>
          {canWrite ? (
            <Link
              to="/whatsapp"
              className="inline-flex items-center gap-1 text-sm font-medium text-gold-light transition hover:text-gold"
            >
              Gestionar <ChevronRight size={15} />
            </Link>
          ) : null}
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_1fr]">
        <section className="panel p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarHeart size={18} className="text-gold" />
              <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                Cumpleaños de {resumen.mes_actual}
              </h2>
            </div>
            <span className="badge badge-gold">
              {resumen.cumpleanios.total_mes} en el mes
            </span>
          </div>
          {resumen.cumpleanios.del_mes.length === 0 ? (
            <EmptyState
              icon={<Gift size={20} />}
              title="Sin cumpleaños este mes"
              description="Cuando registres la fecha de nacimiento de los jóvenes, aparecerán aquí."
            />
          ) : (
            <ul className="divide-y divide-line/60">
              {resumen.cumpleanios.del_mes.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border text-center ${
                        cumpleHoyIds.has(c.id)
                          ? "border-gold/60 bg-gold/15 text-gold-light"
                          : "border-line bg-black/20 text-cream/75"
                      }`}
                    >
                      <span className="font-display text-sm font-bold leading-none">
                        {c.dia}
                      </span>
                      <span className="mt-0.5 text-[0.55rem] uppercase tracking-wider opacity-70">
                        {resumen.mes_actual.slice(0, 3)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-cream">
                        {c.nombre}
                      </p>
                      <p className="text-xs text-muted">
                        {c.edad !== null
                          ? `Cumple ${c.edad + (c.dia >= new Date().getDate() ? 0 : 1)} años`
                          : "Fecha registrada"}
                      </p>
                    </div>
                  </div>
                  {cumpleHoyIds.has(c.id) ? (
                    <span className="badge badge-gold">¡Hoy!</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Megaphone size={18} className="text-gold" />
              <h2 className="font-display text-lg font-semibold tracking-wide text-cream">
                Últimos comunicados
              </h2>
            </div>
            <Link
              to="/comunicados"
              className="inline-flex items-center gap-1 text-sm font-medium text-gold-light transition hover:text-gold"
            >
              Ver todos <ChevronRight size={15} />
            </Link>
          </div>
          {resumen.comunicados.ultimos.length === 0 ? (
            <EmptyState
              icon={<Megaphone size={20} />}
              title="Aún no hay comunicados"
              description="Crea el primer comunicado para mantener informada a la comunidad."
              action={
                canWrite ? (
                  <Link to="/comunicados?nuevo=1" className="btn btn-gold btn-sm">
                    <Plus size={14} /> Crear comunicado
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {resumen.comunicados.ultimos.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/comunicados"
                    className="flex items-center justify-between gap-3 rounded-xl border border-line/70 bg-black/15 px-3.5 py-3 transition hover:border-line-strong hover:bg-gold/[0.04]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold tracking-wide text-cream">
                        {c.titulo}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {[c.fecha_texto, c.lugar].filter(Boolean).join(" · ") ||
                          c.motivo ||
                          "Sin detalles"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[0.68rem] text-cream/40">
                      {formatFecha(c.created_at, {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr_0.9fr]">
        <section className="panel p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Send size={17} className="text-gold" />
              <h2 className="font-display text-base font-semibold tracking-wide text-cream">
                Envíos recientes
              </h2>
            </div>
            <Link
              to="/comunicados"
              className="text-xs font-medium text-gold-light transition hover:text-gold"
            >
              Historial
            </Link>
          </div>
          {resumen.envios.recientes.length === 0 ? (
            <p className="py-4 text-sm text-muted">
              Todavía no se ha enviado ningún comunicado por WhatsApp.
            </p>
          ) : (
            <ul className="space-y-2">
              {resumen.envios.recientes.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-cream/90">
                      {e.titulo ?? `Comunicado #${e.id_comunicado}`}
                    </p>
                    <p className="text-[0.7rem] text-muted">
                      {e.enviados}/{e.total} enviados
                      {e.fallidos > 0 ? ` · ${e.fallidos} fallidos` : ""}
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      e.estado === "completado"
                        ? "badge-green"
                        : e.estado === "fallido"
                          ? "badge-red"
                          : e.estado === "en_progreso" || e.estado === "pendiente"
                            ? "badge-amber"
                            : "badge-muted"
                    }`}
                  >
                    {e.estado.replace(/_/g, " ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Tent size={17} className="text-gold" />
              <h2 className="font-display text-base font-semibold tracking-wide text-cream">
                Ranking de grupos
              </h2>
            </div>
            <Link
              to="/campamentos"
              className="text-xs font-medium text-gold-light transition hover:text-gold"
            >
              Ver más
            </Link>
          </div>
          {resumen.campamentos.ranking.length === 0 ? (
            <p className="py-4 text-sm text-muted">
              Aún no hay grupos de campamento con puntaje.
            </p>
          ) : (
            <ol className="space-y-2">
              {resumen.campamentos.ranking.map((g, i) => (
                <li
                  key={g.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line/60 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-xs font-bold text-gold-light">
                      {i + 1}
                    </span>
                    <span className="flex h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: g.color_hex || "#e9c67c" }} />
                    <span className="truncate text-sm text-cream/90">
                      {g.nombre}
                    </span>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold text-gold-light">
                    {g.puntos_total} pts
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="panel flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <Bot size={17} className="text-gold" />
              <h2 className="font-display text-base font-semibold tracking-wide text-cream">
                Pablo por WhatsApp
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              Asistente para consultas y borradores. Solo responde a números
              autorizados y nunca modifica datos.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="badge badge-green">Activo</span>
              <span className="badge badge-muted">
                {resumen.pablo.groq_configurado ? "Groq" : "Reglas locales"}
              </span>
              <span className="badge badge-muted">
                {resumen.pablo.numeros_autorizados}{" "}
                {resumen.pablo.numeros_autorizados === 1 ? "número" : "números"}
              </span>
            </div>
          </div>
          {isAdmin ? (
            <Link to="/whatsapp" className="btn btn-ghost mt-5 w-full">
              Configurar a Pablo
            </Link>
          ) : null}
        </section>
      </div>
    </div>
  );
}
