import { Router } from 'express';
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  forgotPassword,
  resetPasswordHandler,
} from './auth.controller.js';
import {
  validateRegisterInput,
  validateLoginInput,
  validateForgotPasswordInput,
  validateResetPasswordInput,
} from './auth.validator.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import {
  authRateLimiter,
  registrationRateLimiter,
  refreshTokenRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
} from '../../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/register', registrationRateLimiter, validateRegisterInput, register);
router.post('/login', authRateLimiter, validateLoginInput, login);
router.post('/refresh', refreshTokenRateLimiter, refresh);
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getMe);
router.post('/forgot-password', forgotPasswordRateLimiter, validateForgotPasswordInput, forgotPassword);
router.post('/reset-password', resetPasswordRateLimiter, validateResetPasswordInput, resetPasswordHandler);

export default router;
