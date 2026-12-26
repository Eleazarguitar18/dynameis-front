import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { api, getApiErrorMessage } from "../../../api/http";
import { Logo } from "../../../components/common/Logo";
import { ThemeToggle } from "../../../components/common/ThemeToggle";

type Paso = "solicitar" | "restablecer" | "listo";

export default function RecoverPage() {
  const navigate = useNavigate();
  const [paso, setPaso] = useState<Paso>("solicitar");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");

  const solicitar = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const { data } = await api.post<{ message: string }>(
        "/auth/forgot-password",
        { email: email.trim() },
      );
      setMensaje(data.message);
      setPaso("restablecer");
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "No se pudo solicitar el código de recuperación.",
        ),
      );
    } finally {
      setCargando(false);
    }
  };

  const restablecer = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (codigo.trim().length !== 6) {
      setError("El código debe tener exactamente 6 dígitos.");
      return;
    }
    if (nueva.length < 8) {
      setError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (nueva !== confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setCargando(true);
    try {
      await api.post("/auth/reset-password", {
        email: email.trim(),
        codigo: codigo.trim(),
        nueva_password: nueva,
      });
      setPaso("listo");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo restablecer la contraseña."),
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle withLabel />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-7 flex items-center justify-center gap-3">
          <Logo size={46} />
          <div>
            <p className="font-display text-lg font-bold tracking-[0.18em] text-gold-light">
              DYNAMEIS
            </p>
            <p className="text-[0.68rem] uppercase tracking-[0.16em] text-muted">
              Sociedad de Jóvenes San Pablo
            </p>
          </div>
        </div>

        <div className="panel p-6 sm:p-8">
          {paso === "solicitar" ? (
            <>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold">
                <Mail size={20} />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-wide text-cream">
                Recuperar contraseña
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Escribe tu correo y, si está registrado, recibirás un código de
                6 dígitos válido por 15 minutos.
              </p>
              <form onSubmit={solicitar} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="rec-email" className="field-label">
                    Correo electrónico
                  </label>
                  <input
                    id="rec-email"
                    type="email"
                    className="field-input"
                    placeholder="tu@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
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
                <button
                  type="submit"
                  className="btn btn-gold w-full"
                  disabled={cargando}
                >
                  {cargando ? (
                    <Loader2 size={16} className="animate-spin-slow" />
                  ) : null}
                  Enviar código
                </button>
              </form>
            </>
          ) : null}

          {paso === "restablecer" ? (
            <>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold">
                <KeyRound size={20} />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-wide text-cream">
                Ingresa el código
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {mensaje ||
                  "Revisa tu correo y escribe el código recibido para crear una nueva contraseña."}
              </p>
              <form onSubmit={restablecer} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="rec-codigo" className="field-label">
                    Código de 6 dígitos
                  </label>
                  <input
                    id="rec-codigo"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="field-input tracking-[0.4em]"
                    placeholder="000000"
                    value={codigo}
                    onChange={(e) =>
                      setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    autoComplete="one-time-code"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="rec-nueva" className="field-label">
                    Nueva contraseña
                  </label>
                  <input
                    id="rec-nueva"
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
                  <label htmlFor="rec-confirmar" className="field-label">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    id="rec-confirmar"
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
                <button
                  type="submit"
                  className="btn btn-gold w-full"
                  disabled={cargando}
                >
                  {cargando ? (
                    <Loader2 size={16} className="animate-spin-slow" />
                  ) : null}
                  Restablecer contraseña
                </button>
                <button
                  type="button"
                  className="btn btn-ghost w-full"
                  onClick={() => {
                    setPaso("solicitar");
                    setError(null);
                    setCodigo("");
                  }}
                  disabled={cargando}
                >
                  Solicitar otro código
                </button>
              </form>
            </>
          ) : null}

          {paso === "listo" ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-400/10 text-emerald-300">
                <ShieldCheck size={22} />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-wide text-cream">
                Contraseña actualizada
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Ya puedes iniciar sesión con tu nueva contraseña.
              </p>
              <button
                type="button"
                className="btn btn-gold mt-6 w-full"
                onClick={() => navigate("/login", { replace: true })}
              >
                <CheckCircle2 size={16} /> Ir a iniciar sesión
              </button>
            </div>
          ) : null}

          {paso !== "listo" ? (
            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-gold-light underline-offset-4 transition hover:text-gold hover:underline"
              >
                <ArrowLeft size={14} /> Volver a iniciar sesión
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
