import mongoose from 'mongoose';
import { Activity, Comment, Issue, Project, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordActivity } from './activityService.js';

const USER_PUBLIC_FIELDS = 'name email avatar role';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isProjectMember(project, user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  const userId = String(user._id);
  const ownerId = String(project.owner?._id || project.owner);
  if (ownerId === userId) return true;
  return (project.members || []).some((m) => String(m?._id || m) === userId);
}

export function isProjectAdmin(project, user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  const userId = String(user._id);
  const ownerId = String(project.owner?._id || project.owner);
  return ownerId === userId;
}

export function assertProjectAccess(project, user) {
  if (!isProjectMember(project, user)) {
    throw AppError.forbidden('You do not have access to this project.');
  }
}

export function assertProjectAdmin(project, user) {
  if (!isProjectAdmin(project, user)) {
    throw AppError.forbidden('Only the project owner or an admin can modify this project.');
  }
}

export async function findProjectByIdOrKey(identifier) {
  const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
  const query = isObjectId
    ? { $or: [{ _id: identifier }, { key: String(identifier).toUpperCase() }] }
    : { key: String(identifier).toUpperCase() };

  const project = await Project.findOne(query);
  if (!project) {
    throw AppError.notFound('Project not found.');
  }
  return project;
}

export async function getAccessibleProjectIds(user) {
  if (user.role === 'ADMIN') {
    const all = await Project.find({}, '_id').lean();
    return all.map((p) => p._id);
  }
  const accessible = await Project.find(
    { $or: [{ owner: user._id }, { members: user._id }] },
    '_id'
  ).lean();
  return accessible.map((p) => p._id);
}

async function validateMemberIds(memberIds = [], ownerId) {
  const uniqueIds = [...new Set([String(ownerId), ...memberIds.map(String)])];
  const existingCount = await User.countDocuments({ _id: { $in: uniqueIds } });
  if (existingCount !== uniqueIds.length) {
    throw AppError.badRequest('One or more specified member user IDs do not exist.');
  }
  return uniqueIds;
}

export async function listProjects(user, filters = {}) {
  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 25;
  const skip = (page - 1) * limit;

  const query = {};
  if (user.role !== 'ADMIN') {
    query.$or = [{ owner: user._id }, { members: user._id }];
  }
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.search) {
    const pattern = new RegExp(escapeRegex(filters.search.trim()), 'i');
    const searchCondition = [{ name: pattern }, { key: pattern }, { description: pattern }];
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchCondition }];
      delete query.$or;
    } else {
      query.$or = searchCondition;
    }
  }

  const [projects, total] = await Promise.all([
    Project.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', USER_PUBLIC_FIELDS)
      .populate('members', USER_PUBLIC_FIELDS),
    Project.countDocuments(query),
  ]);

  const projectIds = projects.map((p) => p._id);
  const issueStats = await Issue.aggregate([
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
  ]);

  const statsMap = Object.fromEntries(
    issueStats.map((entry) => [String(entry._id), { total: entry.total, done: entry.done }])
  );

  const enriched = projects.map((project) => ({
    ...project.toJSON(),
    issueCounts: statsMap[String(project._id)] || { total: 0, done: 0 },
  }));

  return {
    projects: enriched,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createProject(user, payload) {
  const key = payload.key.trim().toUpperCase();
  const existing = await Project.findOne({ key });
  if (existing) {
    throw AppError.conflict(`Project key "${key}" is already in use.`, 'PROJECT_KEY_TAKEN');
  }

  const members = await validateMemberIds(payload.members || [], user._id);

  const project = await Project.create({
    name: payload.name.trim(),
    key,
    description: payload.description?.trim() || '',
    status: payload.status || 'ACTIVE',
    owner: user._id,
    members,
  });

  await recordActivity({
    actor: user._id,
    project: project._id,
    action: 'PROJECT_CREATED',
    metadata: { name: project.name, key: project.key },
  });

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return {
    project: {
      ...project.toJSON(),
      issueCounts: { total: 0, done: 0 },
    },
  };
}

export async function getProjectById(user, idOrKey) {
  const project = await findProjectByIdOrKey(idOrKey);
  assertProjectAccess(project, user);

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  const statusCounts = await Issue.aggregate([
    { $match: { project: project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  let total = 0;
  for (const row of statusCounts) {
    byStatus[row._id] = row.count;
    total += row.count;
  }

  return {
    project: {
      ...project.toJSON(),
      issueCounts: {
        total,
        done: byStatus.DONE,
        byStatus,
      },
    },
  };
}

export async function updateProject(user, idOrKey, updates) {
  const project = await findProjectByIdOrKey(idOrKey);
  assertProjectAdmin(project, user);

  const changedFields = [];
  if (updates.name !== undefined) {
    project.name = updates.name.trim();
    changedFields.push('name');
  }
  if (updates.description !== undefined) {
    project.description = updates.description.trim();
    changedFields.push('description');
  }
  if (updates.status !== undefined) {
    project.status = updates.status;
    changedFields.push('status');
  }
  if (updates.members !== undefined) {
    project.members = await validateMemberIds(updates.members, project.owner);
    changedFields.push('members');
  }

  await project.save();

  if (changedFields.length > 0) {
    await recordActivity({
      actor: user._id,
      project: project._id,
      action: 'PROJECT_UPDATED',
      metadata: { key: project.key, changedFields },
    });
  }

  await project.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ]);

  return { project: project.toJSON() };
}

export async function deleteProject(user, idOrKey) {
  const project = await findProjectByIdOrKey(idOrKey);
  assertProjectAdmin(project, user);

  const issueIds = (await Issue.find({ project: project._id }, '_id').lean()).map((i) => i._id);

  await Promise.all([
    issueIds.length ? Comment.deleteMany({ issue: { $in: issueIds } }) : Promise.resolve(),
    Issue.deleteMany({ project: project._id }),
    Activity.deleteMany({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  return { deletedId: String(project._id) };
}
