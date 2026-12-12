import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200/90',
  cobalt: 'bg-primary-50 text-primary-700 border-primary-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function Badge({
  children,
  variant = 'neutral',
  dotClass,
  icon: Icon,
  pill = false,
  className,
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-medium leading-4 whitespace-nowrap',
        pill ? 'rounded-full' : 'rounded-md',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
    >
      {dotClass ? (
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotClass)} aria-hidden="true" />
      ) : null}
      {Icon ? <Icon className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
