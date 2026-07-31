import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, setupCompletedServiceBooking } from '../helpers/authTestHelper.js';

const createNotificationDirectly = async (recipientId, overrides = {}) => {
  const { Notification } = await import('../../src/modules/notifications/notification.model.js');
  return Notification.create({
    recipient: recipientId,
    type: 'general',
    title: 'Test notification',
    message: 'This is a test notification',
    ...overrides,
  });
};

describe('Notifications', () => {
  it('lists notifications for the authenticated user, most recent first', async () => {
    const owner = await registerOwner();
    await createNotificationDirectly(owner.user._id, { scheduledFor: new Date(Date.now() - 60000) });
    await createNotificationDirectly(owner.user._id, { title: 'Second', scheduledFor: new Date() });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(2);
    expect(res.body.data.notifications[0].title).toBe('Second');
  });

  it('returns an empty list for a user with no notifications', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(0);
  });

  it('only returns notifications belonging to the requesting user', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    await createNotificationDirectly(owner1.user._id);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications').set(authHeader(owner2.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(0);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications');

    expect(res.status).toBe(401);
  });

  it('marks a single notification as read', async () => {
    const owner = await registerOwner();
    const notification = await createNotificationDirectly(owner.user._id);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/notifications/${notification.notificationId}/read`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.notification.isRead).toBe(true);
    expect(res.body.data.notification.readAt).toBeTypeOf('string');
  });

  it('returns 404 when marking a nonexistent notification as read', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/notifications/NOT-999999/read')
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 404 (not general leak) when marking another user\'s notification as read', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const notification = await createNotificationDirectly(owner1.user._id);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/notifications/${notification.notificationId}/read`)
      .set(authHeader(owner2.accessToken));

    expect(res.status).toBe(404);
  });

  it('marks all unread notifications as read in one call', async () => {
    const owner = await registerOwner();
    await createNotificationDirectly(owner.user._id);
    await createNotificationDirectly(owner.user._id, { title: 'Second' });
    const request = await getRequestAgent();

    const res = await request.patch('/api/v1/notifications/read-all').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.modifiedCount).toBe(2);

    const listRes = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));
    expect(listRes.body.data.notifications.every((n) => n.isRead)).toBe(true);
  });

  it('does not re-mark already-read notifications (modifiedCount reflects only unread ones)', async () => {
    const owner = await registerOwner();
    await createNotificationDirectly(owner.user._id);
    const request = await getRequestAgent();

    await request.patch('/api/v1/notifications/read-all').set(authHeader(owner.accessToken));
    const res = await request.patch('/api/v1/notifications/read-all').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.modifiedCount).toBe(0);
  });

  it('generates a real notification as a side effect of a business event (service booking request)', async () => {
    const { owner } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.notifications.some((n) => n.type === 'service_booking_requested')).toBe(true);
  });

  it('returns the unread notification count for the authenticated user', async () => {
    const owner = await registerOwner();
    await createNotificationDirectly(owner.user._id);
    await createNotificationDirectly(owner.user._id, { title: 'Second' });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications/unread-count').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.unreadCount).toBe(2);
  });

  it('excludes already-read notifications from the unread count', async () => {
    const owner = await registerOwner();
    const notification = await createNotificationDirectly(owner.user._id);
    await createNotificationDirectly(owner.user._id, { title: 'Second' });
    const request = await getRequestAgent();

    await request.patch(`/api/v1/notifications/${notification.notificationId}/read`).set(authHeader(owner.accessToken));
    const res = await request.get('/api/v1/notifications/unread-count').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.unreadCount).toBe(1);
  });

  it('returns 401 for unread-count without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/notifications/unread-count');

    expect(res.status).toBe(401);
  });
});
