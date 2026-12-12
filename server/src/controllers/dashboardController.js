import * as dashboardService from '../services/dashboardService.js';
import { sendSuccess } from '../utils/response.js';

export async function getStats(req, res) {
  const data = await dashboardService.getDashboardStats(req.user, req.query);
  return sendSuccess(res, data, 200);
}

export async function getActivity(req, res) {
  const data = await dashboardService.getDashboardActivity(req.user, req.query);
  return sendSuccess(res, data, 200);
}
