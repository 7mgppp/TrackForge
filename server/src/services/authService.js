import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';

export async function registerUser({ name, email, password, avatar = '' }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw AppError.conflict('An account with this email already exists.', 'EMAIL_TAKEN');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    avatar,
    role: 'MEMBER',
  });

  const token = signAccessToken(user);
  return { user: user.toJSON(), token };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAccessToken(user);
  return { user: user.toJSON(), token };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found.');
  }
  return { user: user.toJSON() };
}
