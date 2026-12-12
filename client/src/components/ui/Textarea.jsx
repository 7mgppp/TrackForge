import { cn } from '../../utils/cn';

export function Textarea({ hasError = false, rows = 3, className, ...props }) {
  return (
    <textarea
      rows={rows}
      aria-invalid={hasError ? 'true' : undefined}
      className={cn(
        'w-full bg-surface text-ink placeholder:text-ink-subtle border border-border rounded-lg px-3 py-2 text-[13.5px] leading-5 transition-colors duration-150',
        'hover:border-border-strong focus:border-primary focus:ring-3 focus:ring-primary/15 focus:outline-none',
        'disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed resize-y',
        hasError && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15',
        className
      )}
      {...props}
    />
  );
}
