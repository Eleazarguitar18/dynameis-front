import { useCallback, useEffect, useState } from "react";
import { CircleAlert, Loader2, Sparkles, Trophy } from "lucide-react";
import { getApiErrorMessage } from "../../../api/http";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { PageHeader } from "../../../components/common/PageHeader";
import { TableroPuntajes } from "../components/TableroPuntajes";
import { puntajesService } from "../services/puntajesService";
import type { MiGrupoParticipante } from "../interfaces/tablero.interface";

function primerNombre(nombre?: string): string {
  if (!nombre) return "";
  return nombre.split(" ")[0] ?? "";
}

export default function ParticipantePage() {
  const { user } = useAuth();
  const { lastDataChange } = useSocket();
  const [mi, setMi] = useState<MiGrupoParticipante | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      const data = await puntajesService.miGrupo();
      setMi(data);
      setError(null);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "No se pudo obtener tu grupo en el campamento.",
        ),
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!lastDataChange) return;
    if (
      !["campamento", "grupo", "puntuacion"].includes(lastDataChange.entity)
    ) {
      return;
    }
    const timer = window.setTimeout(() => void cargar(true), 300);
    return () => window.clearTimeout(timer);
  }, [lastDataChange, cargar]);

  const colorGrupo = mi?.grupo?.color_hex || "#e9c67c";

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Participante"
        title={`Hola, ${primerNombre(user?.name) || "bienvenido"}`}
        subtitle="Aquí ves en tiempo real los puntajes de los grupos y el valor de cada actividad de tu campamento."
      />

      {cargando && !mi ? (
        <div className="panel flex items-center gap-2 p-5 text-sm text-muted">
          <Loader2 size={16} className="animate-spin-slow text-gold" />
          Cargando tu grupo del campamento...
        </div>
      ) : error && !mi ? (
        <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void cargar()}
          >
            Reintentar
          </button>
        </div>
      ) : mi?.vinculado && mi.asignado && mi.grupo ? (
        <section
          className="panel flex flex-wrap items-center gap-4 p-4 sm:p-5"
          style={{ borderColor: `${colorGrupo}99` }}
        >
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
            style={{
              borderColor: `${colorGrupo}88`,
              backgroundColor: `${colorGrupo}22`,
              color: colorGrupo,
            }}
          >
            <Trophy size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-gold/80">
              <Sparkles size={12} /> Tu grupo
            </p>
            <p className="mt-0.5 font-display text-xl font-bold tracking-wide text-cream">
              {mi.grupo.nombre}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
              {mi.message} Tu grupo está resaltado en la tabla de posiciones.
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold text-gold-light">
              {mi.grupo.puntos_total}
            </p>
            <p className="text-[0.64rem] uppercase tracking-[0.12em] text-cream/45">
              puntos actuales
            </p>
          </div>
        </section>
      ) : (
        <section className="panel flex items-start gap-3 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
            <CircleAlert size={19} />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-cream">
              Tu cuenta aún no tiene un grupo asignado
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              {mi?.message ||
                "Tu cuenta no está vinculada a un joven del campamento. Igual puedes ver los puntajes en tiempo real; si crees que es un error, avisa a tu líder."}
            </p>
          </div>
        </section>
      )}

      <TableroPuntajes
        idCampamentoInicial={mi?.id_campamento ?? null}
        idGrupoResaltado={mi?.id_grupo ?? null}
      />
    </div>
  );
}
