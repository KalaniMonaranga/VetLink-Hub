import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { chatbotRateLimiter } from '../../middleware/rateLimitMiddleware.js';
import { sendMessage } from './chatbot.controller.js';

const router = Router();

router.use(authMiddleware);

router.post('/', chatbotRateLimiter, sendMessage);

export default router;
