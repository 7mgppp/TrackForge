import api from './api';
import { adaptIssue, toApiIssuePayload, toApiIssueQuery } from './adapters';

export async function listIssues(params = {}) {
  const { data } = await api.get('/issues', { params: toApiIssueQuery(params) });
  return {
    issues: (data.data.issues || []).map(adaptIssue),
    meta: data.meta,
  };
}

export async function createIssue(payload) {
  const { data } = await api.post('/issues', toApiIssuePayload(payload));
  return adaptIssue(data.data.issue);
}

export async function getIssue(idOrKey) {
  const { data } = await api.get(`/issues/${encodeURIComponent(idOrKey)}`);
  return adaptIssue(data.data.issue);
}

export async function updateIssue(idOrKey, updates) {
  const { data } = await api.patch(
    `/issues/${encodeURIComponent(idOrKey)}`,
    toApiIssuePayload(updates)
  );
  return adaptIssue(data.data.issue);
}

export async function deleteIssue(idOrKey) {
  const { data } = await api.delete(`/issues/${encodeURIComponent(idOrKey)}`);
  return data.data;
}
