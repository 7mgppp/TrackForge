import * as commentService from '../services/commentService.js';
import { sendSuccess } from '../utils/response.js';

export async function listComments(req, res) {
  const { comments, meta } = await commentService.listComments(
    req.user,
    req.params.id,
    req.query
  );
  return sendSuccess(res, { comments }, 200, meta);
}

export async function createComment(req, res) {
  const result = await commentService.createComment(req.user, req.params.id, req.body);
  return sendSuccess(res, result, 201);
}
