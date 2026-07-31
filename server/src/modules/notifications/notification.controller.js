import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  listNotificationsForUser,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from './notification.service.js';

export const list = asyncHandler(async (req, res) => {
  const notifications = await listNotificationsForUser(req.user.id);
  new ApiResponse(200, { notifications }, 'Notifications retrieved').send(res);
});

export const unreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await getUnreadNotificationCount(req.user.id);
  new ApiResponse(200, { unreadCount }, 'Unread notification count retrieved').send(res);
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationAsRead(req.user.id, req.params.notificationId);
  new ApiResponse(200, { notification }, 'Notification marked as read').send(res);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const modifiedCount = await markAllNotificationsAsRead(req.user.id);
  new ApiResponse(200, { modifiedCount }, 'All notifications marked as read').send(res);
});
