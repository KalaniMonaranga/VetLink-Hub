import { ROLES } from './roles';

// Maps a notification's relatedEntityType to a role-appropriate detail
// route. Deliberately conservative: a type/role combination with no known
// safe destination renders as plain, non-interactive text rather than
// guessing at a URL.
const ROUTE_BUILDERS = {
  [ROLES.OWNER]: {
    appointment: (id) => `/owner/appointments/${id}`,
    emergency_request: (id) => `/owner/emergencies/${id}`,
    service_booking: (id) => `/owner/service-bookings/${id}`,
    adoption_application: (id) => `/owner/adoption-applications/${id}`,
  },
  [ROLES.VETERINARIAN]: {
    appointment: () => `/veterinarian`,
  },
  [ROLES.SERVICE_PROVIDER]: {
    service_booking: (id) => `/provider/bookings/${id}`,
    adoption_application: (id) => `/provider/adoption-applications/${id}`,
    review: () => `/provider/reviews`,
  },
  [ROLES.ADMIN]: {
    appointment: (id) => `/admin/appointments/${id}`,
    emergency_request: (id) => `/admin/emergencies/${id}`,
    service_booking: (id) => `/admin/marketplace/bookings/${id}`,
    adoption_application: (id) => `/admin/adoptions/applications/${id}`,
    review: (id) => `/admin/reviews/${id}`,
    veterinarian: (id) => `/admin/verifications/veterinarians/${id}`,
    provider: (id) => `/admin/verifications/providers/${id}`,
  },
};

export function resolveNotificationLink(role, notification) {
  const { relatedEntityType, relatedEntityId } = notification;
  if (!relatedEntityType) {
    return null;
  }
  const builder = ROUTE_BUILDERS[role]?.[relatedEntityType];
  if (!builder) {
    return null;
  }
  return builder(relatedEntityId);
}
