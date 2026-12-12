import api from './api';
import { adaptActivity, adaptDashboardStats } from './adapters';

export async function getStats(params = {}) {
  const { data } = await api.get('/dashboard/stats', { params });
  return adaptDashboardStats(data.data);
}

export async function getActivity(params = {}) {
  const { data } = await api.get('/dashboard/activity', { params });
  return (data.data.activities || []).map(adaptActivity);
}
