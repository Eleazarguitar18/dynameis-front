import { Link } from "react-router";
import { LayoutDashboard, LogIn } from "lucide-react";
import { Logo } from "../../../components/common/Logo";
import { ThemeToggle } from "../../../components/common/ThemeToggle";
import { useAuth } from "../../../context/AuthContext";
import { TableroPuntajes } from "../components/TableroPuntajes";

export default function PublicScoreboardPage() {
  const { user, isParticipante } = useAuth();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-black/25 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/puntajes" className="flex min-w-0 items-center gap-3">
            <Logo size={38} />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold tracking-[0.16em] text-gold-light">
                DYNAMEIS
              </p>
              <p className="truncate text-[0.62rem] uppercase tracking-[0.12em] text-muted">
                Puntajes del campamento
              </p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                to={isParticipante ? "/mi-campamento" : "/dashboard"}
                className="btn btn-ghost btn-sm"
              >
                <LayoutDashboard size={14} />
                <span className="hidden sm:inline">Mi panel</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-gold btn-sm">
                <LogIn size={14} />
                <span className="hidden sm:inline">Iniciar sesión</span>
                <span className="sm:hidden">Ingresar</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-5 animate-rise">
          <p className="text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-gold/80">
            Campamento en vivo
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-wide text-cream sm:text-3xl">
            Puntajes del campamento
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Mira los puntajes de los grupos y el valor de cada actividad
            actualizados en tiempo real. Esta página es pública: no necesitas
            iniciar sesión.
          </p>
        </div>

        <TableroPuntajes />

        <footer className="mt-8 border-t border-line/50 py-5 text-center text-[0.7rem] tracking-wide text-cream/35">
          Dynameis · Sociedad de Jóvenes San Pablo
        </footer>
      </main>
    </div>
  );
}
