import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createProjectValidator,
  listProjectsValidator,
  updateProjectValidator,
} from '../validators/projectValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', listProjectsValidator, validateRequest, projectController.listProjects);
router.post('/', createProjectValidator, validateRequest, projectController.createProject);
router.get('/:id', projectController.getProject);
router.patch('/:id', updateProjectValidator, validateRequest, projectController.updateProject);
router.delete('/:id', projectController.deleteProject);

export default router;
