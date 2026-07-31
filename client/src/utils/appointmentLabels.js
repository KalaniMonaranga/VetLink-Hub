export const APPOINTMENT_SERVICE_LABELS = {
  general_consultation: 'General Consultation',
  emergency_care: 'Emergency Care',
  vaccination: 'Vaccination',
  surgery: 'Surgery',
  diagnostics: 'Diagnostics',
  pharmacy: 'Pharmacy',
  laboratory: 'Laboratory',
  pet_transport: 'Pet Transport',
  hospitalization: 'Hospitalization',
  grooming: 'Grooming',
  boarding: 'Boarding',
};

export function formatServiceLabel(service) {
  return APPOINTMENT_SERVICE_LABELS[service] || service || 'Not provided';
}
