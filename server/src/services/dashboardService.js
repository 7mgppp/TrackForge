import { Activity, Issue, Project } from '../models/index.js';
import {
  assertProjectAccess,
  findProjectByIdOrKey,
  getAccessibleProjectIds,
} from './projectService.js';

async function resolveScopedProjectIds(user, projectFilter) {
  if (projectFilter) {
    const project = await findProjectByIdOrKey(projectFilter);
    assertProjectAccess(project, user);
    return [project._id];
  }
  return getAccessibleProjectIds(user);
}

export async function getDashboardStats(user, filters = {}) {
  const projectIds = await resolveScopedProjectIds(user, filters.project);

  const [projects, statusAgg, priorityAgg, myAssignedCount, perProjectAgg] =
    await Promise.all([
      Project.find({ _id: { $in: projectIds } }, 'name key status updatedAt')
        .sort({ updatedAt: -1 })
        .lean(),
      Issue.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Issue.aggregate([
        { $match: { project: { $in: projectIds } } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Issue.countDocuments({
        project: { $in: projectIds },
        assignee: user._id,
        status: { $ne: 'DONE' },
      }),
      Issue.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
          $group: {
            _id: '$project',
            total: { $sum: 1 },
            done: {
              $sum: {
                $cond: [{ $eq: ['$status', 'DONE'] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

  const byStatus = { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  for (const row of statusAgg) {
    byStatus[row._id] = row.count;
  }

  const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };
  for (const row of priorityAgg) {
    byPriority[row._id] = row.count;
  }

  const totalIssues = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  const doneIssues = byStatus.DONE;
  const openIssues = totalIssues - doneIssues;

  const progressMap = Object.fromEntries(
    perProjectAgg.map((entry) => [String(entry._id), entry])
  );

  const projectProgress = projects.map((project) => {
    const counts = progressMap[String(project._id)] || { total: 0, done: 0 };
    return {
      _id: project._id,
      name: project.name,
      key: project.key,
      status: project.status,
      totalIssues: counts.total,
      doneIssues: counts.done,
      completionRate: counts.total ? Math.round((counts.done / counts.total) * 100) : 0,
    };
  });

  return {
    totals: {
      projects: projects.length,
      activeProjects: projects.filter((p) => p.status === 'ACTIVE').length,
      issues: totalIssues,
      openIssues,
      inProgressIssues: byStatus.IN_PROGRESS,
      doneIssues,
    },
    byStatus,
    byPriority,
    myAssignedCount,
    projectProgress,
  };
}

export async function getDashboardActivity(user, filters = {}) {
  const projectIds = await resolveScopedProjectIds(user, filters.project);
  const limit = Number(filters.limit) || 20;

  const activities = await Activity.find({ project: { $in: projectIds } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('actor', 'name email avatar role')
    .populate('project', 'name key')
    .populate('issue', 'issueKey title status');

  return {
    activities: activities.map((entry) => entry.toJSON()),
  };
}
