import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { listUsersValidator } from '../validators/userValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', listUsersValidator, validateRequest, userController.listUsers);

export default router;
