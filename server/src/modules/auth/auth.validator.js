import { ApiError } from '../../core/ApiError.js';
import { ROLE_VALUES, ROLES } from '../../shared/constants/roles.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PUBLIC_REGISTERABLE_ROLES = ROLE_VALUES.filter((role) => role !== ROLES.ADMIN);

export const validateRegisterInput = (req, res, next) => {
  const { firstName, lastName, email, password, role } = req.body;
  const errors = [];

  if (!firstName || !firstName.trim()) errors.push('First name is required');
  if (!lastName || !lastName.trim()) errors.push('Last name is required');

  if (!email || !email.trim()) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email is required');
  }

  if (!password) {
    errors.push('Password is required');
  } else if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }

  if (!role) {
    errors.push('Role is required');
  } else if (!PUBLIC_REGISTERABLE_ROLES.includes(role)) {
    errors.push(`Role must be one of: ${PUBLIC_REGISTERABLE_ROLES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Registration validation failed', errors));
  }

  next();
};

export const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || !email.trim()) errors.push('Email is required');
  if (!password) errors.push('Password is required');

  if (errors.length > 0) {
    return next(ApiError.badRequest('Login validation failed', errors));
  }

  next();
};

const RESET_TOKEN_REGEX = /^[a-f0-9]{64}$/;

export const validateForgotPasswordInput = (req, res, next) => {
  const { email } = req.body;
  const errors = [];

  if (!email || !email.trim()) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email is required');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Forgot password validation failed', errors));
  }

  next();
};

export const validateResetPasswordInput = (req, res, next) => {
  const { token, newPassword, confirmPassword } = req.body;
  const errors = [];

  if (!token || typeof token !== 'string' || !token.trim()) {
    errors.push('Reset token is required');
  } else if (!RESET_TOKEN_REGEX.test(token.trim())) {
    errors.push('Reset token is invalid');
  }

  if (!newPassword) {
    errors.push('New password is required');
  } else if (newPassword.length < 8) {
    errors.push('Password must be at least 8 characters');
  }

  if (!confirmPassword) {
    errors.push('Password confirmation is required');
  } else if (newPassword && newPassword !== confirmPassword) {
    errors.push('Passwords do not match');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Reset password validation failed', errors));
  }

  next();
};
