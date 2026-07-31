const REQUIRED_KEYS = [
  'NODE_ENV',
  'PORT',
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'CLIENT_URL',
];

// Upload routes (pet photos, verification documents, clinic/adoption
// images) are always mounted, so a real Cloudinary account is required to
// start the server outside of tests. Tests mock the Cloudinary SDK
// entirely and never reach validateEnvironment() (see tests/setup/testApp.js).
const CLOUDINARY_REQUIRED_KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

const MIN_SECRET_LENGTH_PRODUCTION = 32;

const readExpiry = (primaryKey, legacyKey, fallback) =>
  process.env[primaryKey] || process.env[legacyKey] || fallback;

const isLocalhostUrl = (url) => {
  try {
    const { hostname } = new URL(url);
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  } catch {
    return false;
  }
};

const isDevelopmentDatabaseName = (uri) => {
  return /vetlink_hub_development|localhost|127\.0\.0\.1/i.test(uri);
};

export const validateEnvironment = () => {
  const errors = [];
  const nodeEnv = process.env.NODE_ENV || 'development';

  for (const key of REQUIRED_KEYS) {
    if (!process.env[key] || String(process.env[key]).trim() === '') {
      errors.push(`Missing required environment variable: ${key}`);
    }
  }

  if (nodeEnv !== 'test') {
    for (const key of CLOUDINARY_REQUIRED_KEYS) {
      if (!process.env[key] || String(process.env[key]).trim() === '') {
        errors.push(`Missing required environment variable: ${key} (required for media uploads)`);
      }
    }
  }

  const jwtAccessExpires = readExpiry('JWT_ACCESS_EXPIRES_IN', 'JWT_ACCESS_EXPIRES', null);
  const jwtRefreshExpires = readExpiry('JWT_REFRESH_EXPIRES_IN', 'JWT_REFRESH_EXPIRES', null);

  if (!jwtAccessExpires) {
    errors.push('Missing required environment variable: JWT_ACCESS_EXPIRES_IN');
  }
  if (!jwtRefreshExpires) {
    errors.push('Missing required environment variable: JWT_REFRESH_EXPIRES_IN');
  }

  if (nodeEnv === 'production') {
    if (process.env.JWT_ACCESS_SECRET && process.env.JWT_ACCESS_SECRET.length < MIN_SECRET_LENGTH_PRODUCTION) {
      errors.push(`JWT_ACCESS_SECRET must be at least ${MIN_SECRET_LENGTH_PRODUCTION} characters in production`);
    }

    if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < MIN_SECRET_LENGTH_PRODUCTION) {
      errors.push(`JWT_REFRESH_SECRET must be at least ${MIN_SECRET_LENGTH_PRODUCTION} characters in production`);
    }

    if (process.env.JWT_ACCESS_SECRET && process.env.JWT_REFRESH_SECRET && process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
      errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must not be identical in production');
    }

    if (process.env.MONGODB_URI && isDevelopmentDatabaseName(process.env.MONGODB_URI)) {
      errors.push('MONGODB_URI must not point to a development or local database in production');
    }

    if (process.env.CLIENT_URL && isLocalhostUrl(process.env.CLIENT_URL)) {
      errors.push('CLIENT_URL must not use localhost in production');
    }
  }

  if (errors.length > 0) {
    const error = new Error(
      `Environment validation failed with ${errors.length} error(s):\n- ${errors.join('\n- ')}`
    );
    error.validationErrors = errors;
    throw error;
  }

  return true;
};
