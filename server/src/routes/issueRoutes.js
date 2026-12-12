import { Router } from 'express';
import * as issueController from '../controllers/issueController.js';
import * as commentController from '../controllers/commentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createIssueValidator,
  listIssuesValidator,
  updateIssueValidator,
} from '../validators/issueValidators.js';
import {
  createCommentValidator,
  listCommentsValidator,
} from '../validators/commentValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', listIssuesValidator, validateRequest, issueController.listIssues);
router.post('/', createIssueValidator, validateRequest, issueController.createIssue);
router.get('/:id', issueController.getIssue);
router.patch('/:id', updateIssueValidator, validateRequest, issueController.updateIssue);
router.delete('/:id', issueController.deleteIssue);

// Issue Comments
router.get(
  '/:id/comments',
  listCommentsValidator,
  validateRequest,
  commentController.listComments
);
router.post(
  '/:id/comments',
  createCommentValidator,
  validateRequest,
  commentController.createComment
);

export default router;
