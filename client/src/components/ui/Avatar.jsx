import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/formatters';

const SIZE_CLASSES = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-6 w-6 text-[11px]',
  md: 'h-7 w-7 text-xs',
  lg: 'h-9 w-9 text-sm',
};

export function Avatar({ name, colorClass = 'bg-primary-100 text-primary-700', size = 'sm', className }) {
  return (
    <span
      title={name}
      aria-label={name}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold shrink-0 select-none ring-1 ring-inset ring-black/5',
        SIZE_CLASSES[size] || SIZE_CLASSES.sm,
        colorClass,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export function AvatarGroup({ members = [], max = 3, size = 'sm' }) {
  const visible = members.slice(0, max);
  const overflow = members.length - visible.length;

  return (
    <div className="flex items-center -space-x-1.5">
      {visible.map((member) => (
        <Avatar
          key={member.id}
          name={member.name}
          colorClass={member.avatarColor}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}
      {overflow > 0 ? (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-surface-subtle text-ink-secondary font-medium ring-2 ring-surface tabular-nums',
            SIZE_CLASSES[size] || SIZE_CLASSES.sm
          )}
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  );
}
