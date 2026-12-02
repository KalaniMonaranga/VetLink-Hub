import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { ROLES } from '../../shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';
import { env } from '../../config/environment.js';
import { logger } from '../../config/logger.js';
import { sendEmail } from '../email/email.service.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildPasswordResetEmail } from '../email/templates/passwordResetEmailTemplate.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashRefreshToken,
  compareRefreshToken,
  generatePasswordResetToken,
  hashPasswordResetToken,
  comparePasswordResetToken,
} from './token.service.js';

const PENDING_APPROVAL_ROLES = [ROLES.VETERINARIAN, ROLES.SERVICE_PROVIDER];

// Returned by requestPasswordReset() regardless of whether the email
// belongs to an account, so the API response can never be used to enumerate
// registered email addresses.
const GENERIC_FORGOT_PASSWORD_MESSAGE =
  'If an account exists for that email address, a password reset link has been sent.';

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

/**
 * Always resolves — never throws for "email not found" — so the caller
 * (auth.controller.js) can return the exact same response regardless of
 * whether the address belongs to a real account. This mirrors loginUser's
 * generic-failure-message philosophy but inverted: here every outcome must
 * look like success from the outside.
 */
export const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    return { message: GENERIC_FORGOT_PASSWORD_MESSAGE };
  }

  const rawToken = generatePasswordResetToken();
  user.passwordResetTokenHash = hashPasswordResetToken(rawToken);
  user.passwordResetExpiresAt = new Date(
    Date.now() + env.passwordResetTokenExpiresMinutes * 60 * 1000
  );
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  const { subject, html, text } = buildPasswordResetEmail({
    resetUrl,
    expiresInMinutes: env.passwordResetTokenExpiresMinutes,
  });

  try {
    await sendEmail({
      to: user.email,
      subject,
      html,
      text,
      templateName: EMAIL_TEMPLATE_NAMES.PASSWORD_RESET,
    });
  } catch (error) {
    // The email transport failing must not leak account existence to the
    // caller — log for operators, still return the generic response.
    logger.error('Password reset email failed to send', {
      event: 'password_reset_email_failed',
      errorMessage: error.message,
    });
  }

  return { message: GENERIC_FORGOT_PASSWORD_MESSAGE };
};

export const resetPassword = async ({ token, newPassword }) => {
  const invalidTokenError = () =>
    ApiError.badRequest('The password reset link is invalid or has expired.');

  if (!token) {
    throw invalidTokenError();
  }

  const tokenHash = hashPasswordResetToken(token);

  const user = await User.findOne({ passwordResetTokenHash: tokenHash }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt'
  );

  if (!user || !user.passwordResetTokenHash) {
    throw invalidTokenError();
  }

  const isTokenValid = comparePasswordResetToken(token, user.passwordResetTokenHash);

  if (!isTokenValid) {
    throw invalidTokenError();
  }

  if (!user.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) {
    throw invalidTokenError();
  }

  // Atomic compare-and-swap, mirroring refreshUserSession: the filter
  // re-checks passwordResetTokenHash still matches what was just verified,
  // so a raced second use of the same token (or a concurrent reset request
  // that already rotated the hash) can never both succeed.
  const updatedUser = await User.findOneAndUpdate(
    { _id: user._id, passwordResetTokenHash: user.passwordResetTokenHash },
    {
      $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, refreshTokenHash: 1 },
    },
    { new: false }
  ).select('+password');

  if (!updatedUser) {
    throw invalidTokenError();
  }

  updatedUser.password = newPassword;
  updatedUser.passwordChangedAt = new Date();
  await updatedUser.save();

  return { user: updatedUser };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return user;
};
