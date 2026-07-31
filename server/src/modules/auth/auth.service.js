import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { ROLES } from '../../shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashRefreshToken,
  compareRefreshToken,
} from './token.service.js';

const PENDING_APPROVAL_ROLES = [ROLES.VETERINARIAN, ROLES.SERVICE_PROVIDER];

const buildAuthTokens = async (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = await hashRefreshToken(refreshToken);
  await user.save();

  return { accessToken, refreshToken };
};

export const registerUser = async ({ firstName, lastName, email, password, phone, role }) => {
  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });

  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const accountStatus = PENDING_APPROVAL_ROLES.includes(role)
    ? ACCOUNT_STATUS.PENDING
    : ACCOUNT_STATUS.ACTIVE;

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phone,
    role,
    accountStatus,
  });

  const { accessToken, refreshToken } = await buildAuthTokens(user);

  return { user, accessToken, refreshToken };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+password'
  );

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const { accessToken, refreshToken } = await buildAuthTokens(user);

  user.lastLoginAt = new Date();
  await user.save();

  return { user, accessToken, refreshToken };
};

export const refreshUserSession = async (refreshToken) => {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token is required');
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');

  if (!user || !user.refreshTokenHash) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const isTokenValid = await compareRefreshToken(refreshToken, user.refreshTokenHash);

  if (!isTokenValid) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const newRefreshToken = generateRefreshToken(user);
  const newAccessToken = generateAccessToken(user);
  const newHash = await hashRefreshToken(newRefreshToken);

  // Atomic compare-and-swap: the filter re-checks refreshTokenHash still
  // matches what was just verified above. If two requests race with the
  // same (still-valid) refresh token, only the update whose filter still
  // matches at write time succeeds — the loser's refreshTokenHash no
  // longer matches (the winner already swapped it in), so it matches zero
  // documents and is rejected instead of silently overwriting the winner's
  // rotation with its own.
  const updatedUser = await User.findOneAndUpdate(
    { _id: user._id, refreshTokenHash: user.refreshTokenHash },
    { refreshTokenHash: newHash },
    { new: true }
  );

  if (!updatedUser) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  return { user: updatedUser, accessToken: newAccessToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (userId) => {
  await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return user;
};
