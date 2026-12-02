const ensureTestEnvDefaults = () => {
  process.env.NODE_ENV = 'test';
  process.env.PORT = process.env.PORT || '5001';
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-not-for-production-use-only';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-not-for-production-use-only';
  process.env.JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
  process.env.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
  // Email sending is exercised end-to-end in tests (e.g. password reset)
  // against the mocked transport (tests/mocks/emailMock.js), never a real
  // SMTP server — enabling it here just lets sendEmail() reach that mock
  // instead of short-circuiting with a skipped/disabled result.
  process.env.EMAIL_ENABLED = process.env.EMAIL_ENABLED || 'true';
  process.env.ADMIN_FIRST_NAME = process.env.ADMIN_FIRST_NAME || 'Test';
  process.env.ADMIN_LAST_NAME = process.env.ADMIN_LAST_NAME || 'Admin';
  process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'test-admin@vetlinkhub.test';
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'TestAdminPass123';
  // Never real credentials — the Cloudinary SDK is always mocked in tests
  // via vi.mock('cloudinary', ...) in individual test files; these only
  // satisfy config-shape checks like isCloudinaryConfigured() at import time.
  process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test-cloud';
  process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test-api-key';
  process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test-api-secret';
};

ensureTestEnvDefaults();

// MONGODB_URI is required by the environment loader, but the in-memory
// replica set assigns its own dynamic connection string later in
// startTestDatabase(). This placeholder only satisfies the required() check
// at import time; mongoose.connect() is called separately with the real URI.
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:65535/vetlink_hub_test_placeholder';

export const getTestApp = async () => {
  const { default: app } = await import('../../src/app.js');
  return app;
};
