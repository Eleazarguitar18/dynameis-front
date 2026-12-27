import { useNavigate } from "react-router";
import { ComunicadoEditorModal } from "../components/ComunicadoEditorModal";

export default function ComunicadoNuevoPage() {
  const navigate = useNavigate();

  return (
    <ComunicadoEditorModal
      open
      variant="page"
      comunicado={null}
      onClose={() => navigate("/comunicados")}
      onSaved={() => navigate("/comunicados", { replace: true })}
    />
  );
}
