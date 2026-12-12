export const ISSUE_STATUSES = [
  {
    value: 'backlog',
    label: 'Backlog',
    badgeVariant: 'neutral',
    dotClass: 'bg-slate-400',
  },
  {
    value: 'todo',
    label: 'Todo',
    badgeVariant: 'neutral',
    dotClass: 'bg-slate-500',
  },
  {
    value: 'in_progress',
    label: 'In Progress',
    badgeVariant: 'cobalt',
    dotClass: 'bg-primary',
  },
  {
    value: 'in_review',
    label: 'In Review',
    badgeVariant: 'indigo',
    dotClass: 'bg-indigo-500',
  },
  {
    value: 'done',
    label: 'Done',
    badgeVariant: 'emerald',
    dotClass: 'bg-emerald-500',
  },
];

export const ISSUE_PRIORITIES = [
  {
    value: 'urgent',
    label: 'Urgent',
    badgeVariant: 'rose',
  },
  {
    value: 'high',
    label: 'High',
    badgeVariant: 'amber',
  },
  {
    value: 'medium',
    label: 'Medium',
    badgeVariant: 'cobalt',
  },
  {
    value: 'low',
    label: 'Low',
    badgeVariant: 'neutral',
  },
];

export const PROJECT_STATUSES = [
  {
    value: 'active',
    label: 'Active',
    badgeVariant: 'emerald',
    dotClass: 'bg-emerald-500',
  },
  {
    value: 'planned',
    label: 'Planned',
    badgeVariant: 'cobalt',
    dotClass: 'bg-primary',
  },
  {
    value: 'completed',
    label: 'Completed',
    badgeVariant: 'indigo',
    dotClass: 'bg-indigo-500',
  },
  {
    value: 'archived',
    label: 'Archived',
    badgeVariant: 'neutral',
    dotClass: 'bg-slate-400',
  },
];

export const ISSUE_STATUS_MAP = Object.fromEntries(
  ISSUE_STATUSES.map((item) => [item.value, item])
);

export const ISSUE_PRIORITY_MAP = Object.fromEntries(
  ISSUE_PRIORITIES.map((item) => [item.value, item])
);

export const PROJECT_STATUS_MAP = Object.fromEntries(
  PROJECT_STATUSES.map((item) => [item.value, item])
);
