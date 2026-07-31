// Mirrors server/src/realtime/eventNames.js — kept as a plain object (not
// imported across the client/server boundary) since the two packages never
// share a build step.
export const SOCKET_EVENTS = Object.freeze({
  NOTIFICATION_NEW: 'notification:new',
  NOTIFICATION_UPDATED: 'notification:updated',
  NOTIFICATION_READ: 'notification:read',
  NOTIFICATION_UNREAD_COUNT: 'notification:unread-count',

  APPOINTMENT_CREATED: 'appointment:created',
  APPOINTMENT_UPDATED: 'appointment:updated',
  APPOINTMENT_CANCELLED: 'appointment:cancelled',
  APPOINTMENT_CONFIRMED: 'appointment:confirmed',
  APPOINTMENT_REMINDER: 'appointment:reminder',

  EMERGENCY_CREATED: 'emergency:created',
  EMERGENCY_UPDATED: 'emergency:updated',
  EMERGENCY_CLINIC_MATCHED: 'emergency:clinic-matched',
  EMERGENCY_CLINIC_SELECTED: 'emergency:clinic-selected',
  EMERGENCY_CANCELLED: 'emergency:cancelled',

  SERVICE_BOOKING_CREATED: 'service-booking:created',
  SERVICE_BOOKING_UPDATED: 'service-booking:updated',
  SERVICE_BOOKING_ACCEPTED: 'service-booking:accepted',
  SERVICE_BOOKING_REJECTED: 'service-booking:rejected',
  SERVICE_BOOKING_STARTED: 'service-booking:started',
  SERVICE_BOOKING_COMPLETED: 'service-booking:completed',
  SERVICE_BOOKING_CANCELLED: 'service-booking:cancelled',

  ADOPTION_APPLICATION_CREATED: 'adoption-application:created',
  ADOPTION_APPLICATION_UPDATED: 'adoption-application:updated',
  ADOPTION_APPLICATION_APPROVED: 'adoption-application:approved',
  ADOPTION_APPLICATION_REJECTED: 'adoption-application:rejected',
  ADOPTION_APPLICATION_WITHDRAWN: 'adoption-application:withdrawn',

  VERIFICATION_UPDATED: 'verification:updated',
  CLINIC_UPDATED: 'clinic:updated',
  REVIEW_CREATED: 'review:created',
  REVIEW_MODERATED: 'review:moderated',

  SYSTEM_ANNOUNCEMENT: 'system:announcement',
});
