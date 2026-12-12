import { cn } from '../../utils/cn';

export function Tabs({ items = [], value, onChange, variant = 'underline', className }) {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={cn(
          'inline-flex items-center p-0.5 bg-surface-subtle border border-border rounded-lg',
          className
        )}
      >
        {items.map((item) => {
          const active = item.value === value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange?.(item.value)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all duration-150',
                active
                  ? 'bg-surface text-ink shadow-[var(--shadow-card)]'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" /> : null}
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn('flex items-center gap-1 border-b border-border', className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(item.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 px-3 py-2.5 text-[13.5px] font-medium transition-colors duration-150 -mb-px border-b-2',
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-ink-secondary hover:text-ink hover:border-border-strong'
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" /> : null}
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span
                className={cn(
                  'ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] tabular-nums',
                  active
                    ? 'bg-primary-50 text-primary-700'
                    : 'bg-surface-subtle text-ink-muted'
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
