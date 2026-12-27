import { useState } from "react";
import { useNavigate } from "react-router";
import type { Comunicado } from "../interfaces/comunicado.interface";
import { ComunicadoEditorModal } from "../components/ComunicadoEditorModal";
import { EnviarComunicadoModal } from "../components/EnviarComunicadoModal";

export default function ComunicadoManualPage() {
  const navigate = useNavigate();
  const [creado, setCreado] = useState<Comunicado | null>(null);
  const [enviar, setEnviar] = useState<Comunicado | null>(null);

  return (
    <>
      <ComunicadoEditorModal
        open
        variant="page"
        comunicado={creado}
        onClose={() => navigate("/comunicados/nuevo")}
        onSaved={(guardado, meta) => {
          setCreado(guardado);
          if (!meta?.enviando) navigate("/comunicados", { replace: true });
        }}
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
