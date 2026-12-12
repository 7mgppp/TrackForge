import { Project, User } from '../models/index.js';
import { assertProjectAccess, findProjectByIdOrKey } from './projectService.js';

const SAFE_USER_FIELDS = '_id name email avatar role';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listUsers(user, filters = {}) {
  const limit = Number(filters.limit) || 50;
  const query = {};

  if (filters.project) {
    const project = await findProjectByIdOrKey(filters.project);
    assertProjectAccess(project, user);

    const projectUserIds = [
      ...new Set([
        String(project.owner),
        ...(project.members || []).map((memberId) => String(memberId)),
      ]),
    ];
    query._id = { $in: projectUserIds };
  } else if (user.role !== 'ADMIN') {
    // Prevent arbitrary user enumeration: members only see themselves and collaborators from shared projects
    const accessibleProjects = await Project.find(
      { $or: [{ owner: user._id }, { members: user._id }] },
      'owner members'
    ).lean();

    const collaboratorIds = new Set([String(user._id)]);
    for (const project of accessibleProjects) {
      if (project.owner) collaboratorIds.add(String(project.owner));
      for (const memberId of project.members || []) {
        collaboratorIds.add(String(memberId));
      }
    }

    query._id = { $in: [...collaboratorIds] };
  }

  if (filters.search) {
    const pattern = new RegExp(escapeRegex(filters.search.trim()), 'i');
    query.$or = [{ name: pattern }, { email: pattern }];
  }

  const users = await User.find(query)
    .select(SAFE_USER_FIELDS)
    .sort({ name: 1 })
    .limit(limit)
    .lean();

  return { users };
}
