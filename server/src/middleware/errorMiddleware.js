import { env } from '../config/env.js';

function normalizeError(err) {
  // Operational AppError
  if (err.isOperational) {
    return {
      statusCode: err.statusCode,
      code: err.code || 'APP_ERROR',
      message: err.message,
      details: err.details,
    };
  }

  // Malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    };
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      code: 'INVALID_ID',
      message: `Invalid value for ${err.path || 'identifier'}.`,
    };
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details,
    };
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = fields.length ? fields.join(', ') : 'field';
    return {
      statusCode: 409,
      code: 'DUPLICATE_KEY',
      message: `A record with this ${fieldLabel} already exists.`,
      details: fields.map((field) => ({
        field,
        message: `${field} must be unique`,
      })),
    };
  }

  // Fallback internal server error
  return {
    statusCode: err.statusCode || 500,
    code: 'INTERNAL_ERROR',
    message: env.isProduction ? 'Internal server error' : err.message || 'Internal server error',
  };
}

export function errorMiddleware(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (!env.isTest && normalized.statusCode >= 500) {
    console.error('[TrackForge API Error]', err);
  }

  const errorPayload = {
    code: normalized.code,
    message: normalized.message,
  };

  if (normalized.details) {
    errorPayload.details = normalized.details;
  }

  if (!env.isProduction && !env.isTest && normalized.statusCode >= 500 && err.stack) {
    errorPayload.stack = err.stack;
  }

  return res.status(normalized.statusCode).json({
    success: false,
    error: errorPayload,
  });
}
