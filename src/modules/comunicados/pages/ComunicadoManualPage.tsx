import { useNavigate } from "react-router";
import { ComunicadoEditorModal } from "../components/ComunicadoEditorModal";

export default function ComunicadoManualPage() {
  const navigate = useNavigate();

  return (
    <ComunicadoEditorModal
      open
      variant="page"
      comunicado={null}
      onClose={() => navigate("/comunicados/nuevo")}
      onSaved={() => navigate("/comunicados", { replace: true })}
    />
  );
}
