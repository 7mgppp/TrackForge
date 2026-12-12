import { AppError } from '../utils/AppError.js';

export function notFoundMiddleware(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}
