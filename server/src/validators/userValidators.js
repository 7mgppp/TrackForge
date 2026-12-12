import { query } from 'express-validator';

export const listUsersValidator = [
  query('project').optional().isString().trim().notEmpty(),
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];
