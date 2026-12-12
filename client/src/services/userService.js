import api from './api';
import { adaptUser } from './adapters';

export async function listUsers(params = {}) {
  const { data } = await api.get('/users', { params });
  return (data.data.users || []).map(adaptUser);
}
