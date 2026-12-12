import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export function Select({ size = 'md', hasError = false, className, children, ...props }) {
  return (
    <div className="relative">
      <select
        aria-invalid={hasError ? 'true' : undefined}
        className={cn(
          'w-full appearance-none bg-surface text-ink border border-border rounded-lg pl-3 pr-8 transition-colors duration-150',
          'hover:border-border-strong focus:border-primary focus:ring-3 focus:ring-primary/15 focus:outline-none',
          'disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed',
          size === 'sm' ? 'h-8 text-xs' : 'h-9 text-[13.5px]',
          hasError && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
}
