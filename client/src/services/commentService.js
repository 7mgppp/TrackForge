import api from './api';
import { adaptComment } from './adapters';

export async function listComments(issueIdOrKey, params = {}) {
  const { data } = await api.get(`/issues/${encodeURIComponent(issueIdOrKey)}/comments`, {
    params,
  });
  return {
    comments: (data.data.comments || []).map(adaptComment),
    meta: data.meta,
  };
}

export async function createComment(issueIdOrKey, content) {
  const { data } = await api.post(`/issues/${encodeURIComponent(issueIdOrKey)}/comments`, {
    content,
  });
  return adaptComment(data.data.comment);
}
