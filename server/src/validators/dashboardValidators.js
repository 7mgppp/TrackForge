import { query } from 'express-validator';

export const dashboardStatsValidator = [
  query('project').optional().isString().trim().notEmpty(),
];

export const dashboardActivityValidator = [
  query('project').optional().isString().trim().notEmpty(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];
