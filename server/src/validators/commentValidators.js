import { body, query } from 'express-validator';

export const listCommentsValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];

export const createCommentValidator = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 4000 })
    .withMessage('Comment content must be between 1 and 4000 characters'),
];
