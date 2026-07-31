function isAlreadyNormalized(error) {
  return (
    error &&
    typeof error === 'object' &&
    !error.response &&
    !(error instanceof Error) &&
    'status' in error &&
    'message' in error
  );
}

export function normalizeApiError(error) {
  if (isAlreadyNormalized(error)) {
    return error;
  }

  const status = error.response?.status ?? null;
  const message = error.response?.data?.message || error.message || 'Something went wrong';
  const details = error.response?.data?.details ?? null;
  const requestId = error.response?.headers?.['x-request-id'] ?? null;

  return { status, message, details, requestId };
}
