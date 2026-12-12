import mongoose from 'mongoose';
import { Comment, Issue, Project, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordActivity } from './activityService.js';
import {
  assertProjectAccess,
  findProjectByIdOrKey,
  getAccessibleProjectIds,
  isProjectAdmin,
} from './projectService.js';

const USER_PUBLIC_FIELDS = 'name email avatar role';
const PROJECT_SUMMARY_FIELDS = 'name key status';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findIssueByIdOrKey(identifier) {
  const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
  const query = isObjectId
    ? { $or: [{ _id: identifier }, { issueKey: String(identifier).toUpperCase() }] }
    : { issueKey: String(identifier).toUpperCase() };

  const issue = await Issue.findOne(query);
  if (!issue) {
    throw AppError.notFound('Issue not found.');
  }
  return issue;
}

async function validateAssignee(assigneeId, project) {
  if (!assigneeId) return null;

  const exists = await User.exists({ _id: assigneeId });
  if (!exists) {
    throw AppError.badRequest('Specified assignee user does not exist.', undefined, 'INVALID_ASSIGNEE');
  }

  const assigneeStr = String(assigneeId);
  const ownerStr = String(project.owner?._id || project.owner);
  const belongsToProject =
    assigneeStr === ownerStr ||
    (project.members || []).some((member) => String(member?._id || member) === assigneeStr);

  if (!belongsToProject) {
    throw AppError.badRequest(
      'Assignee must be an owner or member of the target project.',
      undefined,
      'ASSIGNEE_NOT_PROJECT_MEMBER'
    );
  }

  return assigneeId;
}

export async function listIssues(user, filters = {}) {
  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 25;
  const skip = (page - 1) * limit;

  const query = {};

  if (filters.project) {
    const project = await findProjectByIdOrKey(filters.project);
    assertProjectAccess(project, user);
    query.project = project._id;
  } else {
    const accessibleIds = await getAccessibleProjectIds(user);
    query.project = { $in: accessibleIds };
  }

  if (filters.status) query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.assignee) query.assignee = filters.assignee;
  if (filters.reporter) query.reporter = filters.reporter;
  if (filters.label) query.labels = filters.label;

  if (filters.search) {
    const pattern = new RegExp(escapeRegex(filters.search.trim()), 'i');
    query.$or = [{ title: pattern }, { issueKey: pattern }, { description: pattern }];
  }

  const sort = filters.sort || '-updatedAt';

  const [issues, total] = await Promise.all([
    Issue.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('project', PROJECT_SUMMARY_FIELDS)
      .populate('assignee', USER_PUBLIC_FIELDS)
      .populate('reporter', USER_PUBLIC_FIELDS),
    Issue.countDocuments(query),
  ]);

  return {
    issues: issues.map((issue) => issue.toJSON()),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createIssue(user, payload) {
  const project = await findProjectByIdOrKey(payload.project);
  assertProjectAccess(project, user);

  const assigneeId = await validateAssignee(payload.assignee || null, project);

  // Atomically allocate the next sequential key for this project
  const incremented = await Project.findByIdAndUpdate(
    project._id,
    { $inc: { issueCounter: 1 } },
    { returnDocument: 'after', select: '+issueCounter key' }
  );

  const issueKey = `${incremented.key}-${incremented.issueCounter}`;

  const issue = await Issue.create({
    title: payload.title.trim(),
    description: payload.description?.trim() || '',
    issueKey,
    project: project._id,
    assignee: assigneeId,
    reporter: user._id,
    status: payload.status || 'TODO',
    priority: payload.priority || 'MEDIUM',
    dueDate: payload.dueDate ? new Date(payload.dueDate) : null,
    labels: payload.labels || [],
  });

  await recordActivity({
    actor: user._id,
    project: project._id,
    issue: issue._id,
    action: 'ISSUE_CREATED',
    metadata: {
      issueKey: issue.issueKey,
      title: issue.title,
      status: issue.status,
      priority: issue.priority,
    },
  });

  await issue.populate([
    { path: 'project', select: PROJECT_SUMMARY_FIELDS },
    { path: 'assignee', select: USER_PUBLIC_FIELDS },
    { path: 'reporter', select: USER_PUBLIC_FIELDS },
  ]);

  return { issue: issue.toJSON() };
}

export async function getIssueById(user, idOrKey) {
  const issue = await findIssueByIdOrKey(idOrKey);
  const project = await Project.findById(issue.project);
  if (!project) {
    throw AppError.notFound('Parent project not found.');
  }
  assertProjectAccess(project, user);

  const [commentCount] = await Promise.all([
    Comment.countDocuments({ issue: issue._id }),
    issue.populate([
      { path: 'project', select: PROJECT_SUMMARY_FIELDS },
      { path: 'assignee', select: USER_PUBLIC_FIELDS },
      { path: 'reporter', select: USER_PUBLIC_FIELDS },
    ]),
  ]);

  return {
    issue: {
      ...issue.toJSON(),
      commentCount,
    },
  };
}

export async function updateIssue(user, idOrKey, updates) {
  const issue = await findIssueByIdOrKey(idOrKey);
  const project = await Project.findById(issue.project);
  if (!project) {
    throw AppError.notFound('Parent project not found.');
  }
  assertProjectAccess(project, user);

  const previousStatus = issue.status;
  const previousAssignee = issue.assignee ? String(issue.assignee) : null;
  const changedFields = [];

  if (updates.title !== undefined) {
    issue.title = updates.title.trim();
    changedFields.push('title');
  }
  if (updates.description !== undefined) {
    issue.description = updates.description.trim();
    changedFields.push('description');
  }
  if (updates.status !== undefined) {
    issue.status = updates.status;
    changedFields.push('status');
  }
  if (updates.priority !== undefined) {
    issue.priority = updates.priority;
    changedFields.push('priority');
  }
  if (updates.dueDate !== undefined) {
    issue.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
    changedFields.push('dueDate');
  }
  if (updates.labels !== undefined) {
    issue.labels = updates.labels;
    changedFields.push('labels');
  }
  if (updates.assignee !== undefined) {
    const nextAssignee = updates.assignee
      ? await validateAssignee(updates.assignee, project)
      : null;
    issue.assignee = nextAssignee;
    changedFields.push('assignee');
  }

  await issue.save();

  const activityTasks = [];
  if (updates.status !== undefined && updates.status !== previousStatus) {
    activityTasks.push(
      recordActivity({
        actor: user._id,
        project: project._id,
        issue: issue._id,
        action: 'ISSUE_STATUS_CHANGED',
        metadata: {
          issueKey: issue.issueKey,
          from: previousStatus,
          to: issue.status,
        },
      })
    );
  }

  const nextAssigneeStr = issue.assignee ? String(issue.assignee) : null;
  if (updates.assignee !== undefined && nextAssigneeStr !== previousAssignee) {
    activityTasks.push(
      recordActivity({
        actor: user._id,
        project: project._id,
        issue: issue._id,
        action: 'ISSUE_ASSIGNED',
        metadata: {
          issueKey: issue.issueKey,
          from: previousAssignee,
          to: nextAssigneeStr,
        },
      })
    );
  }

  const nonDedicatedFields = changedFields.filter((f) => f !== 'status' && f !== 'assignee');
  if (nonDedicatedFields.length > 0) {
    activityTasks.push(
      recordActivity({
        actor: user._id,
        project: project._id,
        issue: issue._id,
        action: 'ISSUE_UPDATED',
        metadata: {
          issueKey: issue.issueKey,
          changedFields: nonDedicatedFields,
        },
      })
    );
  }

  if (activityTasks.length > 0) {
    await Promise.all(activityTasks);
  }

  await issue.populate([
    { path: 'project', select: PROJECT_SUMMARY_FIELDS },
    { path: 'assignee', select: USER_PUBLIC_FIELDS },
    { path: 'reporter', select: USER_PUBLIC_FIELDS },
  ]);

  return { issue: issue.toJSON() };
}

export async function deleteIssue(user, idOrKey) {
  const issue = await findIssueByIdOrKey(idOrKey);
  const project = await Project.findById(issue.project);
  if (!project) {
    throw AppError.notFound('Parent project not found.');
  }
  assertProjectAccess(project, user);

  const isReporter = String(issue.reporter) === String(user._id);
  if (!isReporter && !isProjectAdmin(project, user)) {
    throw AppError.forbidden(
      'Only the issue reporter, project owner, or an admin can delete this issue.'
    );
  }

  await Promise.all([
    Comment.deleteMany({ issue: issue._id }),
    Issue.deleteOne({ _id: issue._id }),
  ]);

  await recordActivity({
    actor: user._id,
    project: project._id,
    issue: null,
    action: 'ISSUE_DELETED',
    metadata: { issueKey: issue.issueKey, title: issue.title },
  });

  return { deletedId: String(issue._id), issueKey: issue.issueKey };
}
