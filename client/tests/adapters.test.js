import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptActivity,
  adaptComment,
  adaptDashboardStats,
  adaptIssue,
  adaptProject,
  adaptUser,
  deriveProjectColor,
  fromApiEnum,
  toApiEnum,
  toApiIssuePayload,
  toApiIssueQuery,
  toApiProjectPayload,
} from '../src/services/adapters.js';

test('Adapters: enum round-trips cover all statuses (including BACKLOG), priorities, and project statuses', () => {
  for (const status of ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']) {
    const ui = fromApiEnum(status);
    assert.equal(ui, status.toLowerCase());
    assert.equal(toApiEnum(ui), status);
  }
  assert.equal(fromApiEnum(null, 'todo'), 'todo');
  assert.equal(toApiEnum(''), undefined);
});

test('Adapters: adaptUser and adaptProject map populated refs, _id -> id, and deterministic color', () => {
  const user = adaptUser({
    _id: '507f1f77bcf86cd799439011',
    name: 'Maya Lin',
    email: 'maya@trackforge.dev',
    avatar: '',
    role: 'ADMIN',
  });

  assert.equal(user.id, '507f1f77bcf86cd799439011');
  assert.ok(user.avatarColor.startsWith('bg-'));

  const project = adaptProject({
    _id: '507f1f77bcf86cd799439012',
    key: 'TF',
    name: 'Core API',
    description: 'Platform services',
    status: 'ACTIVE',
    owner: { _id: '507f1f77bcf86cd799439011', name: 'Maya Lin', email: 'maya@trackforge.dev', role: 'ADMIN' },
    members: [
      { _id: '507f1f77bcf86cd799439011', name: 'Maya Lin', email: 'maya@trackforge.dev', role: 'ADMIN' },
      { _id: '507f1f77bcf86cd799439013', name: 'Daniel Park', email: 'daniel@trackforge.dev', role: 'MEMBER' },
    ],
    issueCounts: {
      total: 3,
      done: 1,
      byStatus: { BACKLOG: 1, TODO: 0, IN_PROGRESS: 1, IN_REVIEW: 0, DONE: 1 },
    },
  });

  assert.equal(project.id, '507f1f77bcf86cd799439012');
  assert.equal(project.status, 'active');
  assert.equal(project.color, deriveProjectColor('TF'));
  assert.equal(project.leadId, '507f1f77bcf86cd799439011');
  assert.deepEqual(project.memberIds, ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439013']);
  assert.equal(project.issueCounts.byStatus.backlog, 1);
  assert.equal(project.issueCounts.byStatus.in_progress, 1);

  assert.deepEqual(
    toApiProjectPayload({ name: ' Web ', key: 'web', status: 'planned', members: ['u1'] }),
    { name: 'Web', key: 'WEB', status: 'PLANNED', members: ['u1'] }
  );
});

test('Adapters: adaptIssue, toApiIssuePayload, and toApiIssueQuery handle assigned/unassigned and issueKey', () => {
  const issue = adaptIssue({
    _id: 'iss-1',
    issueKey: 'TF-101',
    title: 'Ship Kanban board',
    description: 'Support drag-and-drop',
    project: { _id: 'proj-1', key: 'TF', name: 'TrackForge', status: 'ACTIVE' },
    assignee: null,
    reporter: { _id: 'u-1', name: 'Maya Lin', email: 'maya@trackforge.dev', role: 'MEMBER' },
    status: 'BACKLOG',
    priority: 'URGENT',
    dueDate: null,
    labels: ['Board'],
    commentCount: 2,
  });

  assert.equal(issue.id, 'iss-1');
  assert.equal(issue.key, 'TF-101');
  assert.equal(issue.projectId, 'proj-1');
  assert.equal(issue.assigneeId, '');
  assert.equal(issue.assignee, null);
  assert.equal(issue.status, 'backlog');
  assert.equal(issue.priority, 'urgent');
  assert.equal(issue.dueDate, '');
  assert.equal(issue.commentCount, 2);

  assert.deepEqual(
    toApiIssuePayload({
      title: ' Fix bug ',
      projectId: 'proj-1',
      status: 'in_review',
      priority: 'high',
      assigneeId: '',
      dueDate: '',
    }),
    {
      title: 'Fix bug',
      project: 'proj-1',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      assignee: null,
      dueDate: null,
    }
  );

  assert.deepEqual(
    toApiIssueQuery({ project: 'all', status: 'in_progress', priority: 'urgent', search: 'auth' }),
    { status: 'IN_PROGRESS', priority: 'URGENT', search: 'auth' }
  );
});

test('Adapters: adaptComment, adaptActivity, and adaptDashboardStats format fields accurately', () => {
  const nowIso = new Date().toISOString();

  const comment = adaptComment({
    _id: 'c-1',
    issue: 'iss-1',
    author: { _id: 'u-1', name: 'Maya Lin', email: 'maya@trackforge.dev', role: 'MEMBER' },
    content: 'Looks great!',
    createdAt: nowIso,
  });
  assert.equal(comment.id, 'c-1');
  assert.equal(comment.author.name, 'Maya Lin');
  assert.equal(comment.timeAgo, 'Just now');

  const statusActivity = adaptActivity({
    _id: 'a-1',
    actor: { _id: 'u-1', name: 'Maya Lin', email: 'maya@trackforge.dev', role: 'MEMBER' },
    project: { _id: 'proj-1', key: 'TF', name: 'TrackForge' },
    issue: { _id: 'iss-1', issueKey: 'TF-101', title: 'Ship board', status: 'IN_REVIEW' },
    action: 'ISSUE_STATUS_CHANGED',
    metadata: { issueKey: 'TF-101', from: 'TODO', to: 'IN_REVIEW' },
    createdAt: nowIso,
  });
  assert.equal(statusActivity.action, 'moved');
  assert.equal(statusActivity.targetKey, 'TF-101');
  assert.equal(statusActivity.detail, 'from Todo to In Review');
  assert.equal(statusActivity.timeAgo, 'Just now');

  const stats = adaptDashboardStats({
    totals: { projects: 1, activeProjects: 1, issues: 3, openIssues: 2, inProgressIssues: 1, doneIssues: 1 },
    byStatus: { BACKLOG: 1, TODO: 0, IN_PROGRESS: 1, IN_REVIEW: 0, DONE: 1 },
    byPriority: { LOW: 1, MEDIUM: 0, HIGH: 2, URGENT: 0 },
    myAssignedCount: 1,
    projectProgress: [{ _id: 'proj-1', name: 'TrackForge', key: 'TF', status: 'ACTIVE', totalIssues: 3, doneIssues: 1, completionRate: 33 }],
  });
  assert.equal(stats.byStatus.backlog, 1);
  assert.equal(stats.byPriority.high, 2);
  assert.equal(stats.projectProgress[0].status, 'active');
  assert.equal(stats.projectProgress[0].color, deriveProjectColor('TF'));
});
