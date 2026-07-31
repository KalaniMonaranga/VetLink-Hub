const STATUS_MESSAGES = {
  400: 'Please review the information and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  409: 'This action conflicts with existing information.',
  429: 'Too many requests. Please wait and try again.',
  500: 'Something went wrong. Please try again later.',
};

export function friendlyMessageForStatus(status, fallback) {
  if (status && STATUS_MESSAGES[status]) {
    return STATUS_MESSAGES[status];
  }
  if (status && status >= 500) {
    return STATUS_MESSAGES[500];
  }
  if (!status) {
    return 'Unable to reach the server. Check your connection and try again.';
  }
  return fallback || STATUS_MESSAGES[500];
}
