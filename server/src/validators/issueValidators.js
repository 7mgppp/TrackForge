import { body, query } from 'express-validator';
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/index.js';

const ALLOWED_SORTS = [
  'updatedAt',
  '-updatedAt',
  'createdAt',
  '-createdAt',
  'dueDate',
  '-dueDate',
];

export const listIssuesValidator = [
  query('project').optional().isString().trim().notEmpty(),
  query('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
  query('priority')
    .optional()
    .isIn(ISSUE_PRIORITIES)
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  query('assignee')
    .optional()
    .isMongoId()
    .withMessage('assignee must be a valid user ObjectId'),
  query('reporter')
    .optional()
    .isMongoId()
    .withMessage('reporter must be a valid user ObjectId'),
  query('label').optional().isString().trim().isLength({ max: 32 }),
  query('search').optional().isString().trim().isLength({ max: 120 }),
  query('sort')
    .optional()
    .isIn(ALLOWED_SORTS)
    .withMessage(`sort must be one of: ${ALLOWED_SORTS.join(', ')}`),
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

export const createIssueValidator = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('project')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Project ID or key is required'),
  body('assignee')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || /^[a-f\d]{24}$/i.test(value))
    .withMessage('assignee must be a valid user ObjectId or null'),
  body('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(ISSUE_PRIORITIES)
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  body('dueDate')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || !Number.isNaN(Date.parse(value)))
    .withMessage('dueDate must be a valid ISO date or null'),
  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('labels must be an array of up to 10 strings'),
  body('labels.*')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 32 })
    .withMessage('Each label must be 1-32 characters'),
];

export const updateIssueValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('assignee')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || /^[a-f\d]{24}$/i.test(value))
    .withMessage('assignee must be a valid user ObjectId or null'),
  body('status')
    .optional()
    .isIn(ISSUE_STATUSES)
    .withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(ISSUE_PRIORITIES)
    .withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
  body('dueDate')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || !Number.isNaN(Date.parse(value)))
    .withMessage('dueDate must be a valid ISO date or null'),
  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('labels must be an array of up to 10 strings'),
  body('labels.*')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 32 })
    .withMessage('Each label must be 1-32 characters'),
];
