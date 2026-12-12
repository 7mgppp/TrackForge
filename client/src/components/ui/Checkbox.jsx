import { cn } from '../../utils/cn';

export function Checkbox({ className, ...props }) {
  return (
    <input
      type="checkbox"
      className={cn(
        'h-4 w-4 rounded border-border-strong text-primary accent-primary focus:ring-primary/20 cursor-pointer',
        className
      )}
      {...props}
    />
  );
}
