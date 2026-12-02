import rateLimit from 'express-rate-limit';

const isTestEnv = process.env.NODE_ENV === 'test';

const envInt = (key, fallback) => {
  const raw = process.env[key];
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const buildLimiter = ({ windowMs, max, message, envPrefix }) =>
  rateLimit({
    windowMs: envPrefix ? envInt(`${envPrefix}_WINDOW_MS`, windowMs) : windowMs,
    max: isTestEnv ? 100000 : envPrefix ? envInt(`${envPrefix}_MAX`, max) : max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTestEnv,
    handler: (req, res) => {
      const retryAfterSeconds = Math.ceil(windowMs / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        success: false,
        message,
        details: null,
      });
    },
  });

export const apiRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_API',
});

export const authRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again later.',
  envPrefix: 'RATE_LIMIT_LOGIN',
});

export const registrationRateLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many registration attempts. Please try again later.',
  envPrefix: 'RATE_LIMIT_REGISTRATION',
});

export const refreshTokenRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many token refresh attempts. Please try again later.',
  envPrefix: 'RATE_LIMIT_REFRESH',
});

export const passwordOperationRateLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Too many password-related attempts. Please try again later.',
  envPrefix: 'RATE_LIMIT_PASSWORD',
});

export const forgotPasswordRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many password reset requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_FORGOT_PASSWORD',
});

export const resetPasswordRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset attempts. Please try again later.',
  envPrefix: 'RATE_LIMIT_RESET_PASSWORD',
});

export const reportGenerationRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many report generation requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_REPORT',
});

export const emergencyRequestRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many emergency requests submitted. Please try again later.',
  envPrefix: 'RATE_LIMIT_EMERGENCY',
});

export const marketplaceBookingRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many booking requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_BOOKING',
});

export const adoptionApplicationRateLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: 'Too many adoption applications submitted. Please try again later.',
  envPrefix: 'RATE_LIMIT_ADOPTION',
});

// Stricter than the authenticated equivalent since this endpoint requires
// no login and accepts no ownership check.
export const triagePublicRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many triage assessment requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_TRIAGE_PUBLIC',
});

export const triageAssessmentRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many triage assessment requests. Please try again later.',
  envPrefix: 'RATE_LIMIT_TRIAGE_ASSESSMENT',
});

// Each request costs money via the Claude API, so this is deliberately
// tighter than a typical authenticated-read endpoint.
export const chatbotRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many chatbot messages. Please wait a few minutes and try again.',
  envPrefix: 'RATE_LIMIT_CHATBOT',
});

// Deliberately strict: the upstream Nominatim public server's usage policy
// caps callers at roughly one request per second, so this per-client limit
// exists to keep abusive/looping clients from being able to exhaust that
// shared budget on their own, on top of the server-side request throttle
// in config/nominatim.js.
export const geocodingRateLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Too many address lookup requests. Please wait a moment and try again.',
  envPrefix: 'RATE_LIMIT_GEOCODING',
});
