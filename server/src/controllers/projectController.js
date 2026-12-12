import * as projectService from '../services/projectService.js';
import { sendSuccess } from '../utils/response.js';

export async function listProjects(req, res) {
  const { projects, meta } = await projectService.listProjects(req.user, req.query);
  return sendSuccess(res, { projects }, 200, meta);
}

export async function createProject(req, res) {
  const result = await projectService.createProject(req.user, req.body);
  return sendSuccess(res, result, 201);
}

export async function getProject(req, res) {
  const result = await projectService.getProjectById(req.user, req.params.id);
  return sendSuccess(res, result, 200);
}

export async function updateProject(req, res) {
  const result = await projectService.updateProject(req.user, req.params.id, req.body);
  return sendSuccess(res, result, 200);
}

export async function deleteProject(req, res) {
  const result = await projectService.deleteProject(req.user, req.params.id);
  return sendSuccess(res, result, 200);
}
