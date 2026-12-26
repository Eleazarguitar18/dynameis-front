import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/common/Logo";
import { Spinner } from "../components/ui/Spinner";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6">
        <Logo size={58} />
        <div className="flex items-center gap-2 text-sm text-muted">
          <Spinner size={17} className="text-gold" />
          Verificando sesión...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
