import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Eye,
  ImageOff,
  MapPin,
  Megaphone,
  Pencil,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { Spinner } from "../../../components/ui/Spinner";
import { formatFecha } from "../../../utils/format";
import { comunicadosService } from "../services/comunicadosService";
import type { Comunicado } from "../interfaces/comunicado.interface";

interface ComunicadoCardProps {
  comunicado: Comunicado;
  canWrite: boolean;
  onVer: (c: Comunicado) => void;
  onEditar: (c: Comunicado) => void;
  onEnviar: (c: Comunicado) => void;
  onEliminar: (c: Comunicado) => void;
}

function ComunicadoThumb({
  id,
  titulo,
  actualizado,
}: {
  id: number;
  titulo: string;
  actualizado: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "160px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let activo = true;
    let objectUrl: string | null = null;
    setFallo(false);
    setUrl(null);
    void comunicadosService
      .imagenBlob(id)
      .then(({ blob }) => {
        if (!activo) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (activo) setFallo(true);
      });
    return () => {
      activo = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // actualizado fuerza una nueva miniatura cuando se edita el comunicado.
  }, [visible, id, actualizado]);

  return (
    <div
      ref={ref}
      className="comunicado-cover relative aspect-[4/3] w-full overflow-hidden"
    >
      {url ? (
        <img
          src={url}
          alt={`Afiche del comunicado ${titulo}`}
          className="h-full w-full object-cover object-top transition duration-500 hover:scale-[1.03]"
          loading="lazy"
        />
      ) : fallo ? (
        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-cream/35">
          <ImageOff size={22} />
          <span className="text-[0.68rem]">Vista previa no disponible</span>
        </div>
      ) : (
        <div className="flex h-full items-center justify-center text-gold/60">
          {visible ? <Spinner size={20} /> : null}
        </div>
      )}
      <div className="comunicado-cover-fade pointer-events-none absolute inset-x-0 bottom-0 h-14" />
    </div>
  );
}

export function ComunicadoCard({
  comunicado,
  canWrite,
  onVer,
  onEditar,
  onEnviar,
  onEliminar,
}: ComunicadoCardProps) {
  const activos = comunicado.participantes.filter((p) => p.seleccionado);
  const vinculados = activos.filter((p) => p.id_joven).length;

  return (
    <article className="panel panel-hover flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={() => onVer(comunicado)}
        className="block w-full text-left focus-visible:outline-offset-[-2px]"
        aria-label={`Ver imagen de ${comunicado.titulo}`}
      >
        <ComunicadoThumb
          id={comunicado.id}
          titulo={comunicado.titulo}
          actualizado={comunicado.updated_at ?? comunicado.created_at}
        />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug tracking-wide text-cream">
            {comunicado.titulo}
          </h3>
          <span className="badge badge-muted shrink-0">
            {formatFecha(comunicado.created_at, {
              day: "2-digit",
              month: "short",
            })}
          </span>
        </div>

        {comunicado.motivo ? (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
            {comunicado.motivo}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-cream/65">
          {comunicado.fecha_texto ? (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={12} className="text-gold/65" />
              {comunicado.fecha_texto}
            </span>
          ) : null}
          {comunicado.lugar ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={12} className="text-gold/65" />
              {comunicado.lugar}
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {activos.length > 0 ? (
            <span className="badge badge-gold">
              <Users size={11} /> {activos.length}{" "}
              {activos.length === 1 ? "participante" : "participantes"}
            </span>
          ) : (
            <span className="badge badge-muted">
              <Megaphone size={11} /> Comunicado general
            </span>
          )}
          {vinculados > 0 ? (
            <span className="badge badge-muted">
              {vinculados} del registro
            </span>
          ) : null}
          {comunicado.bg_mode === "custom" && comunicado.tiene_bg_custom ? (
            <span className="badge badge-muted">Fondo propio</span>
          ) : comunicado.bg_mode === "clean" ? (
            <span className="badge badge-muted">Fondo limpio</span>
          ) : null}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onVer(comunicado)}
          >
            <Eye size={14} /> Ver
          </button>
          {canWrite ? (
            <>
              <button
                type="button"
                className="btn btn-wa btn-sm"
                onClick={() => onEnviar(comunicado)}
              >
                <Send size={13} /> Enviar
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onEditar(comunicado)}
                aria-label={`Editar ${comunicado.titulo}`}
                title="Editar"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm ml-auto text-red-300 hover:text-red-200"
                onClick={() => onEliminar(comunicado)}
                aria-label={`Eliminar ${comunicado.titulo}`}
                title="Eliminar"
              >
                <Trash2 size={14} />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
