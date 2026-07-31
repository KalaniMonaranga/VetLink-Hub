export const OWNER_URGENCY_LABELS = {
  low: 'Low — no immediate danger noticed',
  medium: 'Medium — concerning but stable',
  high: 'High — serious symptoms',
  critical: 'Critical — immediate danger',
};

export function formatUrgencyLabel(urgency) {
  return OWNER_URGENCY_LABELS[urgency] || urgency || 'Not provided';
}

export const EMERGENCY_STATUS_LABELS = {
  pending: 'Submitted',
  matching: 'Finding Clinics',
  matched: 'Clinics Found',
  clinic_selected: 'Clinic Selected',
  accepted: 'Accepted by Clinic',
  rejected: 'Declined by Clinic',
  en_route: 'Clinic En Route',
  arrived: 'Clinic Arrived',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function formatEmergencyStatusLabel(status) {
  if (EMERGENCY_STATUS_LABELS[status]) return EMERGENCY_STATUS_LABELS[status];
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

const TERMINAL_STATUSES = ['rejected', 'completed', 'cancelled'];

export function isTerminalEmergencyStatus(status) {
  return TERMINAL_STATUSES.includes(status);
}

const OWNER_CANCELLABLE_STATUSES = ['pending', 'matching', 'matched', 'clinic_selected'];

export function isEmergencyRequestCancellable(status) {
  return OWNER_CANCELLABLE_STATUSES.includes(status);
}

export function findSelectedClinicId(request) {
  if (!request?.selectedClinic || !Array.isArray(request.matchedClinics)) return null;
  const match = request.matchedClinics.find(
    (entry) => String(entry.clinic) === String(request.selectedClinic)
  );
  return match?.clinicId || null;
}
