import type { ReactNode } from "react";
import { Link } from "react-router";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import type { RolNombre } from "../../context/AuthContext";

interface RoleGuardProps {
  roles: RolNombre[];
  children: ReactNode;
  fallback?: ReactNode;
}

export function RoleGuard({ roles, children, fallback }: RoleGuardProps) {
  const { user, isParticipante } = useAuth();
  const roleName = (user?.roleName ?? "") as RolNombre;
  const inicio = isParticipante ? "/mi-campamento" : "/dashboard";
  if (!roles.includes(roleName)) {
    if (fallback) return <>{fallback}</>;
    return (
      <div className="panel mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold">
          <ShieldAlert size={22} />
        </div>
        <h2 className="font-display text-xl font-semibold text-cream">
          Acceso restringido
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tu rol actual no tiene permisos para esta sección. Si necesitas
          acceso, solicítalo a un administrador.
        </p>
        <Link to={inicio} className="btn btn-ghost mt-5">
          {isParticipante ? "Ir a mis puntajes" : "Volver al panel"}
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
