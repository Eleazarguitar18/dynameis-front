import { useState } from "react";
import { Check, ClipboardCopy, KeyRound, Mail, MailWarning } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { copiarTexto } from "../../../utils/clipboard";
import type { CorreoResultado } from "../interfaces/usuario.interface";

interface CredencialesModalProps {
  open: boolean;
  title: string;
  description?: string;
  passwordTemporal: string | null;
  correo: CorreoResultado | null;
  onClose: () => void;
}

export function CredencialesModal({
  open,
  title,
  description,
  passwordTemporal,
  correo,
  onClose,
}: CredencialesModalProps) {
  const toast = useToast();
  const [copiada, setCopiada] = useState(false);

  const copiar = async () => {
    if (!passwordTemporal) return;
    const ok = await copiarTexto(passwordTemporal);
    if (ok) {
      setCopiada(true);
      toast.success("Contraseña copiada al portapapeles.");
      window.setTimeout(() => setCopiada(false), 2200);
    } else {
      toast.error("No se pudo copiar la contraseña.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <button type="button" className="btn btn-gold" onClick={onClose}>
          Entendido
        </button>
      }
    >
      <div className="space-y-4">
        {passwordTemporal ? (
          <div className="rounded-xl border border-gold/40 bg-gold/[0.07] p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-light">
              <KeyRound size={14} /> Contraseña temporal
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <code className="min-w-0 flex-1 select-all break-all rounded-lg border border-line bg-input px-3 py-2.5 font-mono text-sm text-cream">
                {passwordTemporal}
              </code>
              <button
                type="button"
                className="btn btn-ghost btn-icon shrink-0"
                onClick={() => void copiar()}
                aria-label="Copiar contraseña temporal"
                title="Copiar contraseña"
              >
                {copiada ? (
                  <Check size={16} className="text-emerald-300" />
                ) : (
                  <ClipboardCopy size={16} />
                )}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Compártela por un medio seguro. No se volverá a mostrar. El
              usuario puede cambiarla desde «Contraseña» en el menú lateral.
            </p>
          </div>
        ) : null}

        {correo ? (
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${
              correo.enviado
                ? "border-emerald-400/30 bg-emerald-400/[0.07] text-emerald-100/90"
                : "border-amber-400/30 bg-amber-400/[0.07] text-amber-100/90"
            }`}
          >
            {correo.enviado ? (
              <Mail size={16} className="mt-0.5 shrink-0" />
            ) : (
              <MailWarning size={16} className="mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-medium">
                {correo.enviado
                  ? `Correo enviado (${correo.driver})`
                  : `No se pudo enviar el correo (${correo.driver})`}
              </p>
              {correo.driver === "log" && correo.enviado ? (
                <p className="mt-0.5 text-xs leading-relaxed opacity-80">
                  El servidor está en modo desarrollo: el correo quedó
                  registrado en el log y la vista previa en el backend.
                </p>
              ) : null}
              {correo.error ? (
                <p className="mt-0.5 break-words text-xs leading-relaxed opacity-80">
                  {correo.error}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {!passwordTemporal && !correo ? (
          <p className="text-sm text-muted">Operación completada.</p>
        ) : null}
      </div>
    </Modal>
  );
}
