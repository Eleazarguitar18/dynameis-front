import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { PageHeader } from "../../../components/common/PageHeader";
import { Spinner } from "../../../components/ui/Spinner";
import { getApiErrorMessage } from "../../../api/http";
import { comunicadosService } from "../services/comunicadosService";
import type { Comunicado } from "../interfaces/comunicado.interface";
import { ComunicadoEditorModal } from "../components/ComunicadoEditorModal";
import { EnviarComunicadoModal } from "../components/EnviarComunicadoModal";

export default function ComunicadoEditarPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [comunicado, setComunicado] = useState<Comunicado | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const [enviar, setEnviar] = useState<Comunicado | null>(null);

  const idNumerico = Number(id);

  useEffect(() => {
    if (!id || !Number.isFinite(idNumerico) || idNumerico <= 0) {
      setComunicado(null);
      setError("El identificador del comunicado no es válido.");
      setCargando(false);
      return;
    }
    let activo = true;
    setCargando(true);
    setError(null);
    void comunicadosService
      .obtener(idNumerico)
      .then((data) => {
        if (activo) setComunicado(data);
      })
      .catch((err) => {
        if (!activo) return;
        setComunicado(null);
        setError(
          getApiErrorMessage(err, "No se pudo cargar el comunicado a editar."),
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [id, idNumerico, recarga]);

  if (cargando) {
    return (
      <div className="animate-rise">
        <PageHeader
          eyebrow="Comunicación"
          title="Editar comunicado"
          subtitle="Cargando los datos del comunicado..."
        />
        <div className="panel flex items-center justify-center gap-3 p-10 text-sm text-muted">
          <Spinner size={18} className="text-gold" /> Cargando comunicado...
        </div>
      </div>
    );
  }

  if (error || !comunicado) {
    return (
      <div className="animate-rise">
        <PageHeader
          eyebrow="Comunicación"
          title="Editar comunicado"
          subtitle="No se pudo abrir el comunicado seleccionado."
        />
        <div className="panel space-y-4 p-6">
          <p
            role="alert"
            className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
          >
            {error ?? "No se encontró el comunicado."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => setRecarga((n) => n + 1)}
            >
              <RefreshCw size={15} /> Reintentar
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate("/comunicados")}
            >
              <ArrowLeft size={15} /> Volver a comunicados
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ComunicadoEditorModal
        open
        variant="page"
        comunicado={comunicado}
        onClose={() => navigate("/comunicados")}
        onSaved={() => undefined}
        onSend={(guardado) => setEnviar(guardado)}
      />

      <EnviarComunicadoModal
        open={Boolean(enviar)}
        comunicado={enviar}
        onClose={() => setEnviar(null)}
        onSent={(envio) => {
          setEnviar(null);
          navigate(`/comunicados?envio=${envio.id}`, { replace: true });
        }}
      />
    </>
  );
}
