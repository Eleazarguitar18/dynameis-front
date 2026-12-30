import { Menu } from "lucide-react";
import { useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { WhatsAppStatusPill } from "../components/common/WhatsAppStatusPill";
import { ThemeToggle } from "../components/common/ThemeToggle";
import { iniciales } from "../utils/format";

const TITULOS: Array<{ prefijo: string; titulo: string }> = [
  { prefijo: "/dashboard", titulo: "Panel" },
  { prefijo: "/jovenes", titulo: "Jóvenes" },
  { prefijo: "/comunicados", titulo: "Comunicados" },
  { prefijo: "/campamentos", titulo: "Campamentos" },
  { prefijo: "/mi-campamento", titulo: "Mis puntajes" },
  { prefijo: "/whatsapp", titulo: "WhatsApp y Pablo" },
  { prefijo: "/usuarios", titulo: "Usuarios" },
  { prefijo: "/configuracion", titulo: "Configuración" },
];

interface TopbarProps {
  onOpenSidebar: () => void;
}

export function Topbar({ onOpenSidebar }: TopbarProps) {
  const { user, isParticipante } = useAuth();
  const { pathname } = useLocation();
  const titulo =
    TITULOS.find((t) => pathname.startsWith(t.prefijo))?.titulo ?? "Dynameis";

  return (
    <header className="sticky top-0 z-30 topbar-shell border-b border-line backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            onClick={onOpenSidebar}
            aria-label="Abrir menú de navegación"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-gold/70">
              Dynameis
            </p>
            <p className="truncate font-display text-base font-semibold tracking-wide text-cream">
              {titulo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {!isParticipante ? <WhatsAppStatusPill /> : null}
          <ThemeToggle />
          <div className="flex items-center gap-2 rounded-full border border-line bg-black/20 py-1 pl-1 pr-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-[0.66rem] font-semibold text-gold-light">
              {iniciales(user?.name)}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="max-w-[140px] truncate text-xs font-medium text-cream">
                {user?.name}
              </p>
              <p className="text-[0.64rem] text-muted">{user?.roleName}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
