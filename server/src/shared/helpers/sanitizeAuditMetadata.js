const REDACTED = '[REDACTED]';

// eslint-disable-next-line security/detect-non-literal-regexp -- built from a hardcoded, static list, never from user input
const SENSITIVE_KEY_PATTERN = new RegExp(
  [
    'password',
    'passwordhash',
    'refreshtoken',
    'refreshtokenhash',
    'accesstoken',
    '^token$',
    'authorization',
    'cookie',
    'apikey',
    'apisecret',
    'cloudinaryapisecret',
    'mongodburi',
    'jwtaccesssecret',
    'jwtrefreshsecret',
    'contenthash',
    'clinicalnotes',
    'dosetext',
    'instructions',
    'doctorregistrationnumber',
    'nic',
  ].join('|'),
  'i'
);

const MAX_DEPTH = 6;
const MAX_STRING_LENGTH = 500;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);

export const sanitizeAuditMetadata = (input, depth = 0) => {
  if (input === null || input === undefined) {
    return input;
  }

  if (depth >= MAX_DEPTH) {
    return '[TRUNCATED]';
  }

  if (input instanceof Date) {
    return input.toISOString();
  }

  if (typeof input === 'string') {
    return input.length > MAX_STRING_LENGTH ? `${input.slice(0, MAX_STRING_LENGTH)}...` : input;
  }

  if (typeof input === 'number' || typeof input === 'boolean') {
    return input;
  }

  if (Array.isArray(input)) {
    return input.slice(0, 50).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }

  if (isPlainObject(input)) {
    const result = {};

    for (const [key, value] of Object.entries(input)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        result[key] = REDACTED;
        continue;
      }

      result[key] = sanitizeAuditMetadata(value, depth + 1);
    }

    return result;
  }

  return String(input);
};
