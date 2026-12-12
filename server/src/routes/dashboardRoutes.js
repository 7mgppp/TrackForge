import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  dashboardActivityValidator,
  dashboardStatsValidator,
} from '../validators/dashboardValidators.js';

const router = Router();

router.use(authenticate);

router.get('/stats', dashboardStatsValidator, validateRequest, dashboardController.getStats);
router.get(
  '/activity',
  dashboardActivityValidator,
  validateRequest,
  dashboardController.getActivity
);

export default router;
