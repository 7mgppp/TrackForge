import * as issueService from '../services/issueService.js';
import { sendSuccess } from '../utils/response.js';

export async function listIssues(req, res) {
  const { issues, meta } = await issueService.listIssues(req.user, req.query);
  return sendSuccess(res, { issues }, 200, meta);
}

export async function createIssue(req, res) {
  const result = await issueService.createIssue(req.user, req.body);
  return sendSuccess(res, result, 201);
}

export async function getIssue(req, res) {
  const result = await issueService.getIssueById(req.user, req.params.id);
  return sendSuccess(res, result, 200);
}

export async function updateIssue(req, res) {
  const result = await issueService.updateIssue(req.user, req.params.id, req.body);
  return sendSuccess(res, result, 200);
}

export async function deleteIssue(req, res) {
  const result = await issueService.deleteIssue(req.user, req.params.id);
  return sendSuccess(res, result, 200);
}
