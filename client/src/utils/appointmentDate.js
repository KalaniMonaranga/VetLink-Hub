const DEFAULT_TIMEZONE = 'Asia/Colombo';
const TIMEZONE_LABEL = 'Sri Lanka Time';

function toValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAppointmentDate(value, timezone = DEFAULT_TIMEZONE) {
  const date = toValidDate(value);
  if (!date) return 'Not provided';

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function formatAppointmentTime(value, timezone = DEFAULT_TIMEZONE) {
  const date = toValidDate(value);
  if (!date) return 'Not provided';

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatAppointmentDateTime(value, timezone = DEFAULT_TIMEZONE) {
  const date = toValidDate(value);
  if (!date) return 'Not provided';

  return `${formatAppointmentDate(value, timezone)}, ${formatAppointmentTime(value, timezone)}`;
}

export function timezoneLabel() {
  return TIMEZONE_LABEL;
}
