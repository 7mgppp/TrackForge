import { Badge } from '../ui/Badge';
import { ISSUE_STATUS_MAP } from '../../utils/constants';

export function IssueStatusBadge({ status, className }) {
  const config = ISSUE_STATUS_MAP[status] || ISSUE_STATUS_MAP.todo;
  return (
    <Badge
      variant={config.badgeVariant}
      dotClass={config.dotClass}
      pill
      className={className}
    >
      {config.label}
    </Badge>
  );
}
