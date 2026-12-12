import { useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-600',
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-rose-600',
  },
  info: {
    icon: Info,
    iconClass: 'text-primary',
  },
};

export function ToastContainer({ toasts = [], onDismiss }) {
  const containerRef = useRef(null);

  // Promote toasts to the browser top layer via Popover API so they appear above native <dialog> modals/drawers
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof el.showPopover !== 'function') return;

    try {
      if (toasts.length > 0) {
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
        el.showPopover();
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Fallback safely to fixed z-50 positioning if popover state cannot transition
    }
  }, [toasts]);

  return (
    <div
      ref={containerRef}
      popover="manual"
      aria-live="polite"
      className={cn(
        'fixed inset-auto bottom-4 right-4 z-50 m-0 p-0 border-0 bg-transparent overflow-visible',
        'w-[calc(100%-2rem)] max-w-sm pointer-events-none',
        toasts.length > 0 ? 'flex flex-col gap-2' : 'hidden'
      )}
    >
      {toasts.map((toast) => {
        const config = TOAST_STYLES[toast.variant] || TOAST_STYLES.info;
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-2.5 bg-surface border border-border rounded-xl px-3.5 py-3 shadow-[var(--shadow-dropdown)]"
          >
            <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', config.iconClass)} strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-ink">{toast.title}</p>
              {toast.description ? (
                <p className="text-xs text-ink-muted mt-0.5">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss?.(toast.id)}
              className="text-ink-muted hover:text-ink p-0.5 rounded"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
