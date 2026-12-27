import { useEffect, useState } from "react";
import {
  CalendarDays,
  ClipboardCopy,
  Download,
  MapPin,
  MessageSquareText,
  Users,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import {
  copiarImagenDataUrl,
  copiarTexto,
  descargarArchivo,
} from "../../../utils/clipboard";
import { comunicadosService } from "../services/comunicadosService";
import type { Comunicado } from "../interfaces/comunicado.interface";

interface ComunicadoImagenModalProps {
  comunicado: Comunicado | null;
  onClose: () => void;
}

function blobADataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(blob);
  });
}

export function ComunicadoImagenModal({
  comunicado,
  onClose,
}: ComunicadoImagenModalProps) {
  const toast = useToast();
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState("comunicado.png");
  const [altura, setAltura] = useState(0);
  const [ancho, setAncho] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!comunicado) return;
    let activo = true;
    setDataUrl(null);
    setError(null);
    setCargando(true);
    void comunicadosService
      .imagenBlob(comunicado.id)
      .then(async ({ blob, filename: name }) => {
        const url = await blobADataUrl(blob);
        if (!activo) return;
        setDataUrl(url);
        setFilename(name);
      })
      .catch((err) => {
        if (activo) {
          setError(
            getApiErrorMessage(err, "No se pudo generar la imagen del comunicado."),
          );
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [comunicado]);

  const copiarImagen = async () => {
    if (!dataUrl) return;
    const ok = await copiarImagenDataUrl(dataUrl);
    if (ok) toast.success("Imagen copiada al portapapeles.");
    else toast.error("Tu navegador no permitió copiar la imagen.");
  };

  const copiarMensaje = async () => {
    if (!comunicado) return;
    const ok = await copiarTexto(comunicado.mensaje ?? "");
    if (ok) toast.success("Mensaje copiado al portapapeles.");
    else toast.error("No se pudo copiar el mensaje.");
  };

  return (
    <Modal
      open={Boolean(comunicado)}
      onClose={onClose}
      title={comunicado?.titulo ?? "Comunicado"}
      description="Imagen lista para compartir y mensaje para WhatsApp."
      size="xl"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void copiarMensaje()}
            disabled={!comunicado}
          >
            <ClipboardCopy size={15} /> Copiar mensaje
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void copiarImagen()}
            disabled={!dataUrl}
          >
            <ClipboardCopy size={15} /> Copiar imagen
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              if (dataUrl) descargarArchivo(dataUrl, filename);
            }}
            disabled={!dataUrl}
          >
            <Download size={15} /> Descargar PNG
          </button>
        </>
      }
    >
      {comunicado ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-line-strong bg-input">
            <div className="aspect-[3/4] w-full">
              {cargando ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted">
                  <Spinner size={24} className="text-gold" />
                  Generando imagen...
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-red-200"
                >
                  {error}
                </div>
              ) : dataUrl ? (
                <img
                  src={dataUrl}
                  alt={`Afiche del comunicado ${comunicado.titulo}`}
                  className="h-full w-full object-contain"
                  onLoad={(e) => {
                    setAncho(e.currentTarget.naturalWidth);
                    setAltura(e.currentTarget.naturalHeight);
                  }}
                />
              ) : null}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-gold/75">
                {comunicado.titulo}
              </p>
              {comunicado.motivo ? (
                <p className="mt-1.5 text-sm leading-relaxed text-cream/85">
                  {comunicado.motivo}
                </p>
              ) : null}
              {ancho && altura ? (
                <p className="mt-1 text-xs text-cream/40">
                  {ancho} × {altura} px · PNG
                </p>
              ) : null}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {comunicado.fecha_texto ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-black/15 px-3 py-2.5">
                  <CalendarDays size={15} className="mt-0.5 shrink-0 text-gold/70" />
                  <div className="min-w-0">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Fecha
                    </p>
                    <p className="mt-0.5 text-sm text-cream/90">
                      {comunicado.fecha_texto}
                    </p>
                  </div>
                </div>
              ) : null}
              {comunicado.lugar ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-black/15 px-3 py-2.5">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-gold/70" />
                  <div className="min-w-0">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
                      Lugar
                    </p>
                    <p className="mt-0.5 text-sm text-cream/90">
                      {comunicado.lugar}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {comunicado.participantes.length > 0 ? (
              <div>
                <p className="mb-2 flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                  <Users size={14} className="text-gold/70" /> Participantes
                </p>
                <ul className="flex flex-wrap gap-1.5">
                  {comunicado.participantes.map((p) => (
                    <li
                      key={p.id ?? `${p.nombre}-${p.orden}`}
                      className={`badge ${
                        p.seleccionado ? "badge-gold" : "badge-muted line-through"
                      }`}
                      title={p.seleccionado ? "Incluido" : "Excluido"}
                    >
                      {p.nombre}
                      {p.rol ? ` · ${p.rol}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-black/15 px-3 py-1 text-xs text-cream/60">
                <Users size={12} className="text-gold/60" /> Comunicado general
                (sin participantes en el afiche)
              </p>
            )}

            <div>
              <p className="mb-2 flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-cream/55">
                <MessageSquareText size={14} className="text-gold/70" /> Mensaje
                de WhatsApp
              </p>
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line/70 bg-black/20 px-3.5 py-3 font-sans text-xs leading-relaxed text-cream/85">
                {comunicado.mensaje}
              </pre>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
