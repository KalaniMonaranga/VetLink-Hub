const required = (key) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,

  mongodbUri: required('MONGODB_URI'),

  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES_IN || process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES_IN || process.env.JWT_REFRESH_EXPIRES || '7d',

  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },

  email: {
    enabled: process.env.EMAIL_ENABLED === 'true',
    provider: process.env.EMAIL_PROVIDER || 'smtp',
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    fromName: process.env.EMAIL_FROM_NAME || 'VetLink-Hub',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || 'no-reply@example.com',
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    timeoutMs: Number(process.env.EMAIL_TIMEOUT_MS) || 10000,
    maxRetries: Number(process.env.EMAIL_MAX_RETRIES) || 2,
  },

  passwordResetTokenExpiresMinutes: Number(process.env.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES) || 15,

  emergencyAverageSpeedKmh: Number(process.env.EMERGENCY_AVERAGE_SPEED_KMH) || 30,

  nominatim: {
    baseUrl: process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org',
    userAgent: process.env.NOMINATIM_USER_AGENT || 'VetLink-Hub-University-Project/1.0',
    contactEmail: process.env.NOMINATIM_CONTACT_EMAIL || '',
    requestTimeoutMs: Number(process.env.NOMINATIM_REQUEST_TIMEOUT_MS) || 10000,
    minRequestIntervalMs: Number(process.env.NOMINATIM_MIN_REQUEST_INTERVAL_MS) || 1100,
  },

  // Optional: the MyPetBot chatbot is disabled (returns a clear error to the
  // client) rather than crashing the server when this is not set, since an
  // AI chatbot is a nice-to-have feature, not a core system dependency.
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};
