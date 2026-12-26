import { Link } from "react-router";
import { Logo } from "./Logo";

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <Logo size={54} />
      <p className="mt-6 font-display text-6xl font-bold tracking-widest text-gold/30">
        404
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-wide text-cream">
        Página no encontrada
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        La dirección que buscaste no existe o fue movida. Vuelve al panel para
        continuar.
      </p>
      <Link to="/dashboard" className="btn btn-gold mt-6">
        Volver al panel
      </Link>
    </div>
  );
}
