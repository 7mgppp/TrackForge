import { Badge } from '../ui/Badge';
import { PROJECT_STATUS_MAP } from '../../utils/constants';

export function ProjectStatusBadge({ status, className }) {
  const config = PROJECT_STATUS_MAP[status] || PROJECT_STATUS_MAP.active;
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
