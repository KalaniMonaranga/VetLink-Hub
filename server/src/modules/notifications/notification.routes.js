import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { list, unreadCount, markRead, markAllRead } from './notification.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/', list);
router.get('/unread-count', unreadCount);
router.patch('/read-all', markAllRead);
router.patch('/:notificationId/read', markRead);

export default router;
