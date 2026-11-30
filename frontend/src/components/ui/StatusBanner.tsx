import { CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';

interface StatusBannerProps {
  title?: string;
  message: ReactNode;
}

/**
 * Banner reutilizável de feedback positivo com anúncio acessível (`role="status"`).
 */
export function StatusBanner({ title, message }: StatusBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="space-y-0.5 min-w-0">
        {title ? <p className="font-semibold text-(--text-primary)">{title}</p> : null}
        <div className={title ? 'text-(--text-secondary)' : 'text-(--text-primary)'}>{message}</div>
      </div>
    </div>
  );
}
