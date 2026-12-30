import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageCircle,
  Settings,
  ShieldCheck,
  Tent,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { RolNombre } from "../context/AuthContext";
import { Logo } from "../components/common/Logo";
import { ChangePasswordModal } from "../components/common/ChangePasswordModal";
import { iniciales } from "../utils/format";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: RolNombre[];
}

const ROLES_GESTION: RolNombre[] = ["Administrador", "Operador", "Usuario"];

const GRUPO_GENERAL: NavItem[] = [
  {
    to: "/dashboard",
    label: "Panel",
    icon: LayoutDashboard,
    roles: ROLES_GESTION,
  },
  { to: "/jovenes", label: "Jóvenes", icon: Users, roles: ROLES_GESTION },
  {
    to: "/comunicados",
    label: "Comunicados",
    icon: Megaphone,
    roles: ROLES_GESTION,
  },
  {
    to: "/campamentos",
    label: "Campamentos",
    icon: Tent,
    roles: ROLES_GESTION,
  },
  {
    to: "/mi-campamento",
    label: "Mis puntajes",
    icon: Trophy,
    roles: ["Participante"],
  },
];

const GRUPO_ADMIN: NavItem[] = [
  {
    to: "/whatsapp",
    label: "WhatsApp y Pablo",
    icon: MessageCircle,
    roles: ["Administrador", "Operador"],
  },
  {
    to: "/usuarios",
    label: "Usuarios",
    icon: ShieldCheck,
    roles: ["Administrador"],
  },
  {
    to: "/configuracion",
    label: "Configuración",
    icon: Settings,
    roles: ["Administrador"],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [passwordOpen, setPasswordOpen] = useState(false);

  const rol = (user?.roleName ?? "") as RolNombre;
  const itemsGeneral = GRUPO_GENERAL.filter(
    (item) => !item.roles || item.roles.includes(rol),
  );
  const itemsAdmin = GRUPO_ADMIN.filter(
    (item) => !item.roles || item.roles.includes(rol),
  );

  const cerrarSesion = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={({ isActive }) =>
          `nav-item ${isActive ? "nav-item-active" : ""}`
        }
      >
        <Icon size={17} className="shrink-0" />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Cerrar menú lateral"
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col sidebar-shell border-r border-line transition-transform duration-200 ease-out lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Navegación principal"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size={42} />
            <div className="min-w-0">
              <p className="font-display text-[1.05rem] font-bold tracking-[0.14em] text-gold-light">
                DYNAMEIS
              </p>
              <p className="truncate text-[0.68rem] uppercase tracking-[0.12em] text-muted">
                Jóvenes · San Pablo
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            onClick={onClose}
            aria-label="Cerrar menú"
          >
            <X size={17} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-cream/35">
            {rol === "Participante" ? "Mi campamento" : "Comunidad"}
          </p>
          <div className="space-y-1">{itemsGeneral.map(renderItem)}</div>

          {itemsAdmin.length ? (
            <>
              <p className="px-3 pb-2 pt-6 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-cream/35">
                Administración
              </p>
              <div className="space-y-1">{itemsAdmin.map(renderItem)}</div>
            </>
          ) : null}
        </nav>

        <div className="border-t border-line p-3">
          <div className="rounded-xl border border-line bg-black/20 p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/35 bg-gold/10 font-display text-[0.78rem] font-semibold text-gold-light">
                {iniciales(user?.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-cream">
                  {user?.name ?? "Usuario"}
                </p>
                <p className="truncate text-[0.7rem] text-muted">
                  {user?.roleName ?? ""}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPasswordOpen(true)}
              >
                <KeyRound size={13} /> Contraseña
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={cerrarSesion}
              >
                <LogOut size={13} /> Salir
              </button>
            </div>
          </div>
        </div>
      </aside>

      <ChangePasswordModal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
      />
    </>
  );
}
