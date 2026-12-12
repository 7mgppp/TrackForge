import { cn } from '../../utils/cn';

export function IssueKeyBadge({ issueKey, className }) {
  return (
    <span
      className={cn(
        'font-mono text-[11.5px] font-medium text-ink-muted tracking-tight tabular-nums whitespace-nowrap',
        className
      )}
    >
      {issueKey}
    </span>
  );
}
