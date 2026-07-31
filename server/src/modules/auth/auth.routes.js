import { Router } from 'express';
import { register, login, refresh, logout, getMe } from './auth.controller.js';
import { validateRegisterInput, validateLoginInput } from './auth.validator.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import {
  authRateLimiter,
  registrationRateLimiter,
  refreshTokenRateLimiter,
} from '../../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/register', registrationRateLimiter, validateRegisterInput, register);
router.post('/login', authRateLimiter, validateLoginInput, login);
router.post('/refresh', refreshTokenRateLimiter, refresh);
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getMe);

export default router;
