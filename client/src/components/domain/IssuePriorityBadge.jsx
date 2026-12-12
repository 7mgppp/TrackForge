import { AlertCircle, ArrowUp, Minus, ArrowDown } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { ISSUE_PRIORITY_MAP } from '../../utils/constants';

const PRIORITY_ICONS = {
  urgent: AlertCircle,
  high: ArrowUp,
  medium: Minus,
  low: ArrowDown,
};

export function IssuePriorityBadge({ priority, className }) {
  const config = ISSUE_PRIORITY_MAP[priority] || ISSUE_PRIORITY_MAP.medium;
  const Icon = PRIORITY_ICONS[priority] || Minus;

  return (
    <Badge variant={config.badgeVariant} icon={Icon} className={className}>
      {config.label}
    </Badge>
  );
}
