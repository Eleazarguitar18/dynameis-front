import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Trophy,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { Logo } from "../../../components/common/Logo";
import { ThemeToggle } from "../../../components/common/ThemeToggle";

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && user) {
    const destino =
      user.roleName === "Participante"
        ? "/mi-campamento"
        : from && from !== "/login"
          ? from
          : "/dashboard";
    return <Navigate to={destino} replace />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const usuario = await login(email, password);
      const destino =
        usuario.roleName === "Participante"
          ? "/mi-campamento"
          : from && from !== "/login"
            ? from
            : "/dashboard";
      navigate(destino, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar sesión. Intenta nuevamente.",
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.02fr_1fr]">
      {/* Lado visual */}
      <section className="auth-hero relative hidden overflow-hidden border-r border-line/40 lg:flex lg:flex-col lg:justify-between">
        <div
          className="auth-hero-art pointer-events-none absolute -right-16 top-24 w-[540px] max-w-[64%] opacity-95 xl:top-28 xl:w-[620px]"
          style={{
            maskImage:
              "radial-gradient(ellipse at center, #000 46%, transparent 74%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at center, #000 46%, transparent 74%)",
          }}
          aria-hidden="true"
        >
          <img
            src="/images/hero-emblem.jpg"
            alt=""
            className="h-auto w-full select-none"
          />
        </div>
        <div className="auth-hero-fade pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-10 top-10 bottom-10 rounded-[26px] border border-gold/15" />
        <div className="pointer-events-none absolute inset-x-12 top-12 bottom-12 rounded-[20px] border border-gold/[0.07]" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <Logo size={46} />
            <div>
              <p className="font-display text-lg font-bold tracking-[0.18em] text-gold-light">
                DYNAMEIS
              </p>
              <p className="text-[0.68rem] uppercase tracking-[0.18em] text-cream/60">
                Sociedad de Jóvenes San Pablo
              </p>
            </div>
          </div>

          <div className="max-w-lg">
            <div className="mb-5 h-px w-28 bg-gradient-to-r from-gold to-transparent" />
            <h1 className="font-display text-4xl font-bold leading-tight tracking-wide text-cream xl:text-5xl">
              Camina con nosotros y{" "}
              <span className="gold-text">brilla en comunidad</span>
            </h1>
            <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-cream/70">
              Jóvenes, comunicados, WhatsApp y campamentos en un solo lugar
              para servir mejor a la Sociedad de Jóvenes San Pablo.
            </p>
            <p className="auth-quote mt-8 font-display text-sm tracking-[0.16em] text-gold/80">
              “Esfuérzate y sé valiente” · Josué 1:9
            </p>
          </div>

          <p className="text-xs tracking-wide text-cream/40">
            Dynameis · Gestión para la comunidad de jóvenes
          </p>
        </div>
      </section>

      {/* Formulario */}
      <section className="relative flex min-h-dvh items-center justify-center px-4 py-16 sm:px-8">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle withLabel />
        </div>
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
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
            <p className="mb-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold/80">
              Bienvenido
            </p>
            <h2 className="font-display text-2xl font-bold tracking-wide text-cream">
              Inicia sesión
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Ingresa con el correo y la contraseña asignados por tu
              administrador.
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <div>
                <label htmlFor="login-email" className="field-label">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
                  />
                  <input
                    id="login-email"
                    type="email"
                    className="field-input pl-9"
                    placeholder="tu@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    inputMode="email"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="field-label">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    className="field-input pl-9 pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-cream/40 transition hover:bg-white/5 hover:text-cream"
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                className="btn btn-gold w-full"
                disabled={enviando}
              >
                {enviando ? (
                  <Loader2 size={16} className="animate-spin-slow" />
                ) : null}
                {enviando ? "Ingresando..." : "Ingresar"}
                {!enviando ? <ArrowRight size={16} /> : null}
              </button>
            </form>

            <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm">
              <Link
                to="/recuperar"
                className="font-medium text-gold-light underline-offset-4 transition hover:text-gold hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
              <Link
                to="/puntajes"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cream/80 underline-offset-4 transition hover:text-gold hover:underline"
              >
                <Trophy size={14} className="text-gold" /> Ver puntajes del
                campamento en vivo
              </Link>
              <p className="text-xs leading-relaxed text-cream/40">
                Las cuentas son creadas por un administrador. Si no tienes
                acceso, solicítalo a tu líder.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
