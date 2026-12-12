import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/response.js';

export async function listUsers(req, res) {
  const result = await userService.listUsers(req.user, req.query);
  return sendSuccess(res, result, 200);
}
