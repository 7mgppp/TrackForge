import { cn } from '../../utils/cn';

const BASE_INPUT_CLASS =
  'w-full bg-surface text-ink placeholder:text-ink-subtle border border-border rounded-lg text-[13.5px] transition-colors duration-150 hover:border-border-strong focus:border-primary focus:ring-3 focus:ring-primary/15 focus:outline-none disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed';

export function Input({
  size = 'md',
  leftIcon: LeftIcon,
  rightSlot,
  hasError = false,
  className,
  ...props
}) {
  const heightClass = size === 'sm' ? 'h-8 text-xs' : 'h-9 text-[13.5px]';

  if (LeftIcon || rightSlot) {
    return (
      <div className="relative flex items-center">
        {LeftIcon ? (
          <LeftIcon
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : null}
        <input
          className={cn(
            BASE_INPUT_CLASS,
            heightClass,
            LeftIcon ? 'pl-8' : 'px-3',
            rightSlot ? 'pr-9' : 'pr-3',
            hasError && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15',
            className
          )}
          aria-invalid={hasError ? 'true' : undefined}
          {...props}
        />
        {rightSlot ? (
          <div className="absolute right-1.5 flex items-center">{rightSlot}</div>
        ) : null}
      </div>
    );
  }

  return (
    <input
      className={cn(
        BASE_INPUT_CLASS,
        heightClass,
        'px-3',
        hasError && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15',
        className
      )}
      aria-invalid={hasError ? 'true' : undefined}
      {...props}
    />
  );
}
