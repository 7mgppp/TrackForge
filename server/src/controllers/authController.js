import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/response.js';

export async function register(req, res) {
  const result = await authService.registerUser(req.body);
  return sendSuccess(res, result, 201);
}

export async function login(req, res) {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, result, 200);
}

export async function me(req, res) {
  const result = await authService.getCurrentUser(req.user._id);
  return sendSuccess(res, result, 200);
}
