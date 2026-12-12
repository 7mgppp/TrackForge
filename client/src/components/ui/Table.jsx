import { cn } from '../../utils/cn';

export function Table({ children, className }) {
  return (
    <div className="w-full overflow-x-auto thin-scrollbar">
      <table className={cn('w-full border-collapse text-left', className)}>{children}</table>
    </div>
  );
}

export function TableHead({ children, className }) {
  return (
    <thead className={cn('bg-canvas/80 border-b border-border text-[11.5px] font-medium uppercase tracking-wider text-ink-muted', className)}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className }) {
  return <tbody className={cn('divide-y divide-border-subtle text-[13.5px]', className)}>{children}</tbody>;
}

export function TableRow({ children, interactive = false, selected = false, className, ...props }) {
  return (
    <tr
      className={cn(
        'transition-colors duration-100',
        interactive && 'cursor-pointer hover:bg-surface-subtle/70',
        selected && 'bg-primary-50/70',
        className
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className }) {
  return <th className={cn('px-4 py-2.5 font-medium whitespace-nowrap', className)}>{children}</th>;
}

export function TableCell({ children, className }) {
  return <td className={cn('px-4 py-3 align-middle text-ink', className)}>{children}</td>;
}
