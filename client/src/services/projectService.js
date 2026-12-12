import api from './api';
import { adaptProject, toApiEnum, toApiProjectPayload } from './adapters';

export async function listProjects(params = {}) {
  const query = {};
  if (params.status && params.status !== 'all') query.status = toApiEnum(params.status);
  if (params.search) query.search = params.search;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;

  const { data } = await api.get('/projects', { params: query });
  return {
    projects: (data.data.projects || []).map(adaptProject),
    meta: data.meta,
  };
}

export async function createProject(payload) {
  const { data } = await api.post('/projects', toApiProjectPayload(payload));
  return adaptProject(data.data.project);
}

export async function getProject(idOrKey) {
  const { data } = await api.get(`/projects/${encodeURIComponent(idOrKey)}`);
  return adaptProject(data.data.project);
}

export async function updateProject(idOrKey, updates) {
  const { data } = await api.patch(
    `/projects/${encodeURIComponent(idOrKey)}`,
    toApiProjectPayload(updates)
  );
  return adaptProject(data.data.project);
}

export async function deleteProject(idOrKey) {
  const { data } = await api.delete(`/projects/${encodeURIComponent(idOrKey)}`);
  return data.data;
}
