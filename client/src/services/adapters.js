import { formatRelativeTime } from '../utils/formatters.js';

const PROJECT_COLOR_PALETTE = [
  '#2563EB',
  '#4F46E5',
  '#059669',
  '#D97706',
  '#E11D48',
  '#0891B2',
];

const AVATAR_COLOR_PALETTE = [
  'bg-primary-100 text-primary-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

const STATUS_LABELS = {
  BACKLOG: 'Backlog',
  TODO: 'Todo',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};

function hashString(input = '') {
  let hash = 0;
  const str = String(input);
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function fromApiEnum(value, fallback = '') {
  if (!value || typeof value !== 'string') return fallback;
  return value.toLowerCase();
}

export function toApiEnum(value) {
  if (!value || typeof value !== 'string') return undefined;
  return value.trim().toUpperCase();
}

export function deriveProjectColor(key = '') {
  if (!key) return PROJECT_COLOR_PALETTE[0];
  return PROJECT_COLOR_PALETTE[hashString(key.toUpperCase()) % PROJECT_COLOR_PALETTE.length];
}

export function deriveAvatarColor(seed = '') {
  if (!seed) return AVATAR_COLOR_PALETTE[0];
  return AVATAR_COLOR_PALETTE[hashString(seed) % AVATAR_COLOR_PALETTE.length];
}

export function adaptUser(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    return {
      id: raw,
      _id: raw,
      name: 'Team Member',
      email: '',
      avatar: '',
      role: 'MEMBER',
      avatarColor: deriveAvatarColor(raw),
    };
  }

  const id = String(raw._id || raw.id || '');
  return {
    id,
    _id: id,
    name: raw.name || 'Unknown User',
    email: raw.email || '',
    avatar: raw.avatar || '',
    role: raw.role || 'MEMBER',
    avatarColor: deriveAvatarColor(raw.email || id || raw.name),
  };
}

function adaptByStatusCounts(byStatus = {}) {
  return {
    backlog: byStatus.BACKLOG ?? byStatus.backlog ?? 0,
    todo: byStatus.TODO ?? byStatus.todo ?? 0,
    in_progress: byStatus.IN_PROGRESS ?? byStatus.in_progress ?? 0,
    in_review: byStatus.IN_REVIEW ?? byStatus.in_review ?? 0,
    done: byStatus.DONE ?? byStatus.done ?? 0,
  };
}

function adaptByPriorityCounts(byPriority = {}) {
  return {
    low: byPriority.LOW ?? byPriority.low ?? 0,
    medium: byPriority.MEDIUM ?? byPriority.medium ?? 0,
    high: byPriority.HIGH ?? byPriority.high ?? 0,
    urgent: byPriority.URGENT ?? byPriority.urgent ?? 0,
  };
}

export function adaptProject(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id || '');
  const owner = raw.owner ? adaptUser(raw.owner) : null;
  const members = Array.isArray(raw.members)
    ? raw.members.map(adaptUser).filter(Boolean)
    : [];

  const memberIds = members.map((m) => m.id);
  if (owner && !memberIds.includes(owner.id)) {
    members.unshift(owner);
    memberIds.unshift(owner.id);
  }

  const rawCounts = raw.issueCounts;
  const issueCounts = rawCounts
    ? {
        total: rawCounts.total ?? 0,
        done: rawCounts.done ?? 0,
        ...(rawCounts.byStatus ? { byStatus: adaptByStatusCounts(rawCounts.byStatus) } : {}),
      }
    : { total: 0, done: 0 };

  return {
    id,
    _id: id,
    key: raw.key || '',
    name: raw.name || '',
    description: raw.description || '',
    status: fromApiEnum(raw.status, 'active'),
    color: deriveProjectColor(raw.key || id),
    owner,
    leadId: owner?.id || '',
    members,
    memberIds,
    issueCounts,
    createdAt: raw.createdAt || '',
    updatedAt: raw.updatedAt || '',
  };
}

export function adaptIssue(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id || '');
  const issueKey = raw.issueKey || raw.key || '';
  const projectObj = raw.project && typeof raw.project === 'object' ? raw.project : null;
  const projectId = projectObj ? String(projectObj._id || projectObj.id || '') : String(raw.project || '');
  const assignee = raw.assignee ? adaptUser(raw.assignee) : null;
  const reporter = raw.reporter ? adaptUser(raw.reporter) : null;

  return {
    id,
    _id: id,
    key: issueKey,
    issueKey,
    title: raw.title || '',
    description: raw.description || '',
    projectId,
    project: projectObj
      ? {
          id: projectId,
          key: projectObj.key || '',
          name: projectObj.name || '',
          status: fromApiEnum(projectObj.status, 'active'),
          color: deriveProjectColor(projectObj.key || projectId),
        }
      : null,
    assigneeId: assignee?.id || '',
    assignee,
    reporterId: reporter?.id || '',
    reporter,
    status: fromApiEnum(raw.status, 'todo'),
    priority: fromApiEnum(raw.priority, 'medium'),
    dueDate: raw.dueDate || '',
    labels: Array.isArray(raw.labels) ? raw.labels : [],
    commentCount: raw.commentCount ?? 0,
    createdAt: raw.createdAt || '',
    updatedAt: raw.updatedAt || '',
  };
}

export function adaptComment(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id || '');
  return {
    id,
    _id: id,
    issueId: String(raw.issue?._id || raw.issue || ''),
    author: adaptUser(raw.author),
    content: raw.content || '',
    createdAt: raw.createdAt || '',
    timeAgo: formatRelativeTime(raw.createdAt),
  };
}

export function adaptActivity(raw) {
  if (!raw) return null;
  const id = String(raw._id || raw.id || '');
  const actor = adaptUser(raw.actor);
  const projectName = raw.project?.name || '';
  const projectKey = raw.project?.key || '';
  const issueKey = raw.metadata?.issueKey || raw.issue?.issueKey || '';
  const meta = raw.metadata || {};

  let actionLabel = 'updated';
  let targetKey = issueKey || projectKey;
  let detail = '';

  switch (raw.action) {
    case 'PROJECT_CREATED':
      actionLabel = 'created project';
      targetKey = meta.key || projectKey;
      detail = meta.name || projectName;
      break;
    case 'PROJECT_UPDATED':
      actionLabel = 'updated project';
      targetKey = meta.key || projectKey;
      detail = projectName;
      break;
    case 'ISSUE_CREATED':
      actionLabel = 'created';
      targetKey = issueKey;
      detail = projectName ? `in ${projectName}` : '';
      break;
    case 'ISSUE_STATUS_CHANGED': {
      const fromLabel = STATUS_LABELS[meta.from] || meta.from || '';
      const toLabel = STATUS_LABELS[meta.to] || meta.to || '';
      actionLabel = 'moved';
      targetKey = issueKey;
      detail = fromLabel && toLabel ? `from ${fromLabel} to ${toLabel}` : toLabel ? `to ${toLabel}` : '';
      break;
    }
    case 'ISSUE_ASSIGNED':
      actionLabel = 'reassigned';
      targetKey = issueKey;
      detail = projectName ? `in ${projectName}` : '';
      break;
    case 'ISSUE_UPDATED':
      actionLabel = 'updated';
      targetKey = issueKey;
      detail = Array.isArray(meta.changedFields) && meta.changedFields.length
        ? `(${meta.changedFields.join(', ')})`
        : '';
      break;
    case 'ISSUE_DELETED':
      actionLabel = 'deleted';
      targetKey = issueKey;
      detail = meta.title || '';
      break;
    case 'COMMENT_ADDED':
      actionLabel = 'commented on';
      targetKey = issueKey;
      detail = projectName ? `in ${projectName}` : '';
      break;
    default:
      actionLabel = 'updated';
      break;
  }

  return {
    id,
    _id: id,
    actor,
    actorId: actor?.id || '',
    action: actionLabel,
    rawAction: raw.action || '',
    targetKey,
    detail,
    createdAt: raw.createdAt || '',
    timeAgo: formatRelativeTime(raw.createdAt),
  };
}

export function adaptDashboardStats(raw) {
  if (!raw) return null;
  return {
    totals: raw.totals || {
      projects: 0,
      activeProjects: 0,
      issues: 0,
      openIssues: 0,
      inProgressIssues: 0,
      doneIssues: 0,
    },
    byStatus: adaptByStatusCounts(raw.byStatus),
    byPriority: adaptByPriorityCounts(raw.byPriority),
    myAssignedCount: raw.myAssignedCount ?? 0,
    projectProgress: Array.isArray(raw.projectProgress)
      ? raw.projectProgress.map((item) => ({
          id: String(item._id || item.id || ''),
          name: item.name || '',
          key: item.key || '',
          status: fromApiEnum(item.status, 'active'),
          color: deriveProjectColor(item.key || item._id),
          totalIssues: item.totalIssues ?? 0,
          doneIssues: item.doneIssues ?? 0,
          completionRate: item.completionRate ?? 0,
        }))
      : [],
  };
}

export function toApiProjectPayload(payload = {}) {
  const body = {};
  if (payload.name !== undefined) body.name = payload.name.trim();
  if (payload.key !== undefined) body.key = payload.key.trim().toUpperCase();
  if (payload.description !== undefined) body.description = payload.description.trim();
  if (payload.status !== undefined) body.status = toApiEnum(payload.status);
  if (Array.isArray(payload.members)) body.members = payload.members.filter(Boolean);
  return body;
}

export function toApiIssuePayload(payload = {}) {
  const body = {};
  if (payload.title !== undefined) body.title = payload.title.trim();
  if (payload.description !== undefined) body.description = payload.description.trim();
  if (payload.projectId !== undefined || payload.project !== undefined) {
    body.project = payload.projectId || payload.project;
  }
  if (payload.status !== undefined) body.status = toApiEnum(payload.status);
  if (payload.priority !== undefined) body.priority = toApiEnum(payload.priority);
  if (payload.assigneeId !== undefined || payload.assignee !== undefined) {
    const rawAssignee = payload.assigneeId !== undefined ? payload.assigneeId : payload.assignee;
    body.assignee = rawAssignee ? rawAssignee : null;
  }
  if (payload.dueDate !== undefined) {
    body.dueDate = payload.dueDate ? payload.dueDate : null;
  }
  if (Array.isArray(payload.labels)) {
    body.labels = payload.labels;
  }
  return body;
}

export function toApiIssueQuery(params = {}) {
  const query = {};
  if (params.project && params.project !== 'all') query.project = params.project;
  if (params.status && params.status !== 'all') query.status = toApiEnum(params.status);
  if (params.priority && params.priority !== 'all') query.priority = toApiEnum(params.priority);
  if (params.assignee && params.assignee !== 'all') query.assignee = params.assignee;
  if (params.search) query.search = params.search;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return query;
}
