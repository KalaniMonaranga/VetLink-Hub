import { Notification } from './notification.model.js';
import { ApiError } from '../../core/ApiError.js';
import { publishToUser } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS, NOTIFICATION_TYPE_TO_SOCKET_EVENT } from '../../realtime/eventNames.js';

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const endOfDay = (date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const createNotificationIfNotDuplicate = async ({
  recipient,
  type,
  title,
  message,
  relatedPet,
  relatedEntityType,
  relatedEntityId,
  scheduledFor = new Date(),
}) => {
  const existing = await Notification.findOne({
    recipient,
    type,
    relatedEntityType,
    relatedEntityId,
    scheduledFor: { $gte: startOfDay(scheduledFor), $lte: endOfDay(scheduledFor) },
  });

  if (existing) {
    return existing;
  }

  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedPet,
    relatedEntityType,
    relatedEntityId,
    scheduledFor,
  });

  publishNotificationCreated(notification);

  return notification;
};

// Publishing happens strictly after Notification.create() above has
// resolved, so the persistent record always exists before any client can
// learn about it in real time. publishToUser is a no-op when Socket.IO is
// not initialized (e.g. under the test suite) and never throws.
const publishNotificationCreated = (notification) => {
  const payload = {
    notificationId: notification.notificationId,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    status: notification.isRead ? 'read' : 'unread',
    entityType: notification.relatedEntityType,
    entityBusinessId: notification.relatedEntityId,
    createdAt: notification.createdAt,
  };

  publishToUser(notification.recipient, SOCKET_EVENTS.NOTIFICATION_NEW, payload);

  const domainEvent = NOTIFICATION_TYPE_TO_SOCKET_EVENT[notification.type];
  if (domainEvent) {
    publishToUser(notification.recipient, domainEvent, payload);
  }
};

export const listNotificationsForUser = async (userId) => {
  return Notification.find({ recipient: userId }).sort({ scheduledFor: -1 });
};

export const getUnreadNotificationCount = async (userId) => {
  return Notification.countDocuments({ recipient: userId, isRead: false });
};

export const markNotificationAsRead = async (userId, notificationId) => {
  const notification = await Notification.findOne({ notificationId, recipient: userId });

  if (!notification) {
    throw ApiError.notFound('Notification not found');
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  publishToUser(userId, SOCKET_EVENTS.NOTIFICATION_READ, { notificationId: notification.notificationId });

  const unreadCount = await getUnreadNotificationCount(userId);
  publishToUser(userId, SOCKET_EVENTS.NOTIFICATION_UNREAD_COUNT, { unreadCount });

  return notification;
};

export const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  publishToUser(userId, SOCKET_EVENTS.NOTIFICATION_UNREAD_COUNT, { unreadCount: 0 });

  return result.modifiedCount;
};
