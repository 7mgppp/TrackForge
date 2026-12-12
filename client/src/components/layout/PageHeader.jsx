import { cn } from '../../utils/cn';

export function PageHeader({ title, subtitle, badge, actions, className }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5',
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-ink truncate">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle ? <p className="text-[13.5px] text-ink-secondary">{subtitle}</p> : null}
      </div>
      {actions ? (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
      ) : null}
    </div>
  );
}
