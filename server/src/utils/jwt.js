import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

function getRequiredSecret() {
  const secret = env.jwtSecret;
  if (!secret) {
    throw new AppError(
      'JWT_SECRET is not configured on the server.',
      500,
      'SERVER_MISCONFIGURED'
    );
  }
  return secret;
}

export function signAccessToken(user) {
  const payload = {
    sub: String(user._id || user.id),
    role: user.role,
  };

  return jwt.sign(payload, getRequiredSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, getRequiredSecret());
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error.name === 'TokenExpiredError') {
      throw AppError.unauthorized('Authentication token has expired.', 'TOKEN_EXPIRED');
    }
    throw AppError.unauthorized('Invalid authentication token.', 'INVALID_TOKEN');
  }
}
