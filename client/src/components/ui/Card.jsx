import { cn } from '../../utils/cn';

export function Card({ children, interactive = false, className, ...props }) {
  return (
    <div
      className={cn(
        'bg-surface border border-border rounded-xl shadow-[var(--shadow-card)]',
        interactive &&
          'transition-[box-shadow,border-color] duration-150 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border-subtle',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardBody({ children, className }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

export function CardFooter({ children, className }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 px-5 py-3 border-t border-border-subtle bg-canvas/50 rounded-b-xl',
        className
      )}
    >
      {children}
    </div>
  );
}
