import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { Spinner } from "../ui/Spinner";

export function LoadingState({ label = "Cargando..." }: { label?: string }) {
  return (
    <div
      className="panel flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
      role="status"
      aria-live="polite"
    >
      <Spinner size={26} className="text-gold" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="panel flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
      role="alert"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-red-400/35 bg-red-400/10 text-red-300">
        <AlertTriangle size={20} />
      </div>
      <div>
        <p className="font-medium text-cream">No se pudo cargar la información</p>
        <p className="mt-1 max-w-lg text-sm text-muted">{message}</p>
      </div>
      {onRetry ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Reintentar
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-gold/5 text-gold/85">
        {icon ?? <Inbox size={21} />}
      </div>
      <p className="font-display text-base font-semibold tracking-wide text-cream">
        {title}
      </p>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
