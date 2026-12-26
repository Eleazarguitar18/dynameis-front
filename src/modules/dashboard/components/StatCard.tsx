import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
}

export function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <div className="panel panel-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-cream/55">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl font-bold leading-none text-cream">
            {value}
          </p>
          {hint ? (
            <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p>
          ) : null}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}
