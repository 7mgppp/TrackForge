import api from './api';
import { adaptUser } from './adapters';

export async function register({ name, email, password }) {
  const { data } = await api.post('/auth/register', { name, email, password });
  return {
    user: adaptUser(data.data.user),
    token: data.data.token,
  };
}

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return {
    user: adaptUser(data.data.user),
    token: data.data.token,
  };
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return adaptUser(data.data.user);
}
