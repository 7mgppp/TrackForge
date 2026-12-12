import { Comment, Project } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordActivity } from './activityService.js';
import { findIssueByIdOrKey } from './issueService.js';
import { assertProjectAccess } from './projectService.js';

const AUTHOR_PUBLIC_FIELDS = 'name email avatar role';

async function resolveAccessibleIssue(user, issueIdOrKey) {
  const issue = await findIssueByIdOrKey(issueIdOrKey);
  const project = await Project.findById(issue.project);
  if (!project) {
    throw AppError.notFound('Parent project not found.');
  }
  assertProjectAccess(project, user);
  return { issue, project };
}

export async function listComments(user, issueIdOrKey, pagination = {}) {
  const { issue } = await resolveAccessibleIssue(user, issueIdOrKey);
  const page = Number(pagination.page) || 1;
  const limit = Number(pagination.limit) || 50;
  const skip = (page - 1) * limit;

  const [comments, total] = await Promise.all([
    Comment.find({ issue: issue._id })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('author', AUTHOR_PUBLIC_FIELDS),
    Comment.countDocuments({ issue: issue._id }),
  ]);

  return {
    comments: comments.map((comment) => comment.toJSON()),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createComment(user, issueIdOrKey, { content }) {
  const { issue, project } = await resolveAccessibleIssue(user, issueIdOrKey);

  const comment = await Comment.create({
    issue: issue._id,
    author: user._id,
    content: content.trim(),
  });

  await recordActivity({
    actor: user._id,
    project: project._id,
    issue: issue._id,
    action: 'COMMENT_ADDED',
    metadata: {
      issueKey: issue.issueKey,
      commentId: String(comment._id),
    },
  });

  await comment.populate('author', AUTHOR_PUBLIC_FIELDS);

  return { comment: comment.toJSON() };
}
