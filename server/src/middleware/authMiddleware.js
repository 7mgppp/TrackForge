import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(AppError.unauthorized('Missing or malformed Authorization header.'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(AppError.unauthorized('Authentication token is required.'));
  }

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.sub);
  if (!user) {
    return next(AppError.unauthorized('User associated with token no longer exists.'));
  }

  req.user = user;
  return next();
}
