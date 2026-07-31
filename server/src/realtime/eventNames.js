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

// Notification.type values (see notification.model.js) mapped to the
// socket event that should accompany each persisted notification.
export const NOTIFICATION_TYPE_TO_SOCKET_EVENT = Object.freeze({
  appointment_requested: SOCKET_EVENTS.APPOINTMENT_CREATED,
  appointment_confirmed: SOCKET_EVENTS.APPOINTMENT_CONFIRMED,
  appointment_rejected: SOCKET_EVENTS.APPOINTMENT_UPDATED,
  appointment_rescheduled: SOCKET_EVENTS.APPOINTMENT_UPDATED,
  appointment_cancelled: SOCKET_EVENTS.APPOINTMENT_CANCELLED,
  appointment_reminder: SOCKET_EVENTS.APPOINTMENT_REMINDER,
  appointment_completed: SOCKET_EVENTS.APPOINTMENT_UPDATED,
  appointment_no_show: SOCKET_EVENTS.APPOINTMENT_UPDATED,
  appointment_updated: SOCKET_EVENTS.APPOINTMENT_UPDATED,

  service_booking_requested: SOCKET_EVENTS.SERVICE_BOOKING_CREATED,
  service_booking_accepted: SOCKET_EVENTS.SERVICE_BOOKING_ACCEPTED,
  service_booking_rejected: SOCKET_EVENTS.SERVICE_BOOKING_REJECTED,
  service_booking_started: SOCKET_EVENTS.SERVICE_BOOKING_STARTED,
  service_booking_completed: SOCKET_EVENTS.SERVICE_BOOKING_COMPLETED,
  service_booking_cancelled: SOCKET_EVENTS.SERVICE_BOOKING_CANCELLED,

  adoption_application_submitted: SOCKET_EVENTS.ADOPTION_APPLICATION_CREATED,
  adoption_application_under_review: SOCKET_EVENTS.ADOPTION_APPLICATION_UPDATED,
  adoption_application_approved: SOCKET_EVENTS.ADOPTION_APPLICATION_APPROVED,
  adoption_application_rejected: SOCKET_EVENTS.ADOPTION_APPLICATION_REJECTED,
  adoption_application_withdrawn: SOCKET_EVENTS.ADOPTION_APPLICATION_WITHDRAWN,

  review_created: SOCKET_EVENTS.REVIEW_CREATED,
  review_response_added: SOCKET_EVENTS.REVIEW_MODERATED,

  emergency_created: SOCKET_EVENTS.EMERGENCY_CREATED,
  emergency_clinic_matched: SOCKET_EVENTS.EMERGENCY_CLINIC_MATCHED,
  emergency_clinic_selected: SOCKET_EVENTS.EMERGENCY_CLINIC_SELECTED,
  emergency_status_updated: SOCKET_EVENTS.EMERGENCY_UPDATED,
  emergency_cancelled: SOCKET_EVENTS.EMERGENCY_CANCELLED,

  verification_updated: SOCKET_EVENTS.VERIFICATION_UPDATED,
});

export const socketRoomNames = Object.freeze({
  user: (userId) => `user:${userId}`,
  role: (role) => `role:${role}`,
  admin: () => 'admin',
  clinic: (clinicId) => `clinic:${clinicId}`,
  appointment: (appointmentId) => `appointment:${appointmentId}`,
  emergency: (emergencyRequestId) => `emergency:${emergencyRequestId}`,
  serviceBooking: (serviceBookingId) => `service-booking:${serviceBookingId}`,
  adoptionApplication: (applicationId) => `adoption-application:${applicationId}`,
});
