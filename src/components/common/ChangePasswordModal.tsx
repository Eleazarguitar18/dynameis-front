import { useState } from "react";
import type { FormEvent } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../api/http";
import { Modal } from "../ui/Modal";
import { useToast } from "../ui/Toast";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const toast = useToast();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setActual("");
    setNueva("");
    setConfirmar("");
    setError(null);
  };

  const cerrar = () => {
    if (guardando) return;
    reset();
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (nueva.length < 8) {
      setError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (nueva !== confirmar) {
      setError("La confirmación no coincide con la nueva contraseña.");
      return;
    }
    setGuardando(true);
    try {
      await api.post("/auth/change-password", {
        password_actual: actual,
        password_nueva: nueva,
      });
      toast.success("Contraseña actualizada correctamente.");
      reset();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo cambiar la contraseña."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title="Cambiar contraseña"
      description="Usa al menos 8 caracteres. La nueva contraseña se aplica de inmediato."
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="change-password-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={15} className="animate-spin-slow" />
            ) : (
              <KeyRound size={15} />
            )}
            Guardar contraseña
          </button>
        </>
      }
    >
      <form id="change-password-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="field-label" htmlFor="cp-actual">
            Contraseña actual
          </label>
          <input
            id="cp-actual"
            type="password"
            className="field-input"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <div>
          <label className="field-label" htmlFor="cp-nueva">
            Nueva contraseña
          </label>
          <input
            id="cp-nueva"
            type="password"
            className="field-input"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <div>
          <label className="field-label" htmlFor="cp-confirmar">
            Confirmar nueva contraseña
          </label>
          <input
            id="cp-confirmar"
            type="password"
            className="field-input"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-sm text-red-200"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
